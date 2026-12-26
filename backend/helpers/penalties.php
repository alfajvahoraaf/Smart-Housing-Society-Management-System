<?php
require_once __DIR__ . "/notifications.php";

function applyOverduePenalties(PDO $pdo): array {
    $settings = [];
    foreach ($pdo->query("SELECT setting_key, setting_value FROM society_settings")->fetchAll() as $row) {
        $settings[$row["setting_key"]] = $row["setting_value"];
    }

    $penaltyAmt = floatval($settings["penalty_amount"] ?? 200);
    $graceDays  = max(0, intval($settings["penalty_after_days"] ?? 0));

    $stmt = $pdo->prepare(
        "SELECT id, flat_id, bill_month, bill_year, base_amount, penalty_amount, total_amount, paid_amount, due_date, status
         FROM maintenance_bills
         WHERE status IN ('unpaid', 'partial') AND DATE_ADD(due_date, INTERVAL ? DAY) < CURDATE()"
    );
    $stmt->execute([$graceDays]);
    $overdueBills = $stmt->fetchAll();

    $updated = 0;
    $pdo->beginTransaction();
    try {
        foreach ($overdueBills as $b) {
            $addPenalty = ($b["penalty_amount"] <= 0 && $penaltyAmt > 0) ? $penaltyAmt : 0;
            $newPenalty = $b["penalty_amount"] + $addPenalty;
            $newTotal   = $b["base_amount"] + $newPenalty;

            $upd = $pdo->prepare(
                "UPDATE maintenance_bills SET penalty_amount = ?, total_amount = ?, status = 'overdue', updated_at = NOW() WHERE id = ?"
            );
            $upd->execute([$newPenalty, $newTotal, $b["id"]]);
            $updated++;

            if ($addPenalty > 0) {
                $rs = $pdo->prepare("SELECT user_id FROM residents WHERE flat_id = ? AND is_active = 1 AND user_id IS NOT NULL LIMIT 1");
                $rs->execute([$b["flat_id"]]);
                $res = $rs->fetch();
                if ($res) {
                    $mn = date("F", mktime(0, 0, 0, $b["bill_month"], 1, $b["bill_year"]));
                    createNotification(
                        $pdo,
                        (int)$res["user_id"],
                        "Maintenance Bill Overdue",
                        "Your $mn {$b["bill_year"]} maintenance bill is overdue. Late penalty of Rs. " . number_format($addPenalty, 2) . " has been applied.",
                        "bill",
                        (int)$b["id"]
                    );
                }
            }
        }
        $pdo->commit();
        return ["updated" => $updated];
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

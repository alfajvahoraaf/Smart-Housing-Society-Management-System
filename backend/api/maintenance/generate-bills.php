<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();

$month       = intval($body["month"] ?? date("n"));
$year        = intval($body["year"] ?? date("Y"));
$baseAmount  = floatval($body["base_amount"] ?? 3500);
$penaltyAmt  = floatval($body["penalty_amount"] ?? 0);
$dueDate     = $body["due_date"] ?? date("Y-m-15");
$billingMode = $body["billing_mode"] ?? "uniform"; // uniform | by_type | by_area
$ratePerSqft = floatval($body["rate_per_sqft"] ?? 3.5);

if ($month < 1 || $month > 12) sendError("Invalid month.");
if ($baseAmount <= 0 && $billingMode !== "by_area") sendError("Base amount must be positive.");
if ($billingMode === "by_area" && $ratePerSqft <= 0) sendError("Rate per sq.ft. must be positive.");

$typeMultipliers = [
    "1BHK" => 0.75, "Studio" => 0.6, "2BHK" => 1.0,
    "3BHK" => 1.35, "4BHK" => 1.7, "Penthouse" => 2.2, "Other" => 1.0
];

// Get all occupied flats
$flats = $pdo->query("SELECT id, flat_type, area_sqft FROM flats WHERE status='occupied'")->fetchAll();
$pdo->beginTransaction();
$created = 0; $skipped = 0;
try {
    foreach ($flats as $flat) {
        $exists = $pdo->prepare("SELECT id FROM maintenance_bills WHERE flat_id=? AND bill_month=? AND bill_year=?");
        $exists->execute([$flat["id"], $month, $year]);
        if ($exists->fetch()) { $skipped++; continue; }

        $flatBase = $baseAmount;
        if ($billingMode === "by_type") {
            $mult = $typeMultipliers[$flat["flat_type"]] ?? 1.0;
            $flatBase = round($baseAmount * $mult, 2);
        } elseif ($billingMode === "by_area" && !empty($flat["area_sqft"])) {
            $flatBase = round((float)$flat["area_sqft"] * $ratePerSqft, 2);
        }

        $total = $flatBase + $penaltyAmt;
        $stmt = $pdo->prepare("INSERT INTO maintenance_bills (flat_id,bill_month,bill_year,base_amount,penalty_amount,total_amount,due_date,generated_by) VALUES (?,?,?,?,?,?,?,?)");
        $stmt->execute([$flat["id"], $month, $year, $flatBase, $penaltyAmt, $total, $dueDate, $authUser["id"]]);
        $billId = $pdo->lastInsertId();
        $created++;
        // Notify resident
        $rs = $pdo->prepare("SELECT r.user_id FROM residents r WHERE r.flat_id=? AND r.is_active=1 AND r.user_id IS NOT NULL LIMIT 1");
        $rs->execute([$flat["id"]]);
        $res = $rs->fetch();
        if ($res) {
            $mn = date("F", mktime(0,0,0,$month,1,$year));
            createNotification($pdo, $res["user_id"], "Maintenance Bill Generated", "Your maintenance bill for $mn $year of Rs. " . number_format($total, 2) . " has been generated. Due date: $dueDate.", "bill", $billId);
        }
    }
    $pdo->commit();
    sendSuccess(["created"=>$created,"skipped"=>$skipped], "Bills generated: $created new, $skipped already existed.");
} catch(Exception $e) {
    $pdo->rollBack();
    sendError("Error: " . $e->getMessage(), 500);
}

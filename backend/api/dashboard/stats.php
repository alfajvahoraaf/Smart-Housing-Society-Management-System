<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident", "security"]);
$pdo = getDBConnection();

$month = (int)date("n");
$year  = (int)date("Y");

$stats = [];

if ($authUser["role"] === "admin") {
    // Flat stats
    $row = $pdo->query("SELECT COUNT(*) AS total, SUM(status='occupied') AS occupied, SUM(status='vacant') AS vacant FROM flats")->fetch();
    $stats["total_flats"]    = (int)$row["total"];
    $stats["occupied_flats"] = (int)$row["occupied"];
    $stats["vacant_flats"]   = (int)$row["vacant"];

    // Residents
    $stats["total_residents"] = (int)$pdo->query("SELECT COUNT(*) FROM residents WHERE is_active=1")->fetchColumn();

    // Maintenance this month
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(total_amount),0) AS total, COALESCE(SUM(paid_amount),0) AS collected FROM maintenance_bills WHERE bill_month=? AND bill_year=?");
    $stmt->execute([$month, $year]);
    $mnt = $stmt->fetch();
    $stats["maintenance_collected"] = (float)$mnt["collected"];
    $stats["maintenance_pending"]   = (float)($mnt["total"] - $mnt["collected"]);

    // Complaints
    $stats["open_complaints"] = (int)$pdo->query("SELECT COUNT(*) FROM complaints WHERE status IN ('pending','in_progress')")->fetchColumn();

    // Visitors inside now
    $stats["visitors_inside"] = (int)$pdo->query("SELECT COUNT(*) FROM visitor_logs WHERE check_out_time IS NULL")->fetchColumn();

    // Monthly collection trend (last 6 months)
    $trend = [];
    for ($i = 5; $i >= 0; $i--) {
        $m = (int)date("n", strtotime("-$i months"));
        $y = (int)date("Y", strtotime("-$i months"));
        $s = $pdo->prepare("SELECT COALESCE(SUM(paid_amount),0) AS collected, COALESCE(SUM(total_amount - paid_amount),0) AS pending FROM maintenance_bills WHERE bill_month=? AND bill_year=?");
        $s->execute([$m, $y]);
        $r = $s->fetch();
        $trend[] = [
            "month" => date("M", mktime(0,0,0,$m,1,$y)),
            "year"  => $y,
            "collected" => (float)$r["collected"],
            "pending"   => (float)$r["pending"],
        ];
    }
    $stats["monthly_trend"] = $trend;

    // Complaint breakdown
    $cstmt = $pdo->query("SELECT status, COUNT(*) AS count FROM complaints GROUP BY status");
    $stats["complaint_status"] = $cstmt->fetchAll();

} elseif ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $resident = $rs->fetch();
    if ($resident) {
        $b = $pdo->prepare("SELECT COUNT(*) AS total, SUM(status='paid') AS paid, COALESCE(SUM(total_amount - paid_amount),0) AS outstanding FROM maintenance_bills WHERE flat_id=?");
        $b->execute([$resident["flat_id"]]);
        $bills = $b->fetch();
        $stats["total_bills"]       = (int)$bills["total"];
        $stats["paid_bills"]        = (int)$bills["paid"];
        $stats["outstanding_amount"] = (float)$bills["outstanding"];

        $cc = $pdo->prepare("SELECT COUNT(*) FROM complaints WHERE resident_id=?");
        $cc->execute([$resident["id"]]);
        $stats["my_complaints"] = (int)$cc->fetchColumn();

        $oc = $pdo->prepare("SELECT COUNT(*) FROM complaints WHERE resident_id=? AND status IN ('pending','in_progress')");
        $oc->execute([$resident["id"]]);
        $stats["open_complaints"] = (int)$oc->fetchColumn();

        $stats["resident_id"] = $resident["id"];
        $stats["flat_id"]     = $resident["flat_id"];
    }
} else {
    // Security
    $stats["visitors_today"] = (int)$pdo->query("SELECT COUNT(*) FROM visitor_logs WHERE DATE(check_in_time)=CURDATE()")->fetchColumn();
    $stats["visitors_inside"] = (int)$pdo->query("SELECT COUNT(*) FROM visitor_logs WHERE check_out_time IS NULL")->fetchColumn();
    $stats["total_flats"] = (int)$pdo->query("SELECT COUNT(*) FROM flats")->fetchColumn();
}

sendSuccess($stats, "Dashboard stats fetched.");

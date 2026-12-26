<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin"]);
$pdo = getDBConnection();
$year = intval($_GET["year"] ?? date("Y"));

$monthly = [];
for ($m=1; $m<=12; $m++) {
    $s = $pdo->prepare("SELECT COALESCE(SUM(total_amount),0) AS billed, COALESCE(SUM(paid_amount),0) AS collected FROM maintenance_bills WHERE bill_month=? AND bill_year=?");
    $s->execute([$m, $year]);
    $r = $s->fetch();

    $es = $pdo->prepare("SELECT COALESCE(SUM(amount),0) AS spent FROM expenses WHERE MONTH(expense_date)=? AND YEAR(expense_date)=?");
    $es->execute([$m, $year]);
    $spent = (float)$es->fetchColumn();

    $monthly[] = [
        "month"     => date("F", mktime(0,0,0,$m,1,$year)),
        "month_num" => $m,
        "billed"    => (float)$r["billed"],
        "collected" => (float)$r["collected"],
        "pending"   => (float)($r["billed"] - $r["collected"]),
        "expenses"  => $spent,
        "net"       => (float)$r["collected"] - $spent,
    ];
}

$complaints = $pdo->query("SELECT status, COUNT(*) AS count FROM complaints GROUP BY status")->fetchAll();
$complaintsByCategory = $pdo->query("SELECT category, COUNT(*) AS count FROM complaints GROUP BY category")->fetchAll();
$expensesByCategory = $pdo->prepare("SELECT category, COALESCE(SUM(amount),0) AS total FROM expenses WHERE YEAR(expense_date)=? GROUP BY category");
$expensesByCategory->execute([$year]);

sendSuccess([
    "year"         => $year,
    "monthly"      => $monthly,
    "complaints"   => $complaints,
    "complaints_by_category" => $complaintsByCategory,
    "expenses_by_category"   => $expensesByCategory->fetchAll(),
    "total_residents"=> (int)$pdo->query("SELECT COUNT(*) FROM residents WHERE is_active=1")->fetchColumn(),
    "total_flats"    => (int)$pdo->query("SELECT COUNT(*) FROM flats")->fetchColumn(),
    "occupied_flats" => (int)$pdo->query("SELECT COUNT(*) FROM flats WHERE status='occupied'")->fetchColumn(),
]);

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();

$page  = max(1, intval($_GET["page"] ?? 1));
$limit = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset = ($page - 1) * $limit;
$status = $_GET["status"] ?? "";
$month  = intval($_GET["month"] ?? 0);
$year   = intval($_GET["year"] ?? 0);
$flatId = intval($_GET["flat_id"] ?? 0);

$where = ["1=1"]; $params = [];
if ($status) { $where[] = "mb.status=?"; $params[] = $status; }
if ($month)  { $where[] = "mb.bill_month=?"; $params[] = $month; }
if ($year)   { $where[] = "mb.bill_year=?"; $params[] = $year; }
if ($flatId) { $where[] = "mb.flat_id=?"; $params[] = $flatId; }

// Resident can only see own bills
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Resident profile not found.", 404);
    $where[] = "mb.flat_id=?"; $params[] = $res["flat_id"];
}

$whereStr = implode(" AND ", $where);
$countSql = "SELECT COUNT(*) FROM maintenance_bills mb WHERE $whereStr";
$cs = $pdo->prepare($countSql); $cs->execute($params);
$total = (int)$cs->fetchColumn();

$sql = "SELECT mb.*, f.flat_number, f.wing, b.name AS building_name, r.name AS resident_name
        FROM maintenance_bills mb
        JOIN flats f ON mb.flat_id=f.id
        JOIN buildings b ON f.building_id=b.id
        LEFT JOIN residents r ON r.flat_id=f.id AND r.is_active=1
        WHERE $whereStr ORDER BY mb.bill_year DESC, mb.bill_month DESC LIMIT $limit OFFSET $offset";
$stmt = $pdo->prepare($sql); $stmt->execute($params);
$bills = $stmt->fetchAll();

sendSuccess(["bills"=>$bills,"total"=>$total,"page"=>$page,"pages"=>ceil($total/$limit)]);

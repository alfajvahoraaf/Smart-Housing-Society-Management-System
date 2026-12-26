<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$page  = max(1, intval($_GET["page"] ?? 1));
$limit = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset= ($page-1)*$limit;
$search = trim($_GET["search"] ?? "");

$where = ["1=1"]; $params = [];
if ($search) { $where[] = "(mp.receipt_number LIKE ? OR r.name LIKE ?)"; $s="%$search%"; $params=array_merge($params,[$s,$s]); }

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) {
        sendSuccess(["payments" => [], "total" => 0, "page" => $page, "pages" => 0]);
    }
    $where[] = "f.id=?";
    $params[] = $res["flat_id"];
}

$whereStr = implode(" AND ", $where);
$cs = $pdo->prepare("SELECT COUNT(*) FROM maintenance_payments mp JOIN maintenance_bills mb ON mp.bill_id=mb.id JOIN flats f ON mb.flat_id=f.id JOIN buildings b ON f.building_id=b.id LEFT JOIN residents r ON r.flat_id=f.id AND r.is_active=1 WHERE $whereStr");
$cs->execute($params);
$total = (int)$cs->fetchColumn();

$sql = "SELECT mp.*, mb.bill_month, mb.bill_year, f.flat_number, f.wing, b.name AS building_name, r.name AS resident_name, u.name AS recorded_by_name FROM maintenance_payments mp JOIN maintenance_bills mb ON mp.bill_id=mb.id JOIN flats f ON mb.flat_id=f.id JOIN buildings b ON f.building_id=b.id LEFT JOIN residents r ON r.flat_id=f.id AND r.is_active=1 LEFT JOIN users u ON mp.recorded_by=u.id WHERE $whereStr ORDER BY mp.payment_date DESC LIMIT $limit OFFSET $offset";
$stmt = $pdo->prepare($sql); $stmt->execute($params);
sendSuccess(["payments"=>$stmt->fetchAll(),"total"=>$total,"page"=>$page,"pages"=>ceil($total/$limit)]);

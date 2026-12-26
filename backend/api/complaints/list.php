<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$page   = max(1, intval($_GET["page"] ?? 1));
$limit  = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset = ($page-1)*$limit;
$status   = $_GET["status"] ?? "";
$category = $_GET["category"] ?? "";
$search   = trim($_GET["search"] ?? "");

$where = ["1=1"]; $params = [];
if ($status)   { $where[] = "c.status=?"; $params[] = $status; }
if ($category) { $where[] = "c.category=?"; $params[] = $category; }
if ($search)   { $where[] = "(c.subject LIKE ? OR r.name LIKE ?)"; $s="%$search%"; $params=array_merge($params,[$s,$s]); }

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Resident not found.", 404);
    $where[] = "c.resident_id=?"; $params[] = $res["id"];
}

$whereStr = implode(" AND ", $where);
$cs = $pdo->prepare("SELECT COUNT(*) FROM complaints c JOIN residents r ON c.resident_id=r.id WHERE $whereStr");
$cs->execute($params); $total = (int)$cs->fetchColumn();

$sql = "SELECT c.*, r.name AS resident_name, f.flat_number, f.wing, b.name AS building_name, s.name AS assigned_staff_name FROM complaints c JOIN residents r ON c.resident_id=r.id JOIN flats f ON c.flat_id=f.id JOIN buildings b ON f.building_id=b.id LEFT JOIN staff s ON c.assigned_to=s.id WHERE $whereStr ORDER BY c.created_at DESC LIMIT $limit OFFSET $offset";
$stmt = $pdo->prepare($sql); $stmt->execute($params);
sendSuccess(["complaints"=>$stmt->fetchAll(),"total"=>$total,"page"=>$page,"pages"=>ceil($total/$limit)]);

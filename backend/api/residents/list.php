<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin"]);
$pdo = getDBConnection();

$search = trim($_GET["search"] ?? "");
$flatId = intval($_GET["flat_id"] ?? 0);
$type   = $_GET["type"] ?? "";
$page   = max(1, intval($_GET["page"] ?? 1));
$limit  = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset = ($page - 1) * $limit;

$where = ["r.is_active = 1"];
$params = [];

if ($search) {
    $where[] = "(r.name LIKE ? OR r.phone LIKE ? OR r.email LIKE ?)";
    $s = "%$search%";
    $params = array_merge($params, [$s, $s, $s]);
}
if ($flatId > 0) { $where[] = "r.flat_id = ?"; $params[] = $flatId; }
if (in_array($type, ["owner","tenant"])) { $where[] = "r.resident_type = ?"; $params[] = $type; }

$whereStr = implode(" AND ", $where);
$countSql = "SELECT COUNT(*) FROM residents r WHERE $whereStr";
$cs = $pdo->prepare($countSql); $cs->execute($params);
$total = (int)$cs->fetchColumn();

$sql = "SELECT r.*, f.flat_number, f.wing, b.name AS building_name, u.email AS user_email
        FROM residents r
        JOIN flats f ON r.flat_id = f.id
        JOIN buildings b ON f.building_id = b.id
        LEFT JOIN users u ON r.user_id = u.id
        WHERE $whereStr ORDER BY r.name ASC LIMIT $limit OFFSET $offset";
$stmt = $pdo->prepare($sql); $stmt->execute($params);
$residents = $stmt->fetchAll();

sendSuccess([
    "residents" => $residents,
    "total" => $total,
    "page" => $page,
    "limit" => $limit,
    "pages" => ceil($total / $limit),
]);

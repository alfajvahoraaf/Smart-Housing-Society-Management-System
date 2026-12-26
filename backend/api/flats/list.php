<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin","security"]);
$pdo = getDBConnection();
$search  = trim($_GET["search"] ?? "");
$status  = $_GET["status"] ?? "";
$buildId = intval($_GET["building_id"] ?? 0);

$where = ["1=1"]; $params = [];
if ($search) { $where[] = "(f.flat_number LIKE ? OR f.wing LIKE ? OR b.name LIKE ?)"; $s="%$search%"; $params=array_merge($params,[$s,$s,$s]); }
if ($status) { $where[] = "f.status=?"; $params[] = $status; }
if ($buildId) { $where[] = "f.building_id=?"; $params[] = $buildId; }

$sql = "SELECT f.*, b.name AS building_name, r.name AS resident_name, r.phone AS resident_phone
        FROM flats f
        JOIN buildings b ON f.building_id=b.id
        LEFT JOIN residents r ON r.flat_id=f.id AND r.is_active=1
        WHERE " . implode(" AND ", $where) . " ORDER BY b.name, f.wing, f.flat_number";
$stmt = $pdo->prepare($sql); $stmt->execute($params);
sendSuccess(["flats" => $stmt->fetchAll()]);

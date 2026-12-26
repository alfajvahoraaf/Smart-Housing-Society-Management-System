<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$id = intval($_GET["id"] ?? 0);
if (!$id) sendError("ID required.");

$stmt = $pdo->prepare("SELECT c.*, r.name AS resident_name, r.phone AS resident_phone, f.flat_number, f.wing, b.name AS building_name, s.name AS assigned_staff_name FROM complaints c JOIN residents r ON c.resident_id=r.id JOIN flats f ON c.flat_id=f.id JOIN buildings b ON f.building_id=b.id LEFT JOIN staff s ON c.assigned_to=s.id WHERE c.id=?");
$stmt->execute([$id]);
$c = $stmt->fetch();
if (!$c) sendError("Not found.", 404);

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id FROM residents WHERE user_id=? LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res || $res["id"] != $c["resident_id"]) sendError("Forbidden.", 403);
}

$upds = $pdo->prepare("SELECT cu.*, u.name AS updated_by_name FROM complaint_updates cu JOIN users u ON cu.updated_by=u.id WHERE cu.complaint_id=? ORDER BY cu.created_at");
$upds->execute([$id]);
$c["updates"] = $upds->fetchAll();
sendSuccess($c);

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$id = intval($_GET["id"] ?? 0);
if (!$id) sendError("ID required.");

// Resident can only see their own record
if ($authUser["role"] === "resident") {
    $check = $pdo->prepare("SELECT id FROM residents WHERE id=? AND user_id=?");
    $check->execute([$id, $authUser["id"]]);
    if (!$check->fetch()) sendError("Forbidden.", 403);
}

$stmt = $pdo->prepare("SELECT r.*, f.flat_number, f.wing, f.floor, f.flat_type, b.name AS building_name FROM residents r JOIN flats f ON r.flat_id=f.id JOIN buildings b ON f.building_id=b.id WHERE r.id=?");
$stmt->execute([$id]);
$resident = $stmt->fetch();
if (!$resident) sendError("Resident not found.", 404);

$fm = $pdo->prepare("SELECT * FROM family_members WHERE resident_id=?");
$fm->execute([$id]);
$resident["family_members"] = $fm->fetchAll();

sendSuccess($resident);

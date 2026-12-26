<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$user = getCurrentUser();
if (!$user) sendError("Not authenticated.", 401);

$pdo = getDBConnection();
$stmt = $pdo->prepare("SELECT id, name, email, role, phone, avatar, is_active, last_login FROM users WHERE id = ? LIMIT 1");
$stmt->execute([$user["id"]]);
$userData = $stmt->fetch();
if (!$userData) sendError("User not found.", 404);

// Get resident_id if resident
if ($userData["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id = ? LIMIT 1");
    $rs->execute([$userData["id"]]);
    $resident = $rs->fetch();
    if ($resident) {
        $userData["resident_id"] = $resident["id"];
        $userData["flat_id"] = $resident["flat_id"];
    }
}
sendSuccess($userData, "Authenticated.");

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "DELETE" && $_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();
$id = intval($body["id"] ?? $_GET["id"] ?? 0);
if (!$id) sendError("ID required.");

$res = $pdo->prepare("SELECT flat_id, user_id FROM residents WHERE id=?");
$res->execute([$id]);
$r = $res->fetch();
if (!$r) sendError("Resident not found.", 404);

$pdo->prepare("UPDATE residents SET is_active=0, move_out_date=CURDATE() WHERE id=?")->execute([$id]);
if (!empty($r["user_id"])) {
    $pdo->prepare("UPDATE users SET is_active=0 WHERE id=?")->execute([$r["user_id"]]);
}
// Check if flat still has active residents
$cnt = $pdo->prepare("SELECT COUNT(*) FROM residents WHERE flat_id=? AND is_active=1");
$cnt->execute([$r["flat_id"]]);
if (!$cnt->fetchColumn()) {
    $pdo->prepare("UPDATE flats SET status='vacant' WHERE id=?")->execute([$r["flat_id"]]);
}
sendSuccess(null, "Resident removed successfully.");

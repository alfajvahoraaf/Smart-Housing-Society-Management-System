<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();
$body = getRequestBody();
$id = intval($body["id"] ?? 0);

if ($id > 0) {
    $pdo->prepare("UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?")->execute([$id,$authUser["id"]]);
} else {
    $pdo->prepare("UPDATE notifications SET is_read=1 WHERE user_id=?")->execute([$authUser["id"]]);
}
sendSuccess(null, "Notifications marked as read.");

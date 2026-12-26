<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();
$limit = max(1, min(50, intval($_GET["limit"] ?? 20)));

$stmt = $pdo->prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT $limit");
$stmt->execute([$authUser["id"]]);
$notifs = $stmt->fetchAll();

$uc = $pdo->prepare("SELECT COUNT(*) FROM notifications WHERE user_id=? AND is_read=0");
$uc->execute([$authUser["id"]]);
$unread = (int)$uc->fetchColumn();

sendSuccess(["notifications"=>$notifs,"unread"=>$unread]);

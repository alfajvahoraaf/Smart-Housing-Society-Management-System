<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin","security"]);
$pdo = getDBConnection();
$body = getRequestBody();
$logId = intval($body["log_id"] ?? 0);
if (!$logId) sendError("Log ID required.");

$log = $pdo->prepare("SELECT * FROM visitor_logs WHERE id=?");
$log->execute([$logId]);
$l = $log->fetch();
if (!$l) sendError("Visitor log not found.", 404);
if ($l["check_out_time"]) sendError("Visitor already checked out.");

$pdo->prepare("UPDATE visitor_logs SET check_out_time=NOW() WHERE id=?")->execute([$logId]);
sendSuccess(null, "Visitor checked out successfully.");

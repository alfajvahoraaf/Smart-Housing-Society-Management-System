<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin","security"]);
$pdo = getDBConnection();
$body = getRequestBody();

$name    = sanitize($body["name"] ?? "");
$mobile  = sanitize($body["mobile"] ?? "");
$purpose = sanitize($body["purpose"] ?? "");
$flatId  = intval($body["flat_id"] ?? 0);
$vehicle = sanitize($body["vehicle_number"] ?? "");
$notes   = sanitize($body["notes"] ?? "");

if (empty($name) || empty($mobile) || empty($purpose) || !$flatId) sendError("Name, mobile, purpose, and flat are required.");

$pdo->beginTransaction();
try {
    $vis = $pdo->prepare("INSERT INTO visitors (name,mobile,purpose,flat_id,vehicle_number) VALUES (?,?,?,?,?)");
    $vis->execute([$name,$mobile,$purpose,$flatId,$vehicle]);
    $vId = $pdo->lastInsertId();

    $log = $pdo->prepare("INSERT INTO visitor_logs (visitor_id,guard_id,notes) VALUES (?,?,?)");
    $log->execute([$vId,$authUser["id"],$notes]);
    $logId = $pdo->lastInsertId();

    // Notify resident of the flat
    $rs = $pdo->prepare("SELECT r.user_id FROM residents r WHERE r.flat_id=? AND r.is_active=1 AND r.user_id IS NOT NULL LIMIT 1");
    $rs->execute([$flatId]);
    $res = $rs->fetch();
    if ($res) createNotification($pdo, $res["user_id"], "Visitor Arrived", "Visitor '$name' (Mobile: $mobile) has checked into the society to visit your flat. Purpose: $purpose.", "visitor", $vId);

    $pdo->commit();
    sendSuccess(["visitor_id"=>$vId,"log_id"=>$logId], "Visitor checked in.", 201);
} catch(Exception $e) {
    $pdo->rollBack();
    sendError("Error: " . $e->getMessage(), 500);
}

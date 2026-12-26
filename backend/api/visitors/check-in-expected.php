<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin", "security"]);
$pdo = getDBConnection();
$body = getRequestBody();

$visitorId = intval($body["visitor_id"] ?? 0);
$notes     = sanitize($body["notes"] ?? "Pre-approved visitor checked in");
if (!$visitorId) sendError("Visitor ID is required.");

$vs = $pdo->prepare("SELECT * FROM visitors WHERE id = ? LIMIT 1");
$vs->execute([$visitorId]);
$visitor = $vs->fetch();
if (!$visitor) sendError("Visitor not found.", 404);

$chk = $pdo->prepare("SELECT id FROM visitor_logs WHERE visitor_id = ? LIMIT 1");
$chk->execute([$visitorId]);
if ($chk->fetch()) sendError("This visitor has already been checked in.");

$pdo->beginTransaction();
try {
    $log = $pdo->prepare("INSERT INTO visitor_logs (visitor_id, guard_id, notes) VALUES (?, ?, ?)");
    $log->execute([$visitorId, $authUser["id"], $notes]);
    $logId = $pdo->lastInsertId();

    if ($visitor["flat_id"]) {
        $rs = $pdo->prepare("SELECT user_id FROM residents WHERE flat_id = ? AND is_active = 1 AND user_id IS NOT NULL LIMIT 1");
        $rs->execute([$visitor["flat_id"]]);
        $res = $rs->fetch();
        if ($res) {
            createNotification(
                $pdo,
                (int)$res["user_id"],
                "Pre-Approved Visitor Arrived",
                "Expected visitor '{$visitor["name"]}' has checked in at the gate.",
                "visitor",
                $visitorId
            );
        }
    }
    $pdo->commit();
    sendSuccess(["visitor_id" => $visitorId, "log_id" => $logId], "Expected visitor checked in.", 201);
} catch (Exception $e) {
    $pdo->rollBack();
    sendError("Failed to check in visitor: " . $e->getMessage(), 500);
}

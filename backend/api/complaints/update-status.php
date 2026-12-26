<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "PUT" && $_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();
$id     = intval($body["id"] ?? $_GET["id"] ?? 0);
$status = $body["status"] ?? "";
$note   = sanitize($body["note"] ?? "");
$assignTo = intval($body["assigned_to"] ?? 0);

if (!$id) sendError("Complaint ID required.");
if (!in_array($status, ["pending","in_progress","resolved","rejected"])) sendError("Invalid status.");

$c = $pdo->prepare("SELECT c.*, r.user_id FROM complaints c JOIN residents r ON c.resident_id=r.id WHERE c.id=?");
$c->execute([$id]); $complaint = $c->fetch();
if (!$complaint) sendError("Complaint not found.", 404);

$fields = ["status=?","updated_at=NOW()"]; $params = [$status];
if ($status === "resolved") { $fields[] = "resolved_at=NOW()"; }
if ($assignTo > 0) { $fields[] = "assigned_to=?"; $params[] = $assignTo; }
$params[] = $id;
$pdo->prepare("UPDATE complaints SET " . implode(",",$fields) . " WHERE id=?")->execute($params);

$upd = $pdo->prepare("INSERT INTO complaint_updates (complaint_id,updated_by,status,note) VALUES (?,?,?,?)");
$upd->execute([$id,$authUser["id"],$status,$note]);

// Notify resident
if ($complaint["user_id"]) {
    createNotification($pdo, $complaint["user_id"], "Complaint Update", "Your complaint '" . $complaint["subject"] . "' has been updated to: " . ucfirst(str_replace("_"," ",$status)) . ".", "complaint", $id);
}
sendSuccess(null, "Complaint updated successfully.");

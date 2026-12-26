<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();

$title      = sanitize($body["title"] ?? "");
$content    = sanitize($body["content"] ?? "");
$priority   = $body["priority"] ?? "normal";
$publishDate= $body["publish_date"] ?? date("Y-m-d");
$expiryDate = $body["expiry_date"] ?? null;
$isPublished= intval($body["is_published"] ?? 1);

if (empty($title) || empty($content)) sendError("Title and content are required.");

$ins = $pdo->prepare("INSERT INTO notices (title,content,priority,publish_date,expiry_date,is_published,created_by) VALUES (?,?,?,?,?,?,?)");
$ins->execute([$title,$content,$priority,$publishDate,$expiryDate,$isPublished,$authUser["id"]]);
$nId = $pdo->lastInsertId();

if ($isPublished) notifyAllResidents($pdo, "New Notice: $title", substr($content, 0, 200), "notice", $nId);
sendSuccess(["id"=>$nId], "Notice created successfully.", 201);

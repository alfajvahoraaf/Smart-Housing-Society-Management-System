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
$pdo->prepare("DELETE FROM notices WHERE id=?")->execute([$id]);
sendSuccess(null, "Notice deleted.");

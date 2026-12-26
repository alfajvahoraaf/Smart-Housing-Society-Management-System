<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();
foreach ($body as $key => $value) {
    $pdo->prepare("INSERT INTO society_settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?")->execute([$key,$value,$value]);
}
sendSuccess(null, "Settings updated.");

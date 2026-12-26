<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();
$rows = $pdo->query("SELECT setting_key, setting_value FROM society_settings")->fetchAll();
$settings = [];
foreach ($rows as $r) $settings[$r["setting_key"]] = $r["setting_value"];
sendSuccess($settings);

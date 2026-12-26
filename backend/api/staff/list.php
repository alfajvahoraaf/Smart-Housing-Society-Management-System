<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin"]);
$pdo = getDBConnection();
$stmt = $pdo->query("SELECT s.*, u.email AS user_email FROM staff s LEFT JOIN users u ON s.user_id=u.id WHERE s.is_active=1 ORDER BY s.name");
sendSuccess(["staff"=>$stmt->fetchAll()]);

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();
$upcoming = intval($_GET["upcoming"] ?? 0);
$sql = "SELECT e.*, u.name AS created_by_name FROM events e JOIN users u ON e.created_by=u.id";
if ($upcoming) $sql .= " WHERE e.event_date >= CURDATE()";
$sql .= " ORDER BY e.event_date ASC";
$stmt = $pdo->query($sql);
sendSuccess(["events"=>$stmt->fetchAll()]);

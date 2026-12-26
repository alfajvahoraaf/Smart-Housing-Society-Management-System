<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();
$page  = max(1, intval($_GET["page"] ?? 1));
$limit = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset= ($page-1)*$limit;

$cs = $pdo->query("SELECT COUNT(*) FROM notices WHERE is_published=1");
$total = (int)$cs->fetchColumn();

$stmt = $pdo->prepare("SELECT n.*, u.name AS created_by_name FROM notices n JOIN users u ON n.created_by=u.id WHERE n.is_published=1 ORDER BY n.priority DESC, n.publish_date DESC LIMIT $limit OFFSET $offset");
$stmt->execute();
sendSuccess(["notices"=>$stmt->fetchAll(),"total"=>$total,"page"=>$page,"pages"=>ceil($total/$limit)]);

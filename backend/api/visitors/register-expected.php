<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["resident","admin"]);
$pdo = getDBConnection();
$body = getRequestBody();

$rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
$rs->execute([$authUser["id"]]);
$resident = $rs->fetch();
if (!$resident && $authUser["role"] !== "admin") sendError("Resident profile not found.", 404);

$name     = sanitize($body["name"] ?? "");
$mobile   = sanitize($body["mobile"] ?? "");
$purpose  = sanitize($body["purpose"] ?? "");
$expected = $body["expected_arrival"] ?? null;
if (empty($name)||empty($mobile)||empty($purpose)) sendError("Name, mobile, and purpose are required.");

$flatId     = $resident ? $resident["flat_id"] : intval($body["flat_id"] ?? 0);
$expectedBy = $resident ? $resident["id"] : (!empty($body["resident_id"]) ? intval($body["resident_id"]) : null);
if (!$flatId) sendError("Flat ID is required.");

$ins = $pdo->prepare("INSERT INTO visitors (name,mobile,purpose,flat_id,expected_arrival,expected_by) VALUES (?,?,?,?,?,?)");
$ins->execute([$name,$mobile,$purpose,$flatId,$expected,$expectedBy]);
sendSuccess(["id"=>$pdo->lastInsertId()], "Expected visitor registered.", 201);

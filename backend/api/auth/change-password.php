<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth();
$body = getRequestBody();
$current = $body["current_password"] ?? "";
$newPass  = $body["new_password"] ?? "";
$confirm  = $body["confirm_password"] ?? "";

if (empty($current) || empty($newPass) || empty($confirm)) sendError("All fields are required.");
if ($newPass !== $confirm) sendError("New password and confirm password do not match.");
if (strlen($newPass) < 8) sendError("Password must be at least 8 characters.");

$pdo = getDBConnection();
$stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
$stmt->execute([$authUser["id"]]);
$row = $stmt->fetch();
if (!$row || !password_verify($current, $row["password"])) sendError("Current password is incorrect.");

$hash = password_hash($newPass, PASSWORD_DEFAULT);
$pdo->prepare("UPDATE users SET password = ? WHERE id = ?")->execute([$hash, $authUser["id"]]);
sendSuccess(null, "Password changed successfully.");

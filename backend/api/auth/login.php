<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);

$body = getRequestBody();
$email    = trim($body["email"] ?? "");
$password = trim($body["password"] ?? "");

if (empty($email) || empty($password)) sendError("Email and password are required.");
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) sendError("Invalid email format.");

$pdo = getDBConnection();
$stmt = $pdo->prepare("SELECT id, name, email, password, role, phone, avatar, is_active FROM users WHERE email = ? LIMIT 1");
$stmt->execute([$email]);
$user = $stmt->fetch();

$isValid = $user && password_verify($password, $user["password"]);
if (!$isValid) {
    sendError("Invalid email or password.", 401);
}
if (!$user["is_active"]) {
    sendError("Your account has been deactivated. Please contact admin.", 403);
}

session_regenerate_id(true);
$_SESSION["user_id"]    = $user["id"];
$_SESSION["user_role"]  = $user["role"];
$_SESSION["user_name"]  = $user["name"];
$_SESSION["user_email"] = $user["email"];

$pdo->prepare("UPDATE users SET last_login = NOW() WHERE id = ?")->execute([$user["id"]]);

unset($user["password"]);
sendSuccess($user, "Login successful.");

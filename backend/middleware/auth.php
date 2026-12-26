<?php
require_once __DIR__ . "/../config/database.php";

session_set_cookie_params([
    "lifetime" => 86400,
    "path" => "/",
    "domain" => "",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function requireAuth(array $allowedRoles = []): array {
    if (empty($_SESSION["user_id"])) {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Unauthorized. Please log in."]);
        exit;
    }
    $user = [
        "id"   => $_SESSION["user_id"],
        "role" => $_SESSION["user_role"],
        "name" => $_SESSION["user_name"],
        "email"=> $_SESSION["user_email"],
    ];
    if (!empty($allowedRoles) && !in_array($user["role"], $allowedRoles)) {
        http_response_code(403);
        echo json_encode(["success" => false, "message" => "Forbidden. You do not have permission."]);
        exit;
    }
    return $user;
}

function getCurrentUser(): ?array {
    if (empty($_SESSION["user_id"])) return null;
    return [
        "id"    => $_SESSION["user_id"],
        "role"  => $_SESSION["user_role"],
        "name"  => $_SESSION["user_name"],
        "email" => $_SESSION["user_email"],
    ];
}

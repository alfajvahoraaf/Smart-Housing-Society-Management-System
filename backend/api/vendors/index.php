<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident", "security"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $rows = $pdo->query("SELECT * FROM service_vendors ORDER BY category ASC, name ASC")->fetchAll();
    sendSuccess(["vendors" => $rows]);
}

if ($method === "POST") {
    if ($authUser["role"] !== "admin") sendError("Forbidden.", 403);
    $body = getRequestBody();
    $name = sanitize($body["name"] ?? "");
    $cat  = sanitize($body["category"] ?? "");
    $phone= sanitize($body["phone"] ?? "");
    $desc = sanitize($body["description"] ?? "");
    if (empty($name) || empty($cat) || empty($phone)) sendError("Name, category, and phone are required.");

    $ins = $pdo->prepare("INSERT INTO service_vendors (name, category, phone, description, is_verified) VALUES (?, ?, ?, ?, 1)");
    $ins->execute([$name, $cat, $phone, $desc]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Service vendor added.", 201);
}

if ($method === "DELETE") {
    if ($authUser["role"] !== "admin") sendError("Forbidden.", 403);
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Vendor ID required.");
    $pdo->prepare("DELETE FROM service_vendors WHERE id = ?")->execute([$id]);
    sendSuccess(null, "Vendor removed.");
}

sendError("Method not allowed", 405);

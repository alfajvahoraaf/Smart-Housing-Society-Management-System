<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin"]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    sendError("Method not allowed", 405);
}

$data = getRequestBody();
$name = sanitize($data["name"] ?? "");
$phone = sanitize($data["phone"] ?? "");
$role = sanitize($data["role"] ?? "");
$department = sanitize($data["department"] ?? "");
$email = sanitize($data["email"] ?? "");
$salary = !empty($data["salary"]) ? (float)$data["salary"] : 0;
$join_date = !empty($data["join_date"]) ? $data["join_date"] : date("Y-m-d");

if (empty($name) || empty($phone) || empty($role)) {
    sendError("Name, phone and role are required.", 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare("INSERT INTO staff (name, phone, role, department, email, salary, join_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)");
$stmt->execute([$name, $phone, $role, $department, $email, $salary, $join_date]);

sendSuccess(["id" => $pdo->lastInsertId(), "message" => "Staff member added successfully"]);

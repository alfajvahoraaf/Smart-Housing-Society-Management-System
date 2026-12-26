<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();

$required = ["flat_id","name","phone","resident_type"];
foreach ($required as $f) { if (empty($body[$f])) sendError("Field '$f' is required."); }

$flatId  = intval($body["flat_id"]);
$name    = sanitize($body["name"]);
$email   = sanitize($body["email"] ?? "");
$phone   = sanitize($body["phone"]);
$altPhone= sanitize($body["alternate_phone"] ?? "");
$dob     = !empty($body["date_of_birth"]) ? $body["date_of_birth"] : null;
$gender  = !empty($body["gender"]) ? $body["gender"] : null;
$aadhaar = sanitize($body["aadhaar_number"] ?? "");
$occ     = sanitize($body["occupation"] ?? "");
$type    = $body["resident_type"];
$moveIn  = !empty($body["move_in_date"]) ? $body["move_in_date"] : null;
$ecName  = sanitize($body["emergency_contact_name"] ?? "");
$ecPhone = sanitize($body["emergency_contact_phone"] ?? "");
$notes   = sanitize($body["notes"] ?? "");

if (!in_array($type, ["owner","tenant"])) sendError("Invalid resident type.");
$flat = $pdo->prepare("SELECT id, status FROM flats WHERE id = ?");
$flat->execute([$flatId]);
$flatRow = $flat->fetch();
if (!$flatRow) sendError("Flat not found.");

if (!empty($email)) {
    $exists = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $exists->execute([$email]);
    if ($exists->fetch()) sendError("A user with this email already exists.");
}

$pdo->beginTransaction();
try {
    // Create user account if email given
    $userId = null;
    if (!empty($email)) {
        $defaultPass = password_hash("Welcome@123", PASSWORD_DEFAULT);
        $us = $pdo->prepare("INSERT INTO users (name, email, password, role, phone) VALUES (?,?,?,?,?)");
        $us->execute([$name, $email, $defaultPass, "resident", $phone]);
        $userId = $pdo->lastInsertId();
    }

    $stmt = $pdo->prepare("INSERT INTO residents (user_id,flat_id,name,email,phone,alternate_phone,date_of_birth,gender,aadhaar_number,occupation,resident_type,move_in_date,emergency_contact_name,emergency_contact_phone,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
    $stmt->execute([$userId,$flatId,$name,$email,$phone,$altPhone,$dob,$gender,$aadhaar,$occ,$type,$moveIn,$ecName,$ecPhone,$notes]);
    $resId = $pdo->lastInsertId();

    $pdo->prepare("UPDATE flats SET status='occupied' WHERE id=?")->execute([$flatId]);
    $pdo->commit();
    sendSuccess(["id" => $resId, "user_id" => $userId], "Resident created successfully.", 201);
} catch (Exception $e) {
    $pdo->rollBack();
    sendError("Failed to create resident: " . $e->getMessage(), 500);
}

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "PUT" && $_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$body = getRequestBody();
$id = intval($body["id"] ?? $_GET["id"] ?? 0);
if (!$id) sendError("ID required.");

if ($authUser["role"] === "resident") {
    $check = $pdo->prepare("SELECT id FROM residents WHERE id=? AND user_id=?");
    $check->execute([$id, $authUser["id"]]);
    if (!$check->fetch()) sendError("Forbidden.", 403);
}

$resStmt = $pdo->prepare("SELECT id, user_id FROM residents WHERE id=?");
$resStmt->execute([$id]);
$existingResident = $resStmt->fetch();
if (!$existingResident) sendError("Resident not found.", 404);

$fields = [];
$params = [];
$allowed = ["name","email","phone","alternate_phone","date_of_birth","gender","occupation","emergency_contact_name","emergency_contact_phone","notes"];
if ($authUser["role"] === "admin") $allowed = array_merge($allowed, ["flat_id","resident_type","move_in_date","move_out_date","aadhaar_number","is_active"]);

$stringFields = ["name","email","phone","alternate_phone","occupation","emergency_contact_name","emergency_contact_phone","notes","aadhaar_number"];
$nullableFields = ["date_of_birth","move_in_date","move_out_date","gender"];
foreach ($allowed as $f) {
    if (array_key_exists($f, $body)) {
        if (in_array($f, $nullableFields, true)) {
            $val = ($body[$f] === "" || $body[$f] === null) ? null : $body[$f];
        } else {
            $val = in_array($f, $stringFields, true) ? sanitize((string)($body[$f] ?? "")) : $body[$f];
        }
        if ($f === "email" && !empty($val) && !filter_var($val, FILTER_VALIDATE_EMAIL)) {
            sendError("Invalid email format.");
        }
        $fields[] = "$f = ?";
        $params[] = $val;
    }
}
if (empty($fields)) sendError("No fields to update.");

if (!empty($existingResident["user_id"]) && isset($body["email"])) {
    $newEmail = sanitize((string)$body["email"]);
    if (!empty($newEmail)) {
        $dup = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
        $dup->execute([$newEmail, $existingResident["user_id"]]);
        if ($dup->fetch()) sendError("A user with this email already exists.");
    }
}

$params[] = $id;
$sql = "UPDATE residents SET " . implode(", ", $fields) . ", updated_at=NOW() WHERE id=?";
$pdo->prepare($sql)->execute($params);

if (!empty($existingResident["user_id"])) {
    $userFields = [];
    $userParams = [];
    foreach (["name", "email", "phone"] as $uf) {
        if (isset($body[$uf])) {
            $userFields[] = "$uf = ?";
            $userParams[] = sanitize((string)$body[$uf]);
        }
    }
    if ($authUser["role"] === "admin" && isset($body["is_active"])) {
        $userFields[] = "is_active = ?";
        $userParams[] = intval($body["is_active"]) ? 1 : 0;
    }
    if (!empty($userFields)) {
        $userParams[] = $existingResident["user_id"];
        $pdo->prepare("UPDATE users SET " . implode(", ", $userFields) . " WHERE id=?")->execute($userParams);
    }
}

sendSuccess(null, "Resident updated successfully.");

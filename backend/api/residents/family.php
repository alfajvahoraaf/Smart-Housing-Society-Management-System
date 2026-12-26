<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

$residentId = intval($_GET["resident_id"] ?? 0);
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Resident profile not found.", 404);
    $residentId = (int)$res["id"];
}

if ($method === "GET") {
    if (!$residentId) sendError("Resident ID is required.");
    $stmt = $pdo->prepare("SELECT * FROM family_members WHERE resident_id = ? ORDER BY id DESC");
    $stmt->execute([$residentId]);
    sendSuccess($stmt->fetchAll());
}

if ($method === "POST") {
    $body = getRequestBody();
    $targetResId = $authUser["role"] === "resident" ? $residentId : intval($body["resident_id"] ?? $residentId);
    $name     = sanitize($body["name"] ?? "");
    $relation = sanitize($body["relation"] ?? "");
    $gender   = $body["gender"] ?? null;
    $dob      = !empty($body["date_of_birth"]) ? $body["date_of_birth"] : null;
    $phone    = sanitize($body["phone"] ?? "");

    if (!$targetResId || empty($name) || empty($relation)) {
        sendError("Name and relation are required.");
    }
    if ($gender && !in_array($gender, ["male", "female", "other"], true)) {
        sendError("Invalid gender.");
    }

    $ins = $pdo->prepare("INSERT INTO family_members (resident_id, name, relation, date_of_birth, gender, phone) VALUES (?, ?, ?, ?, ?, ?)");
    $ins->execute([$targetResId, $name, $relation, $dob, $gender, $phone]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Family member added.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Family member ID required.");

    if ($authUser["role"] === "resident") {
        $del = $pdo->prepare("DELETE FROM family_members WHERE id = ? AND resident_id = ?");
        $del->execute([$id, $residentId]);
    } else {
        $del = $pdo->prepare("DELETE FROM family_members WHERE id = ?");
        $del->execute([$id]);
    }
    if ($del->rowCount() === 0) sendError("Family member not found.", 404);
    sendSuccess(null, "Family member removed.");
}

sendError("Method not allowed", 405);

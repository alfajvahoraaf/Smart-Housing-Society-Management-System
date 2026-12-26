<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin","resident","security"]);
$pdo = getDBConnection();

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    requireAuth(["admin"]);
    $body = getRequestBody();
    if (empty($body["name"])) sendError("Building name required.");
    $stmt = $pdo->prepare("INSERT INTO buildings (name, total_floors, description) VALUES (?,?,?)");
    $stmt->execute([sanitize($body["name"]), intval($body["total_floors"] ?? 1), sanitize($body["description"] ?? "")]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Building created.", 201);
}

$stmt = $pdo->query("SELECT b.*, (SELECT COUNT(*) FROM flats WHERE building_id=b.id) AS total_flats, (SELECT COUNT(*) FROM flats WHERE building_id=b.id AND status='occupied') AS occupied_flats FROM buildings b ORDER BY b.name");
sendSuccess(["buildings" => $stmt->fetchAll()]);

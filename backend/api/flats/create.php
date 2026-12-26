<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();
$required = ["building_id","wing","flat_number","flat_type"];
foreach ($required as $f) { if (empty($body[$f])) sendError("Field '$f' is required."); }

$stmt = $pdo->prepare("INSERT INTO flats (building_id,wing,flat_number,floor,flat_type,area_sqft,has_parking,parking_number) VALUES (?,?,?,?,?,?,?,?)");
try {
    $stmt->execute([intval($body["building_id"]), strtoupper($body["wing"]), $body["flat_number"], intval($body["floor"] ?? 0), $body["flat_type"], $body["area_sqft"] ?? null, intval($body["has_parking"] ?? 0), $body["parking_number"] ?? null]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Flat created.", 201);
} catch(PDOException $e) {
    if ($e->getCode() == 23000) sendError("A flat with this number already exists in this wing/building.");
    sendError("Error: " . $e->getMessage(), 500);
}

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "DELETE" && $_SERVER["REQUEST_METHOD"] !== "POST") {
    sendError("Method not allowed", 405);
}
requireAuth(["admin"]);

$data = json_decode(file_get_contents("php://input"), true) ?? $_POST;
$id = !empty($data["id"]) ? (int)$data["id"] : (!empty($_GET["id"]) ? (int)$_GET["id"] : 0);

if (!$id) {
    sendError("Staff ID is required.", 422);
}

$pdo = getDBConnection();
$st = $pdo->prepare("SELECT user_id FROM staff WHERE id = ?");
$st->execute([$id]);
$staffRow = $st->fetch();
if (!$staffRow) {
    sendError("Staff member not found.", 404);
}

$pdo->prepare("UPDATE staff SET is_active = 0 WHERE id = ?")->execute([$id]);
if (!empty($staffRow["user_id"])) {
    $pdo->prepare("UPDATE users SET is_active = 0 WHERE id = ?")->execute([$staffRow["user_id"]]);
}

sendSuccess(["message" => "Staff member removed successfully"]);

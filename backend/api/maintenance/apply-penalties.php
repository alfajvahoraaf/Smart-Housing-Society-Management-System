<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/penalties.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
requireAuth(["admin"]);

try {
    $pdo = getDBConnection();
    $result = applyOverduePenalties($pdo);
    sendSuccess($result, "Marked {$result["updated"]} overdue bill(s) and applied late penalties.");
} catch (Exception $e) {
    sendError("Failed to apply penalties: " . $e->getMessage(), 500);
}

<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/payment_gateway.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$body = getRequestBody();

$orderId   = trim($body["order_id"] ?? "");
$paymentId = trim($body["payment_id"] ?? "");
$signature = trim($body["signature"] ?? "");
$method    = $body["payment_method"] ?? "upi";

if (empty($orderId) || empty($paymentId) || empty($signature)) {
    sendError("Order ID, payment ID, and signature are required.");
}

$ordStmt = $pdo->prepare("SELECT * FROM payment_orders WHERE order_id = ? LIMIT 1");
$ordStmt->execute([$orderId]);
$order = $ordStmt->fetch();
if (!$order) sendError("Order not found.", 404);

if ($authUser["role"] === "resident" && (int)$order["user_id"] !== (int)$authUser["id"]) {
    sendError("Forbidden.", 403);
}

$cfg = getGatewayConfig();
$expectedSig = hash_hmac("sha256", "$orderId|$paymentId", $cfg["key_secret"]);
if (!hash_equals($expectedSig, $signature)) {
    $pdo->prepare("UPDATE payment_orders SET status = 'failed', updated_at = NOW() WHERE id = ?")->execute([$order["id"]]);
    sendError("Invalid payment signature.", 400);
}

try {
    $res = finalizeGatewayPayment($pdo, $orderId, $paymentId, $signature, $method);
    sendSuccess($res, "Payment verified and recorded successfully.", 201);
} catch (Exception $e) {
    sendError("Payment verification failed: " . $e->getMessage(), 500);
}

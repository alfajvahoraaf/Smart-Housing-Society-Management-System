<?php
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/payment_gateway.php";

header("Content-Type: application/json; charset=UTF-8");
if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);

$rawBody = file_get_contents("php://input");
$sigHeader = $_SERVER["HTTP_X_RAZORPAY_SIGNATURE"] ?? "";
$cfg = getGatewayConfig();

if (empty($sigHeader) || !hash_equals(hash_hmac("sha256", $rawBody, $cfg["webhook_secret"]), $sigHeader)) {
    sendError("Invalid webhook signature.", 401);
}

$event = json_decode($rawBody, true);
if (!is_array($event)) sendError("Invalid payload.", 400);

if (($event["event"] ?? "") === "payment.captured") {
    $entity    = $event["payload"]["payment"]["entity"] ?? [];
    $orderId   = $entity["order_id"] ?? "";
    $paymentId = $entity["id"] ?? "";
    $method    = $entity["method"] ?? "upi";

    if ($orderId && $paymentId) {
        try {
            $pdo = getDBConnection();
            $res = finalizeGatewayPayment($pdo, $orderId, $paymentId, $sigHeader, $method);
            sendSuccess($res, "Webhook processed.");
        } catch (Exception $e) {
            sendError("Webhook processing error: " . $e->getMessage(), 500);
        }
    }
}

sendSuccess(["ignored" => true], "Webhook received.");

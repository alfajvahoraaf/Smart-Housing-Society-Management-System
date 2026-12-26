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

$billId = intval($body["bill_id"] ?? 0);
$amount = floatval($body["amount"] ?? 0);
if (!$billId || $amount <= 0) sendError("Valid bill ID and positive amount are required.");

$bs = $pdo->prepare("SELECT * FROM maintenance_bills WHERE id = ? LIMIT 1");
$bs->execute([$billId]);
$bill = $bs->fetch();
if (!$bill) sendError("Bill not found.", 404);
if ($bill["status"] === "paid" || $bill["status"] === "waived") sendError("Bill is already {$bill["status"]}.");

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res || (int)$res["flat_id"] !== (int)$bill["flat_id"]) {
        sendError("Forbidden. You can only pay bills for your own flat.", 403);
    }
}

$outstanding = (float)$bill["total_amount"] - (float)$bill["paid_amount"];
if ($amount > $outstanding + 0.01) {
    sendError("Amount exceeds outstanding balance (Rs. $outstanding).");
}

$cfg = getGatewayConfig();
$orderId = "";

if ($cfg["mode"] === "razorpay" && function_exists("curl_init")) {
    $ch = curl_init("https://api.razorpay.com/v1/orders");
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD        => $cfg["key_id"] . ":" . $cfg["key_secret"],
        CURLOPT_POST           => true,
        CURLOPT_HTTPHEADER     => ["Content-Type: application/json"],
        CURLOPT_POSTFIELDS     => json_encode([
            "amount"   => (int)round($amount * 100),
            "currency" => "INR",
            "receipt"  => "bill_{$billId}_" . time(),
        ]),
    ]);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $decoded = json_decode($resp ?: "", true);
    if ($code >= 200 && $code < 300 && !empty($decoded["id"])) {
        $orderId = $decoded["id"];
    } else {
        sendError("Razorpay order creation failed.", 502);
    }
} else {
    $orderId = "order_sbx_" . bin2hex(random_bytes(6));
}

$ins = $pdo->prepare("INSERT INTO payment_orders (bill_id, user_id, gateway, order_id, amount, currency, status) VALUES (?, ?, ?, ?, ?, 'INR', 'created')");
$ins->execute([$billId, $authUser["id"], $cfg["mode"], $orderId, $amount]);

// For sandbox mode, also return a demo payment_id + valid HMAC signature so the checkout flow tests real HMAC verification
$sandboxPayload = null;
if ($cfg["mode"] === "sandbox") {
    $demoPayId = "pay_sbx_" . bin2hex(random_bytes(6));
    $demoSig   = hash_hmac("sha256", "$orderId|$demoPayId", $cfg["key_secret"]);
    $sandboxPayload = ["payment_id" => $demoPayId, "signature" => $demoSig];
}

sendSuccess([
    "order_id" => $orderId,
    "amount"   => $amount,
    "currency" => "INR",
    "mode"     => $cfg["mode"],
    "key_id"   => $cfg["key_id"],
    "sandbox"  => $sandboxPayload,
], "Payment order created.", 201);

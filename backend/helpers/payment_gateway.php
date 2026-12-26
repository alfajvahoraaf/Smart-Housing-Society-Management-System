<?php
require_once __DIR__ . "/notifications.php";

function getGatewayConfig(): array {
    $keyId     = getenv("RAZORPAY_KEY_ID") ?: "";
    $keySecret = getenv("RAZORPAY_KEY_SECRET") ?: "society_sandbox_secret_key";
    $whSecret  = getenv("RAZORPAY_WEBHOOK_SECRET") ?: $keySecret;
    $isLive    = !empty($keyId) && !empty(getenv("RAZORPAY_KEY_SECRET"));

    return [
        "mode"           => $isLive ? "razorpay" : "sandbox",
        "key_id"         => $isLive ? $keyId : "rzp_test_sandbox_key",
        "key_secret"     => $keySecret,
        "webhook_secret" => $whSecret,
    ];
}

function finalizeGatewayPayment(PDO $pdo, string $orderId, string $paymentId, string $signature, string $method = "upi"): array {
    $ordStmt = $pdo->prepare("SELECT * FROM payment_orders WHERE order_id = ? LIMIT 1");
    $ordStmt->execute([$orderId]);
    $order = $ordStmt->fetch();
    if (!$order) {
        throw new RuntimeException("Order not found.");
    }
    if ($order["status"] === "paid") {
        return ["already_paid" => true, "order_id" => $orderId];
    }

    $billStmt = $pdo->prepare("SELECT * FROM maintenance_bills WHERE id = ? LIMIT 1");
    $billStmt->execute([$order["bill_id"]]);
    $bill = $billStmt->fetch();
    if (!$bill) {
        throw new RuntimeException("Bill not found.");
    }

    $amount = (float)$order["amount"];
    $receipt = "RCP-" . date("Y") . "-" . str_pad(rand(10000, 99999), 5, "0", STR_PAD_LEFT);
    $validMethods = ["cash", "bank_transfer", "upi", "cheque", "other"];
    $payMethod = in_array($method, $validMethods, true) ? $method : "upi";

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE payment_orders SET status = 'paid', payment_id = ?, signature = ?, updated_at = NOW() WHERE id = ?")
            ->execute([$paymentId, $signature, $order["id"]]);

        $ins = $pdo->prepare(
            "INSERT INTO maintenance_payments (bill_id, receipt_number, amount, payment_method, payment_date, transaction_reference, notes, recorded_by)
             VALUES (?, ?, ?, ?, CURDATE(), ?, ?, ?)"
        );
        $ins->execute([
            $bill["id"],
            $receipt,
            $amount,
            $payMethod,
            $paymentId,
            "Online Gateway Payment ($orderId)",
            $order["user_id"],
        ]);
        $payId = (int)$pdo->lastInsertId();

        $newPaid = (float)$bill["paid_amount"] + $amount;
        $newStatus = ($newPaid >= (float)$bill["total_amount"] - 0.01) ? "paid" : "partial";
        $pdo->prepare("UPDATE maintenance_bills SET paid_amount = ?, status = ?, updated_at = NOW() WHERE id = ?")
            ->execute([$newPaid, $newStatus, $bill["id"]]);

        $mn = date("F", mktime(0, 0, 0, $bill["bill_month"], 1, $bill["bill_year"]));
        createNotification(
            $pdo,
            (int)$order["user_id"],
            "Online Payment Confirmed",
            "Your online payment of Rs. " . number_format($amount, 2) . " for $mn {$bill["bill_year"]} is confirmed. Receipt: $receipt.",
            "payment",
            $payId
        );

        $pdo->commit();
        return ["receipt_number" => $receipt, "payment_id" => $payId, "already_paid" => false];
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

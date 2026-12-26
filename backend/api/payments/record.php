<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$body = getRequestBody();

$billId  = intval($body["bill_id"] ?? 0);
$amount  = floatval($body["amount"] ?? 0);
$method  = $body["payment_method"] ?? "cash";
$date    = $body["payment_date"] ?? date("Y-m-d");
$txnRef  = sanitize($body["transaction_reference"] ?? "");
$notes   = sanitize($body["notes"] ?? "");

if (!$billId) sendError("Bill ID required.");
if ($amount <= 0) sendError("Amount must be positive.");
if (!in_array($method, ["cash","bank_transfer","upi","cheque","other"])) sendError("Invalid payment method.");

$bill = $pdo->prepare("SELECT * FROM maintenance_bills WHERE id=?");
$bill->execute([$billId]);
$b = $bill->fetch();
if (!$b) sendError("Bill not found.", 404);

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res || (int)$res["flat_id"] !== (int)$b["flat_id"]) {
        sendError("Forbidden. You can only pay bills for your own flat.", 403);
    }
}
if ($b["status"] === "paid" || $b["status"] === "waived") sendError("This bill is already " . $b["status"] . ".");

$outstanding = $b["total_amount"] - $b["paid_amount"];
if ($amount > $outstanding + 0.01) sendError("Payment amount (₹$amount) exceeds outstanding balance (₹$outstanding).");

$receipt = "RCP-" . date("Y") . "-" . str_pad(rand(10000,99999), 5, "0", STR_PAD_LEFT);

$pdo->beginTransaction();
try {
    $ins = $pdo->prepare("INSERT INTO maintenance_payments (bill_id,receipt_number,amount,payment_method,payment_date,transaction_reference,notes,recorded_by) VALUES (?,?,?,?,?,?,?,?)");
    $ins->execute([$billId,$receipt,$amount,$method,$date,$txnRef,$notes,$authUser["id"]]);
    $payId = $pdo->lastInsertId();

    $newPaid = $b["paid_amount"] + $amount;
    $newStatus = ($newPaid >= $b["total_amount"] - 0.01) ? "paid" : "partial";
    $pdo->prepare("UPDATE maintenance_bills SET paid_amount=?, status=?, updated_at=NOW() WHERE id=?")->execute([$newPaid,$newStatus,$billId]);

    // Notify resident
    $rs = $pdo->prepare("SELECT r.user_id FROM residents r WHERE r.flat_id=? AND r.is_active=1 AND r.user_id IS NOT NULL LIMIT 1");
    $rs->execute([$b["flat_id"]]);
    $res = $rs->fetch();
    if ($res) {
        $mn = date("F", mktime(0,0,0,$b["bill_month"],1,$b["bill_year"]));
        createNotification($pdo, $res["user_id"], "Payment Recorded", "Your payment of Rs. " . number_format($amount,2) . " for $mn " . $b["bill_year"] . " has been recorded. Receipt: $receipt.", "payment", $payId);
    }
    $pdo->commit();
    sendSuccess(["receipt_number"=>$receipt,"payment_id"=>$payId], "Payment recorded successfully.", 201);
} catch(Exception $e) {
    $pdo->rollBack();
    sendError("Error recording payment: " . $e->getMessage(), 500);
}

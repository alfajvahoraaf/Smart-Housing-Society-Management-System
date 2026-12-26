<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();
$id = intval($_GET["id"] ?? 0);
if (!$id) sendError("Bill ID required.");

$stmt = $pdo->prepare("SELECT mb.*, f.flat_number, f.wing, b.name AS building_name, r.name AS resident_name, r.phone AS resident_phone FROM maintenance_bills mb JOIN flats f ON mb.flat_id=f.id JOIN buildings b ON f.building_id=b.id LEFT JOIN residents r ON r.flat_id=f.id AND r.is_active=1 WHERE mb.id=?");
$stmt->execute([$id]);
$bill = $stmt->fetch();
if (!$bill) sendError("Bill not found.", 404);

if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id=? LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res || $res["flat_id"] != $bill["flat_id"]) sendError("Forbidden.", 403);
}

$payments = $pdo->prepare("SELECT mp.*, u.name AS recorded_by_name FROM maintenance_payments mp LEFT JOIN users u ON mp.recorded_by=u.id WHERE mp.bill_id=? ORDER BY mp.payment_date DESC");
$payments->execute([$id]);
$bill["payments"] = $payments->fetchAll();
sendSuccess($bill);

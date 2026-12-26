<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin","resident"]);
$pdo = getDBConnection();

$rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
$rs->execute([$authUser["id"]]);
$resident = $rs->fetch();
if (!$resident && $authUser["role"] !== "admin") sendError("Resident profile not found.", 404);

$body = getRequestBody();
if ($authUser["role"] === "admin") {
    $resId  = intval($body["resident_id"] ?? 0);
    $flatId = intval($body["flat_id"] ?? 0);
    if (!$resId || !$flatId) sendError("Resident ID and Flat ID are required.");
} else {
    $resId  = $resident["id"];
    $flatId = $resident["flat_id"];
}

$subject  = sanitize($body["subject"] ?? "");
$desc     = sanitize($body["description"] ?? "");
$category = $body["category"] ?? "other";
$location = sanitize($body["location"] ?? "");
$priority = $body["priority"] ?? "medium";

if (empty($subject) || empty($desc)) sendError("Subject and description are required.");

$imagePath = null;
if (!empty($_FILES["image"]["name"])) {
    if ($_FILES["image"]["size"] > 2 * 1024 * 1024) sendError("Image must be < 2MB.");
    $allowed = ["image/jpeg" => "jpg", "image/png" => "png", "image/webp" => "webp"];
    $finfo = function_exists("finfo_open") ? finfo_open(FILEINFO_MIME_TYPE) : null;
    $mime = $finfo ? finfo_file($finfo, $_FILES["image"]["tmp_name"]) : ($_FILES["image"]["type"] ?? "");
    if ($finfo) finfo_close($finfo);
    if (!isset($allowed[$mime])) sendError("Invalid image type.");
    $uploadDir = __DIR__ . "/../../uploads/complaints";
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
    $ext = $allowed[$mime];
    $fn  = "complaint_" . time() . "_" . rand(1000, 9999) . ".$ext";
    if (!move_uploaded_file($_FILES["image"]["tmp_name"], "$uploadDir/$fn")) {
        sendError("Failed to upload image.", 500);
    }
    $imagePath = "uploads/complaints/$fn";
}

$ins = $pdo->prepare("INSERT INTO complaints (resident_id,flat_id,category,subject,description,location,image_path,priority) VALUES (?,?,?,?,?,?,?,?)");
$ins->execute([$resId,$flatId,$category,$subject,$desc,$location,$imagePath,$priority]);
$cId = $pdo->lastInsertId();

// Notify admins
notifyAllAdmins($pdo, "New Complaint Received", "A new $priority complaint '$subject' has been submitted.", "complaint", $cId);
sendSuccess(["id"=>$cId], "Complaint submitted successfully.", 201);

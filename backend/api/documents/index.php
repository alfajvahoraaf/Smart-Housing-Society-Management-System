<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

$residentFlatId = 0;
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    $residentFlatId = $res ? (int)$res["flat_id"] : 0;
}

if ($method === "GET") {
    $where = ["1=1"];
    $params = [];
    if ($authUser["role"] === "resident") {
        $where[] = "(d.flat_id IS NULL OR d.flat_id = ?)";
        $params[] = $residentFlatId;
    }
    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT d.*, f.flat_number, f.wing, b.name AS building_name, u.name AS uploaded_by_name
         FROM documents d
         LEFT JOIN flats f ON d.flat_id = f.id
         LEFT JOIN buildings b ON f.building_id = b.id
         LEFT JOIN users u ON d.uploaded_by = u.id
         WHERE $whereStr
         ORDER BY d.created_at DESC"
    );
    $stmt->execute($params);
    sendSuccess(["documents" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    $title    = sanitize($_POST["title"] ?? "");
    $category = $_POST["category"] ?? "other";
    $expiry   = !empty($_POST["expiry_date"]) ? $_POST["expiry_date"] : null;
    $flatId   = $authUser["role"] === "resident" ? $residentFlatId : (!empty($_POST["flat_id"]) ? intval($_POST["flat_id"]) : null);

    if (empty($title)) sendError("Document title is required.");
    if (!in_array($category, ["bylaws","agm_minutes","noc","rent_agreement","circular","other"], true)) {
        sendError("Invalid category.");
    }
    if ($authUser["role"] === "resident" && !$flatId) sendError("Resident profile not found.", 404);
    if (empty($_FILES["file"]["name"])) sendError("Please select a file to upload.");
    if ($_FILES["file"]["size"] > 5 * 1024 * 1024) sendError("File must be under 5MB.");

    $allowed = [
        "application/pdf" => "pdf",
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp",
    ];
    $finfo = function_exists("finfo_open") ? finfo_open(FILEINFO_MIME_TYPE) : null;
    $mime  = $finfo ? finfo_file($finfo, $_FILES["file"]["tmp_name"]) : ($_FILES["file"]["type"] ?? "");
    if ($finfo) finfo_close($finfo);
    if (!isset($allowed[$mime])) sendError("Only PDF, JPG, PNG, and WEBP files are allowed.");

    $uploadDir = __DIR__ . "/../../uploads/documents";
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
    $ext = $allowed[$mime];
    $fn  = "doc_" . time() . "_" . rand(1000, 9999) . ".$ext";
    if (!move_uploaded_file($_FILES["file"]["tmp_name"], "$uploadDir/$fn")) {
        sendError("Failed to save uploaded file.", 500);
    }

    $filePath = "uploads/documents/$fn";
    $ins = $pdo->prepare("INSERT INTO documents (title, category, flat_id, file_path, expiry_date, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)");
    $ins->execute([$title, $category, $flatId, $filePath, $expiry, $authUser["id"]]);
    sendSuccess(["id" => $pdo->lastInsertId(), "file_path" => $filePath], "Document uploaded.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Document ID required.");
    if ($authUser["role"] === "resident") {
        $del = $pdo->prepare("DELETE FROM documents WHERE id = ? AND flat_id = ?");
        $del->execute([$id, $residentFlatId]);
    } else {
        $del = $pdo->prepare("DELETE FROM documents WHERE id = ?");
        $del->execute([$id]);
    }
    if ($del->rowCount() === 0) sendError("Document not found.", 404);
    sendSuccess(null, "Document deleted.");
}

sendError("Method not allowed", 405);

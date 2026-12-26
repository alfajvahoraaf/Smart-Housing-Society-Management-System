<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident", "security"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

$resident = null;
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $resident = $rs->fetch();
}

if ($method === "GET") {
    $search = trim($_GET["search"] ?? "");
    $where = ["v.is_active = 1"];
    $params = [];

    if ($authUser["role"] === "resident") {
        if (!$resident) sendSuccess(["vehicles" => []]);
        $where[] = "v.flat_id = ?";
        $params[] = $resident["flat_id"];
    }
    if ($search) {
        $where[] = "(v.vehicle_number LIKE ? OR v.sticker_number LIKE ? OR v.model LIKE ? OR f.flat_number LIKE ?)";
        $s = "%$search%";
        $params = array_merge($params, [$s, $s, $s, $s]);
    }

    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT v.*, f.flat_number, f.wing, f.parking_number, b.name AS building_name, r.name AS resident_name, r.phone AS resident_phone
         FROM vehicles v
         JOIN flats f ON v.flat_id = f.id
         JOIN buildings b ON f.building_id = b.id
         LEFT JOIN residents r ON v.resident_id = r.id
         WHERE $whereStr
         ORDER BY b.name ASC, f.flat_number ASC"
    );
    $stmt->execute($params);
    sendSuccess(["vehicles" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    if (!in_array($authUser["role"], ["admin", "resident"], true)) sendError("Forbidden.", 403);
    $body = getRequestBody();

    $flatId  = $authUser["role"] === "resident" ? ($resident["flat_id"] ?? 0) : intval($body["flat_id"] ?? 0);
    $resId   = $authUser["role"] === "resident" ? ($resident["id"] ?? null) : (!empty($body["resident_id"]) ? intval($body["resident_id"]) : null);
    $num     = strtoupper(sanitize($body["vehicle_number"] ?? ""));
    $type    = $body["vehicle_type"] ?? "four_wheeler";
    $model   = sanitize($body["model"] ?? "");
    $color   = sanitize($body["color"] ?? "");
    $sticker = strtoupper(sanitize($body["sticker_number"] ?? ""));

    if (!$flatId || empty($num)) sendError("Flat and vehicle number are required.");
    if (!in_array($type, ["two_wheeler", "four_wheeler", "ev", "other"], true)) sendError("Invalid vehicle type.");

    $ins = $pdo->prepare("INSERT INTO vehicles (flat_id, resident_id, vehicle_number, vehicle_type, model, color, sticker_number) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $ins->execute([$flatId, $resId, $num, $type, $model, $color, $sticker]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Vehicle registered.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Vehicle ID required.");
    if ($authUser["role"] === "resident") {
        if (!$resident) sendError("Forbidden.", 403);
        $del = $pdo->prepare("UPDATE vehicles SET is_active = 0 WHERE id = ? AND flat_id = ?");
        $del->execute([$id, $resident["flat_id"]]);
    } elseif ($authUser["role"] === "admin") {
        $del = $pdo->prepare("UPDATE vehicles SET is_active = 0 WHERE id = ?");
        $del->execute([$id]);
    } else {
        sendError("Forbidden.", 403);
    }
    if ($del->rowCount() === 0) sendError("Vehicle not found.", 404);
    sendSuccess(null, "Vehicle removed.");
}

sendError("Method not allowed", 405);

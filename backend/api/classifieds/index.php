<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $type = $_GET["type"] ?? "";
    $where = ["1=1"];
    $params = [];
    if (in_array($type, ["sell", "rent", "wanted", "lost_found"], true)) {
        $where[] = "c.type = ?";
        $params[] = $type;
    }
    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT c.*, r.name AS resident_name, f.flat_number, f.wing, b.name AS building_name
         FROM classifieds c
         JOIN residents r ON c.resident_id = r.id
         JOIN flats f ON c.flat_id = f.id
         JOIN buildings b ON f.building_id = b.id
         WHERE $whereStr
         ORDER BY FIELD(c.status, 'active', 'closed'), c.created_at DESC"
    );
    $stmt->execute($params);
    sendSuccess(["classifieds" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "create";

    if ($action === "close") {
        $id = intval($body["id"] ?? 0);
        if (!$id) sendError("Classified ID required.");
        if ($authUser["role"] === "resident") {
            $rs = $pdo->prepare("SELECT id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
            $rs->execute([$authUser["id"]]);
            $res = $rs->fetch();
            if (!$res) sendError("Resident not found.", 404);
            $upd = $pdo->prepare("UPDATE classifieds SET status = 'closed' WHERE id = ? AND resident_id = ?");
            $upd->execute([$id, $res["id"]]);
        } else {
            $upd = $pdo->prepare("UPDATE classifieds SET status = 'closed' WHERE id = ?");
            $upd->execute([$id]);
        }
        if ($upd->rowCount() === 0) sendError("Listing not found.", 404);
        sendSuccess(null, "Listing marked as closed.");
    }

    $rs = $pdo->prepare("SELECT id, flat_id, phone FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Active resident profile required to post classifieds.", 403);

    $type  = $body["type"] ?? "sell";
    $title = sanitize($body["title"] ?? "");
    $desc  = sanitize($body["description"] ?? "");
    $price = isset($body["price"]) && $body["price"] !== "" ? floatval($body["price"]) : null;
    $phone = sanitize($body["contact_phone"] ?? $res["phone"]);

    if (empty($title)) sendError("Title is required.");
    if (!in_array($type, ["sell", "rent", "wanted", "lost_found"], true)) sendError("Invalid listing type.");

    $ins = $pdo->prepare("INSERT INTO classifieds (resident_id, flat_id, type, title, description, price, contact_phone) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $ins->execute([$res["id"], $res["flat_id"], $type, $title, $desc, $price, $phone]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Listing posted.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Classified ID required.");
    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        if (!$res) sendError("Forbidden.", 403);
        $del = $pdo->prepare("DELETE FROM classifieds WHERE id = ? AND resident_id = ?");
        $del->execute([$id, $res["id"]]);
    } else {
        $del = $pdo->prepare("DELETE FROM classifieds WHERE id = ?");
        $del->execute([$id]);
    }
    if ($del->rowCount() === 0) sendError("Listing not found.", 404);
    sendSuccess(null, "Listing deleted.");
}

sendError("Method not allowed", 405);

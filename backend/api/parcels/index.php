<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

$authUser = requireAuth(["admin", "resident", "security"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $status = $_GET["status"] ?? "";
    $where = ["1=1"];
    $params = [];

    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        if (!$res) sendSuccess(["parcels" => []]);
        $where[] = "p.flat_id = ?";
        $params[] = $res["flat_id"];
    }
    if (in_array($status, ["at_gate", "collected"], true)) {
        $where[] = "p.status = ?";
        $params[] = $status;
    }

    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT p.*, f.flat_number, f.wing, b.name AS building_name, u.name AS logged_by_name
         FROM parcels p
         JOIN flats f ON p.flat_id = f.id
         JOIN buildings b ON f.building_id = b.id
         LEFT JOIN users u ON p.logged_by = u.id
         WHERE $whereStr
         ORDER BY FIELD(p.status, 'at_gate', 'collected'), p.created_at DESC"
    );
    $stmt->execute($params);
    sendSuccess(["parcels" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "create";

    if ($action === "collect") {
        $id = intval($body["id"] ?? 0);
        if (!$id) sendError("Parcel ID required.");

        if ($authUser["role"] === "resident") {
            $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
            $rs->execute([$authUser["id"]]);
            $res = $rs->fetch();
            if (!$res) sendError("Resident profile not found.", 404);
            $upd = $pdo->prepare("UPDATE parcels SET status = 'collected', collected_at = NOW() WHERE id = ? AND flat_id = ? AND status = 'at_gate'");
            $upd->execute([$id, $res["flat_id"]]);
        } else {
            $upd = $pdo->prepare("UPDATE parcels SET status = 'collected', collected_at = NOW() WHERE id = ? AND status = 'at_gate'");
            $upd->execute([$id]);
        }
        if ($upd->rowCount() === 0) sendError("Parcel not found or already collected.", 404);
        sendSuccess(null, "Parcel marked as collected.");
    }

    if (!in_array($authUser["role"], ["admin", "security"], true)) {
        sendError("Forbidden.", 403);
    }
    $flatId   = intval($body["flat_id"] ?? 0);
    $courier  = sanitize($body["courier_name"] ?? "");
    $tracking = sanitize($body["tracking_number"] ?? "");
    $desc     = sanitize($body["description"] ?? "");
    $notes    = sanitize($body["notes"] ?? "");

    if (!$flatId || empty($courier)) sendError("Flat and courier name are required.");

    $ins = $pdo->prepare("INSERT INTO parcels (flat_id, courier_name, tracking_number, description, logged_by, notes) VALUES (?, ?, ?, ?, ?, ?)");
    $ins->execute([$flatId, $courier, $tracking, $desc, $authUser["id"], $notes]);
    $pId = $pdo->lastInsertId();

    $rs = $pdo->prepare("SELECT user_id FROM residents WHERE flat_id = ? AND is_active = 1 AND user_id IS NOT NULL LIMIT 1");
    $rs->execute([$flatId]);
    $res = $rs->fetch();
    if ($res) {
        createNotification($pdo, (int)$res["user_id"], "Parcel at Gate", "A parcel from $courier" . ($tracking ? " ($tracking)" : "") . " has arrived at the gate.", "visitor", $pId);
    }

    sendSuccess(["id" => $pId], "Parcel logged at gate.", 201);
}

sendError("Method not allowed", 405);

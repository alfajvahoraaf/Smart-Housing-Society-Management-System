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
    $where = ["1=1"];
    $params = [];
    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        if (!$res) sendSuccess(["alerts" => []]);
        $where[] = "s.flat_id = ?";
        $params[] = $res["flat_id"];
    }
    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT s.*, r.name AS resident_name, r.phone AS resident_phone, f.flat_number, f.wing, b.name AS building_name, u.name AS acknowledged_by_name
         FROM sos_alerts s
         LEFT JOIN residents r ON s.resident_id = r.id
         JOIN flats f ON s.flat_id = f.id
         JOIN buildings b ON f.building_id = b.id
         LEFT JOIN users u ON s.acknowledged_by = u.id
         WHERE $whereStr
         ORDER BY FIELD(s.status, 'active', 'acknowledged', 'resolved'), s.created_at DESC
         LIMIT 50"
    );
    $stmt->execute($params);
    sendSuccess(["alerts" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "trigger";

    if ($action === "update_status") {
        if (!in_array($authUser["role"], ["admin", "security"], true)) {
            sendError("Forbidden.", 403);
        }
        $id = intval($body["id"] ?? 0);
        $status = $body["status"] ?? "";
        if (!$id || !in_array($status, ["acknowledged", "resolved"], true)) {
            sendError("Valid alert ID and status required.");
        }
        if ($status === "resolved") {
            $pdo->prepare("UPDATE sos_alerts SET status = 'resolved', acknowledged_by = COALESCE(acknowledged_by, ?), resolved_at = NOW() WHERE id = ?")->execute([$authUser["id"], $id]);
        } else {
            $pdo->prepare("UPDATE sos_alerts SET status = 'acknowledged', acknowledged_by = ? WHERE id = ?")->execute([$authUser["id"], $id]);
        }
        sendSuccess(null, "SOS alert marked as $status.");
    }

    // Trigger SOS
    $alertType = $body["alert_type"] ?? "security";
    $message   = sanitize($body["message"] ?? "Emergency assistance needed immediately!");
    if (!in_array($alertType, ["medical", "fire", "security", "lift", "other"], true)) {
        sendError("Invalid alert type.");
    }

    $residentId = null;
    $flatId = intval($body["flat_id"] ?? 0);
    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        if (!$res) sendError("Resident profile not found.", 404);
        $residentId = (int)$res["id"];
        $flatId = (int)$res["flat_id"];
    }
    if (!$flatId) sendError("Flat ID is required.");

    $ins = $pdo->prepare("INSERT INTO sos_alerts (resident_id, flat_id, alert_type, message) VALUES (?, ?, ?, ?)");
    $ins->execute([$residentId, $flatId, $alertType, $message]);
    $sosId = (int)$pdo->lastInsertId();

    $fl = $pdo->prepare("SELECT f.flat_number, f.wing, b.name AS building_name FROM flats f JOIN buildings b ON f.building_id = b.id WHERE f.id = ?");
    $fl->execute([$flatId]);
    $flatInfo = $fl->fetch();
    $flatLabel = $flatInfo ? "{$flatInfo["building_name"]} {$flatInfo["wing"]}-{$flatInfo["flat_number"]}" : "Flat #$flatId";

    $title = "SOS EMERGENCY (" . strtoupper($alertType) . ")";
    $notifMsg = "$flatLabel triggered an emergency alert: $message";
    notifyAllAdmins($pdo, $title, $notifMsg, "general", $sosId);

    $guards = $pdo->query("SELECT id FROM users WHERE role = 'security' AND is_active = 1")->fetchAll();
    foreach ($guards as $g) {
        createNotification($pdo, (int)$g["id"], $title, $notifMsg, "general", $sosId);
    }

    sendSuccess(["id" => $sosId], "SOS emergency alert sent to Security & Admin!", 201);
}

sendError("Method not allowed", 405);

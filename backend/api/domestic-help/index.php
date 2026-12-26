<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

$authUser = requireAuth(["admin", "resident", "security"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

$residentFlatId = null;
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    $residentFlatId = $res ? (int)$res["flat_id"] : 0;
}

if ($method === "GET") {
    $search = trim($_GET["search"] ?? "");
    $where = ["d.is_active = 1"];
    $params = [];

    if ($authUser["role"] === "resident") {
        if (!$residentFlatId) sendSuccess(["staff" => []]);
        $where[] = "(d.flat_id = ? OR d.flat_id IS NULL)";
        $params[] = $residentFlatId;
    }
    if ($search) {
        $where[] = "(d.name LIKE ? OR d.phone LIKE ? OR d.pass_code LIKE ?)";
        $s = "%$search%";
        $params = array_merge($params, [$s, $s, $s]);
    }

    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT d.*, f.flat_number, f.wing, b.name AS building_name
         FROM domestic_help d
         LEFT JOIN flats f ON d.flat_id = f.id
         LEFT JOIN buildings b ON f.building_id = b.id
         WHERE $whereStr
         ORDER BY d.is_inside DESC, d.name ASC"
    );
    $stmt->execute($params);
    sendSuccess(["staff" => $stmt->fetchAll()]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "create";

    if ($action === "toggle_entry") {
        if (!in_array($authUser["role"], ["admin", "security"], true)) {
            sendError("Forbidden.", 403);
        }
        $id = intval($body["id"] ?? 0);
        if (!$id) sendError("Domestic help ID required.");
        $st = $pdo->prepare("SELECT * FROM domestic_help WHERE id = ? AND is_active = 1");
        $st->execute([$id]);
        $dh = $st->fetch();
        if (!$dh) sendError("Record not found.", 404);

        $entering = !$dh["is_inside"];
        if ($entering) {
            $pdo->prepare("UPDATE domestic_help SET is_inside = 1, last_entry_at = NOW() WHERE id = ?")->execute([$id]);
            if ($dh["flat_id"]) {
                $rs = $pdo->prepare("SELECT user_id FROM residents WHERE flat_id = ? AND is_active = 1 AND user_id IS NOT NULL LIMIT 1");
                $rs->execute([$dh["flat_id"]]);
                $res = $rs->fetch();
                if ($res) {
                    createNotification($pdo, (int)$res["user_id"], "Domestic Help Arrived", "{$dh["name"]} ({$dh["category"]}) entered the society gate.", "visitor", $id);
                }
            }
            sendSuccess(["is_inside" => 1], "{$dh["name"]} marked as Inside.");
        } else {
            $pdo->prepare("UPDATE domestic_help SET is_inside = 0, last_exit_at = NOW() WHERE id = ?")->execute([$id]);
            sendSuccess(["is_inside" => 0], "{$dh["name"]} marked as Exited.");
        }
    }

    // Create domestic help (admin or resident for their flat)
    $name     = sanitize($body["name"] ?? "");
    $phone    = sanitize($body["phone"] ?? "");
    $category = $body["category"] ?? "maid";
    $flatId   = $authUser["role"] === "resident" ? $residentFlatId : (!empty($body["flat_id"]) ? intval($body["flat_id"]) : null);

    if (empty($name) || empty($phone)) sendError("Name and phone are required.");
    if (!in_array($category, ["maid", "cook", "driver", "nanny", "milkman", "gardener", "other"], true)) {
        sendError("Invalid category.");
    }
    if ($authUser["role"] === "resident" && !$flatId) sendError("Resident flat not found.", 404);

    $passCode = "DH-" . rand(1000, 9999);
    $ins = $pdo->prepare("INSERT INTO domestic_help (name, phone, category, flat_id, pass_code) VALUES (?, ?, ?, ?, ?)");
    $ins->execute([$name, $phone, $category, $flatId, $passCode]);
    sendSuccess(["id" => $pdo->lastInsertId(), "pass_code" => $passCode], "Domestic help registered.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("ID required.");
    if ($authUser["role"] === "resident") {
        $del = $pdo->prepare("UPDATE domestic_help SET is_active = 0 WHERE id = ? AND flat_id = ?");
        $del->execute([$id, $residentFlatId]);
    } elseif ($authUser["role"] === "admin") {
        $del = $pdo->prepare("UPDATE domestic_help SET is_active = 0 WHERE id = ?");
        $del->execute([$id]);
    } else {
        sendError("Forbidden.", 403);
    }
    if ($del->rowCount() === 0) sendError("Record not found.", 404);
    sendSuccess(null, "Domestic help removed.");
}

sendError("Method not allowed", 405);

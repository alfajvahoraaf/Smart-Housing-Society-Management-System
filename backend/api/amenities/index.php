<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";
require_once __DIR__ . "/../../helpers/notifications.php";

$authUser = requireAuth(["admin", "resident"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $amenities = $pdo->query("SELECT * FROM amenities WHERE is_active = 1 ORDER BY name ASC")->fetchAll();

    $where = ["1=1"];
    $params = [];
    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        if (!$res) {
            sendSuccess(["amenities" => $amenities, "bookings" => []]);
        }
        $where[] = "ab.flat_id = ?";
        $params[] = $res["flat_id"];
    }
    $whereStr = implode(" AND ", $where);
    $bs = $pdo->prepare(
        "SELECT ab.*, a.name AS amenity_name, a.booking_fee, r.name AS resident_name, f.flat_number, f.wing, b.name AS building_name
         FROM amenity_bookings ab
         JOIN amenities a ON ab.amenity_id = a.id
         JOIN residents r ON ab.resident_id = r.id
         JOIN flats f ON ab.flat_id = f.id
         JOIN buildings b ON f.building_id = b.id
         WHERE $whereStr
         ORDER BY ab.booking_date DESC, ab.start_time DESC"
    );
    $bs->execute($params);
    sendSuccess(["amenities" => $amenities, "bookings" => $bs->fetchAll()]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "book";

    if ($action === "create_amenity") {
        if ($authUser["role"] !== "admin") sendError("Forbidden.", 403);
        $name = sanitize($body["name"] ?? "");
        $desc = sanitize($body["description"] ?? "");
        $cap  = max(1, intval($body["capacity"] ?? 20));
        $fee  = max(0, floatval($body["booking_fee"] ?? 0));
        $open = $body["open_time"] ?? "06:00:00";
        $close= $body["close_time"] ?? "22:00:00";
        if (empty($name)) sendError("Amenity name is required.");
        $ins = $pdo->prepare("INSERT INTO amenities (name, description, capacity, booking_fee, open_time, close_time) VALUES (?, ?, ?, ?, ?, ?)");
        $ins->execute([$name, $desc, $cap, $fee, $open, $close]);
        sendSuccess(["id" => $pdo->lastInsertId()], "Amenity added.", 201);
    }

    if ($action === "update_booking_status") {
        $id = intval($body["id"] ?? 0);
        $status = $body["status"] ?? "";
        $note = sanitize($body["admin_note"] ?? "");
        if (!$id) sendError("Booking ID required.");

        if ($authUser["role"] === "resident") {
            if ($status !== "cancelled") sendError("Residents can only cancel bookings.", 403);
            $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
            $rs->execute([$authUser["id"]]);
            $res = $rs->fetch();
            if (!$res) sendError("Resident not found.", 404);
            $upd = $pdo->prepare("UPDATE amenity_bookings SET status = 'cancelled' WHERE id = ? AND flat_id = ? AND status IN ('pending','approved')");
            $upd->execute([$id, $res["flat_id"]]);
            if ($upd->rowCount() === 0) sendError("Booking not found.", 404);
            sendSuccess(null, "Booking cancelled.");
        }

        if (!in_array($status, ["approved", "rejected", "cancelled"], true)) sendError("Invalid status.");
        $bk = $pdo->prepare("SELECT ab.*, r.user_id, a.name AS amenity_name FROM amenity_bookings ab JOIN residents r ON ab.resident_id = r.id JOIN amenities a ON ab.amenity_id = a.id WHERE ab.id = ?");
        $bk->execute([$id]);
        $row = $bk->fetch();
        if (!$row) sendError("Booking not found.", 404);

        $pdo->prepare("UPDATE amenity_bookings SET status = ?, admin_note = ? WHERE id = ?")->execute([$status, $note, $id]);
        if ($row["user_id"]) {
            createNotification($pdo, (int)$row["user_id"], "Amenity Booking " . ucfirst($status), "Your booking for {$row["amenity_name"]} on {$row["booking_date"]} has been $status.", "general", $id);
        }
        sendSuccess(null, "Booking $status.");
    }

    // Book amenity
    $rs = $pdo->prepare("SELECT id, flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Active resident profile required to book amenities.", 404);

    $amenityId = intval($body["amenity_id"] ?? 0);
    $date      = $body["booking_date"] ?? "";
    $start     = $body["start_time"] ?? "";
    $end       = $body["end_time"] ?? "";
    $purpose   = sanitize($body["purpose"] ?? "");

    if (!$amenityId || empty($date) || empty($start) || empty($end)) {
        sendError("Amenity, date, start time, and end time are required.");
    }
    if ($start >= $end) sendError("End time must be after start time.");

    // Check overlapping approved/pending bookings
    $overlap = $pdo->prepare(
        "SELECT id FROM amenity_bookings
         WHERE amenity_id = ? AND booking_date = ? AND status IN ('pending', 'approved')
           AND NOT (end_time <= ? OR start_time >= ?)"
    );
    $overlap->execute([$amenityId, $date, $start, $end]);
    if ($overlap->fetch()) {
        sendError("This time slot overlaps with an existing booking.");
    }

    $ins = $pdo->prepare("INSERT INTO amenity_bookings (amenity_id, resident_id, flat_id, booking_date, start_time, end_time, purpose) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $ins->execute([$amenityId, $res["id"], $res["flat_id"], $date, $start, $end, $purpose]);
    $bId = (int)$pdo->lastInsertId();
    notifyAllAdmins($pdo, "New Amenity Booking", "A resident requested an amenity booking for $date ($start - $end).", "general", $bId);
    sendSuccess(["id" => $bId], "Amenity booking request submitted.", 201);
}

sendError("Method not allowed", 405);

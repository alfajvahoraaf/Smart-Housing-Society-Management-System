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
    $residentFlatId = 0;
    if ($authUser["role"] === "resident") {
        $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
        $rs->execute([$authUser["id"]]);
        $res = $rs->fetch();
        $residentFlatId = $res ? (int)$res["flat_id"] : 0;
    }

    $polls = $pdo->query("SELECT * FROM polls ORDER BY is_active DESC, created_at DESC")->fetchAll();
    foreach ($polls as &$p) {
        $os = $pdo->prepare(
            "SELECT po.id, po.option_text, COUNT(pv.id) AS votes
             FROM poll_options po
             LEFT JOIN poll_votes pv ON pv.option_id = po.id
             WHERE po.poll_id = ?
             GROUP BY po.id, po.option_text
             ORDER BY po.id ASC"
        );
        $os->execute([$p["id"]]);
        $p["options"] = $os->fetchAll();
        $p["total_votes"] = array_reduce($p["options"], fn($acc, $o) => $acc + (int)$o["votes"], 0);
        $p["voted_option_id"] = null;
        if ($residentFlatId) {
            $vs = $pdo->prepare("SELECT option_id FROM poll_votes WHERE poll_id = ? AND flat_id = ? LIMIT 1");
            $vs->execute([$p["id"], $residentFlatId]);
            $v = $vs->fetch();
            if ($v) $p["voted_option_id"] = (int)$v["option_id"];
        }
    }
    unset($p);
    sendSuccess(["polls" => $polls]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $action = $body["action"] ?? "vote";

    if ($action === "create") {
        if ($authUser["role"] !== "admin") sendError("Forbidden.", 403);
        $title   = sanitize($body["title"] ?? "");
        $desc    = sanitize($body["description"] ?? "");
        $expires = !empty($body["expires_at"]) ? $body["expires_at"] : null;
        $options = $body["options"] ?? [];

        if (empty($title) || !is_array($options) || count($options) < 2) {
            sendError("Poll title and at least 2 options are required.");
        }

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare("INSERT INTO polls (title, description, expires_at, created_by) VALUES (?, ?, ?, ?)");
            $ins->execute([$title, $desc, $expires, $authUser["id"]]);
            $pollId = (int)$pdo->lastInsertId();

            $optStmt = $pdo->prepare("INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)");
            foreach ($options as $opt) {
                $txt = sanitize((string)$opt);
                if (!empty($txt)) $optStmt->execute([$pollId, $txt]);
            }
            notifyAllResidents($pdo, "New Society Poll: $title", "Cast your flat's vote now.", "general", $pollId);
            $pdo->commit();
            sendSuccess(["id" => $pollId], "Poll created successfully.", 201);
        } catch (Exception $e) {
            $pdo->rollBack();
            sendError("Failed to create poll: " . $e->getMessage(), 500);
        }
    }

    if ($action === "toggle") {
        if ($authUser["role"] !== "admin") sendError("Forbidden.", 403);
        $id = intval($body["id"] ?? 0);
        if (!$id) sendError("Poll ID required.");
        $pdo->prepare("UPDATE polls SET is_active = NOT is_active WHERE id = ?")->execute([$id]);
        sendSuccess(null, "Poll status updated.");
    }

    // Cast vote (resident, 1 vote per flat)
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id = ? AND is_active = 1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) sendError("Active resident profile required to vote.", 403);

    $pollId   = intval($body["poll_id"] ?? 0);
    $optionId = intval($body["option_id"] ?? 0);
    if (!$pollId || !$optionId) sendError("Poll ID and Option ID are required.");

    $ps = $pdo->prepare("SELECT * FROM polls WHERE id = ? AND is_active = 1");
    $ps->execute([$pollId]);
    $poll = $ps->fetch();
    if (!$poll) sendError("Poll is closed or not found.", 404);
    if (!empty($poll["expires_at"]) && $poll["expires_at"] < date("Y-m-d")) {
        sendError("This poll has expired.");
    }

    $os = $pdo->prepare("SELECT id FROM poll_options WHERE id = ? AND poll_id = ?");
    $os->execute([$optionId, $pollId]);
    if (!$os->fetch()) sendError("Invalid poll option.");

    try {
        $ins = $pdo->prepare("INSERT INTO poll_votes (poll_id, option_id, flat_id, voted_by) VALUES (?, ?, ?, ?)");
        $ins->execute([$pollId, $optionId, $res["flat_id"], $authUser["id"]]);
        sendSuccess(null, "Vote recorded for your flat.", 201);
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) sendError("Your flat has already voted in this poll.");
        sendError("Failed to record vote.", 500);
    }
}

sendError("Method not allowed", 405);

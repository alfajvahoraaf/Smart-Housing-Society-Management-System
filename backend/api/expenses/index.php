<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

requireAuth(["admin"]);
$pdo = getDBConnection();
$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $category = $_GET["category"] ?? "";
    $year     = intval($_GET["year"] ?? 0);
    $where = ["1=1"];
    $params = [];
    if ($category) { $where[] = "e.category = ?"; $params[] = $category; }
    if ($year)     { $where[] = "YEAR(e.expense_date) = ?"; $params[] = $year; }

    $whereStr = implode(" AND ", $where);
    $stmt = $pdo->prepare(
        "SELECT e.*, u.name AS recorded_by_name
         FROM expenses e
         LEFT JOIN users u ON e.recorded_by = u.id
         WHERE $whereStr
         ORDER BY e.expense_date DESC, e.id DESC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $totalExpense = array_reduce($rows, fn($acc, $r) => $acc + (float)$r["amount"], 0.0);
    $totalCollected = (float)$pdo->query("SELECT COALESCE(SUM(paid_amount), 0) FROM maintenance_bills")->fetchColumn();

    sendSuccess([
        "expenses" => $rows,
        "total_expense" => $totalExpense,
        "total_income" => $totalCollected,
        "net_balance" => $totalCollected - $totalExpense,
    ]);
}

if ($method === "POST") {
    $body = getRequestBody();
    $title    = sanitize($body["title"] ?? "");
    $category = $body["category"] ?? "other";
    $vendor   = sanitize($body["vendor_name"] ?? "");
    $amount   = floatval($body["amount"] ?? 0);
    $date     = $body["expense_date"] ?? date("Y-m-d");
    $pm       = $body["payment_method"] ?? "bank_transfer";
    $ref      = sanitize($body["reference_number"] ?? "");
    $notes    = sanitize($body["notes"] ?? "");

    if (empty($title) || $amount <= 0) sendError("Title and positive amount are required.");
    if (!in_array($category, ["electricity","water","maintenance","security","salary","lift_amc","other"], true)) {
        sendError("Invalid category.");
    }
    if (!in_array($pm, ["cash","bank_transfer","upi","cheque","other"], true)) {
        sendError("Invalid payment method.");
    }

    $authUser = requireAuth(["admin"]);
    $ins = $pdo->prepare("INSERT INTO expenses (title, category, vendor_name, amount, expense_date, payment_method, reference_number, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $ins->execute([$title, $category, $vendor, $amount, $date, $pm, $ref, $notes, $authUser["id"]]);
    sendSuccess(["id" => $pdo->lastInsertId()], "Expense recorded.", 201);
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if (!$id) sendError("Expense ID required.");
    $pdo->prepare("DELETE FROM expenses WHERE id = ?")->execute([$id]);
    sendSuccess(null, "Expense deleted.");
}

sendError("Method not allowed", 405);

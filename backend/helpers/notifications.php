<?php
function createNotification(PDO $pdo, int $userId, string $title, string $message, string $type = "general", int $refId = null): void {
    $stmt = $pdo->prepare("INSERT INTO notifications (user_id, title, message, type, reference_id) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([$userId, $title, $message, $type, $refId]);
}

function notifyAllAdmins(PDO $pdo, string $title, string $message, string $type = "general", int $refId = null): void {
    $stmt = $pdo->query("SELECT id FROM users WHERE role = \"admin\" AND is_active = 1");
    foreach ($stmt->fetchAll() as $admin) {
        createNotification($pdo, $admin["id"], $title, $message, $type, $refId);
    }
}

function notifyAllResidents(PDO $pdo, string $title, string $message, string $type = "general", int $refId = null): void {
    $stmt = $pdo->query("SELECT id FROM users WHERE role = \"resident\" AND is_active = 1");
    foreach ($stmt->fetchAll() as $u) {
        createNotification($pdo, $u["id"], $title, $message, $type, $refId);
    }
}

<?php
if (php_sapi_name() !== "cli") {
    http_response_code(403);
    echo "Forbidden: CLI only.\n";
    exit(1);
}

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../helpers/penalties.php";

try {
    $pdo = getDBConnection();
    $result = applyOverduePenalties($pdo);
    echo "[" . date("Y-m-d H:i:s") . "] Overdue penalties applied. Updated bills: " . $result["updated"] . "\n";
} catch (Exception $e) {
    fwrite(STDERR, "[" . date("Y-m-d H:i:s") . "] Error: " . $e->getMessage() . "\n");
    exit(1);
}

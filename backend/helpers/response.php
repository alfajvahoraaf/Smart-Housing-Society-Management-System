<?php
function sendSuccess($data = null, string $message = "Success", int $code = 200): void {
    http_response_code($code);
    echo json_encode([
        "success" => true,
        "message" => $message,
        "data"    => $data,
    ]);
    exit;
}

function sendError(string $message = "Error", int $code = 400, $errors = null): void {
    http_response_code($code);
    $response = ["success" => false, "message" => $message];
    if ($errors !== null) $response["errors"] = $errors;
    echo json_encode($response);
    exit;
}

function getRequestBody(): array {
    $raw = file_get_contents("php://input");
    if (empty($raw)) return $_POST;
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $_POST;
}

function sanitize(string $value): string {
    return htmlspecialchars(strip_tags(trim($value)), ENT_QUOTES, "UTF-8");
}

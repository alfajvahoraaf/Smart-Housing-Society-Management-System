<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../helpers/response.php";

session_destroy();
sendSuccess(null, "Logged out successfully.");

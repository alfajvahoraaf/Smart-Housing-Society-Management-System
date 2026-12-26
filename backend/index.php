<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");

echo json_encode([
    "status" => "online",
    "project" => "Smart Housing Society Management System - Backend REST API",
    "version" => "1.0.0",
    "message" => "Backend server is running properly!",
    "frontend_url" => "http://localhost:5173",
    "endpoints" => [
        "auth" => "/api/auth/login.php",
        "dashboard" => "/api/dashboard/stats.php",
        "residents" => "/api/residents/list.php",
        "flats" => "/api/flats/list.php",
        "maintenance" => "/api/maintenance/bills.php",
        "complaints" => "/api/complaints/list.php",
        "notices" => "/api/notices/list.php",
        "events" => "/api/events/list.php",
        "visitors" => "/api/visitors/list.php"
    ]
], JSON_PRETTY_PRINT);

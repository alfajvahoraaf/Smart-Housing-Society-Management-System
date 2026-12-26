<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") sendError("Method not allowed", 405);
$authUser = requireAuth(["admin"]);
$pdo = getDBConnection();
$body = getRequestBody();
if (empty($body["title"]) || empty($body["event_date"])) sendError("Title and event date required.");
$ins = $pdo->prepare("INSERT INTO events (title,description,event_date,event_time,location,event_type,created_by) VALUES (?,?,?,?,?,?,?)");
$ins->execute([sanitize($body["title"]),sanitize($body["description"]??""),$body["event_date"],$body["event_time"]??null,sanitize($body["location"]??""),$body["event_type"]??"other",$authUser["id"]]);
sendSuccess(["id"=>$pdo->lastInsertId()], "Event created.", 201);

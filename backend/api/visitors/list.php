<?php
require_once __DIR__ . "/../../middleware/cors.php";
require_once __DIR__ . "/../../middleware/auth.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../helpers/response.php";

$authUser = requireAuth(["admin","security","resident"]);
$pdo = getDBConnection();
$page    = max(1, intval($_GET["page"] ?? 1));
$limit   = max(1, min(100, intval($_GET["limit"] ?? 20)));
$offset  = ($page-1)*$limit;
$search  = trim($_GET["search"] ?? "");
$inside  = intval($_GET["inside"] ?? 0);
$date    = $_GET["date"] ?? "";

$where  = ["1=1"]; $params = [];
if ($search) { $where[]="(v.name LIKE ? OR v.mobile LIKE ?)"; $s="%$search%"; $params=array_merge($params,[$s,$s]); }
if ($inside) { $where[]="vl.id IS NOT NULL AND vl.check_out_time IS NULL"; }
if ($date)   { $where[]="(DATE(vl.check_in_time)=? OR DATE(v.expected_arrival)=?)"; $params[]=$date; $params[]=$date; }

// Resident sees only their flat visitors
if ($authUser["role"] === "resident") {
    $rs = $pdo->prepare("SELECT flat_id FROM residents WHERE user_id=? AND is_active=1 LIMIT 1");
    $rs->execute([$authUser["id"]]);
    $res = $rs->fetch();
    if (!$res) {
        sendSuccess(["visitors" => [], "total" => 0, "page" => $page, "pages" => 0]);
    }
    $where[]="v.flat_id=?"; $params[]=$res["flat_id"];
}

$whereStr = implode(" AND ", $where);
$cs = $pdo->prepare("SELECT COUNT(*) FROM visitors v LEFT JOIN visitor_logs vl ON vl.visitor_id=v.id WHERE $whereStr");
$cs->execute($params); $total=(int)$cs->fetchColumn();

$sql="SELECT COALESCE(vl.id, v.id) AS id, vl.id AS log_id, v.id AS visitor_id, vl.check_in_time, vl.check_out_time, vl.guard_id, vl.notes, v.name, v.mobile, v.purpose, v.vehicle_number, v.expected_arrival, v.expected_by, f.flat_number, f.wing, b.name AS building_name, u.name AS guard_name FROM visitors v LEFT JOIN visitor_logs vl ON vl.visitor_id=v.id LEFT JOIN flats f ON v.flat_id=f.id LEFT JOIN buildings b ON f.building_id=b.id LEFT JOIN users u ON vl.guard_id=u.id WHERE $whereStr ORDER BY COALESCE(vl.check_in_time, v.expected_arrival, v.created_at) DESC LIMIT $limit OFFSET $offset";
$stmt=$pdo->prepare($sql); $stmt->execute($params);
sendSuccess(["visitors"=>$stmt->fetchAll(),"total"=>$total,"page"=>$page,"pages"=>ceil($total/$limit)]);

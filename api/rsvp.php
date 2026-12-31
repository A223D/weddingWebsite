<?php
declare(strict_types=1);
require __DIR__ . '/db.php';

header('Content-Type: application/json');

function respond(int $code, array $body): never {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['ok' => false, 'error' => 'POST only']);

$raw = file_get_contents('php://input', false, null, 0, 20001);
if ($raw === false || strlen($raw) > 20000) respond(413, ['ok' => false, 'error' => 'Too large']);
$in = json_decode($raw, true);
if (!is_array($in)) respond(400, ['ok' => false, 'error' => 'Invalid JSON']);

// Honeypot: real users never fill this hidden field.
if (!empty($in['website'])) respond(200, ['ok' => true]);
unset($in['website']);

// Keep any field the form sends, but only simple values, with sane limits.
$data = [];
foreach ($in as $k => $v) {
    if (count($data) >= 50) break;
    if (is_array($v)) $v = implode(', ', array_filter($v, 'is_scalar'));
    if (!is_scalar($v)) continue;
    $data[mb_substr((string)$k, 0, 64)] = mb_substr(trim((string)$v), 0, 2000);
}
if (!$data) respond(400, ['ok' => false, 'error' => 'Empty submission']);

// Older clients may still send a positive party size for a decline.
if (($data['attending'] ?? '') === 'No') $data['guests'] = '0';

$ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . config()['secret']);
$pdo = db();

// Simple rate limit: 5 submissions per IP per 10 minutes.
$st = $pdo->prepare("SELECT COUNT(*) FROM rsvps WHERE ip_hash = ? AND created_at > datetime('now','-10 minutes')");
$st->execute([$ip]);
if ((int)$st->fetchColumn() >= 5) respond(429, ['ok' => false, 'error' => 'Too many submissions, try later']);

$pdo->prepare('INSERT INTO rsvps (ip_hash, data) VALUES (?, ?)')
    ->execute([$ip, json_encode($data, JSON_UNESCAPED_UNICODE)]);

respond(200, ['ok' => true]);

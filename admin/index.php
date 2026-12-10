<?php
declare(strict_types=1);
require dirname(__DIR__) . '/api/db.php';

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Strict',
    'secure' => !empty($_SERVER['HTTPS']),
]);
session_start();
header('X-Robots-Tag: noindex');

function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
function csrf(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(16)); }
function csrf_ok(): bool { return hash_equals($_SESSION['csrf'] ?? '', (string)($_POST['csrf'] ?? '')); }

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_ok()) {
        http_response_code(400);
        exit('Bad request');
    }
    $action = $_POST['action'] ?? '';
    if ($action === 'login') {
        $hash = config()['admin_password_hash'] ?? '';
        if ($hash !== '' && password_verify((string)($_POST['password'] ?? ''), $hash)) {
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
        } else {
            sleep(1);
            $error = 'Wrong password.';
        }
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_destroy();
        header('Location: ./');
        exit;
    } elseif ($action === 'delete' && !empty($_SESSION['admin'])) {
        db()->prepare('DELETE FROM rsvps WHERE id = ?')->execute([(int)($_POST['id'] ?? 0)]);
        header('Location: ./');
        exit;
    }
}

if (empty($_SESSION['admin'])) { ?>
<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RSVP admin</title>
<style>body{font-family:sans-serif;max-width:320px;margin:20vh auto;padding:0 1rem}input,button{width:100%;padding:.6rem;margin:.3rem 0;box-sizing:border-box}.err{color:#b00}</style></head>
<body><h1>RSVP admin</h1>
<?php if ($error): ?><p class="err"><?= h($error) ?></p><?php endif; ?>
<form method="post"><input type="hidden" name="csrf" value="<?= h(csrf()) ?>"><input type="hidden" name="action" value="login">
<input type="password" name="password" placeholder="Password" autofocus required><button>Log in</button></form></body></html>
<?php exit; }

// ---- Logged in ----
$rows = [];
$cols = [];
foreach (db()->query('SELECT id, created_at, data FROM rsvps ORDER BY id DESC') as $r) {
    $d = json_decode($r['data'], true) ?: [];
    foreach (array_keys($d) as $k) $cols[$k] = true;   // columns = union of all keys ever submitted
    $rows[] = ['id' => $r['id'], 'created_at' => $r['created_at'], 'd' => $d];
}
$cols = array_keys($cols);

if (($_GET['export'] ?? '') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="rsvps.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    // Prefix risky leading chars so spreadsheets don't execute guest input as formulas.
    $safe = fn($v) => preg_match('/^[=+\-@\t\r]/', (string)$v) ? "'" . $v : (string)$v;
    fputcsv($out, array_merge(['id', 'submitted_at'], $cols));
    foreach ($rows as $r) {
        fputcsv($out, array_merge([$r['id'], $r['created_at']], array_map(fn($c) => $safe($r['d'][$c] ?? ''), $cols)));
    }
    exit;
}

// Quick breakdown for any field with few distinct values (e.g. attending yes/no).
$summary = [];
foreach ($cols as $c) {
    $counts = [];
    foreach ($rows as $r) {
        if (isset($r['d'][$c]) && $r['d'][$c] !== '') $counts[$r['d'][$c]] = ($counts[$r['d'][$c]] ?? 0) + 1;
    }
    if ($counts && count($counts) <= 6) $summary[$c] = $counts;
}
?>
<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RSVP report</title>
<style>
body{font-family:sans-serif;margin:1.5rem}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #ccc;padding:.4rem .6rem;text-align:left;vertical-align:top;font-size:.9rem}
th{background:#f3f3f3}.bar{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}.bar form{margin:0}
.sum span{display:inline-block;background:#f3f3f3;border-radius:4px;padding:.2rem .5rem;margin:.1rem}
</style></head><body>
<div class="bar"><h1>RSVP report (<?= count($rows) ?>)</h1>
<a href="?export=csv">Download CSV</a>
<form method="post"><input type="hidden" name="csrf" value="<?= h(csrf()) ?>"><input type="hidden" name="action" value="logout"><button>Log out</button></form></div>
<?php foreach ($summary as $field => $counts): ?>
<p class="sum"><strong><?= h($field) ?>:</strong>
<?php foreach ($counts as $val => $n): ?><span><?= h((string)$val) ?> × <?= $n ?></span><?php endforeach; ?></p>
<?php endforeach; ?>
<table><tr><th>#</th><th>Submitted (UTC)</th><?php foreach ($cols as $c): ?><th><?= h($c) ?></th><?php endforeach; ?><th></th></tr>
<?php foreach ($rows as $r): ?>
<tr><td><?= (int)$r['id'] ?></td><td><?= h($r['created_at']) ?></td>
<?php foreach ($cols as $c): ?><td><?= h($r['d'][$c] ?? '') ?></td><?php endforeach; ?>
<td><form method="post" onsubmit="return confirm('Delete this response?')"><input type="hidden" name="csrf" value="<?= h(csrf()) ?>"><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><button>Delete</button></form></td></tr>
<?php endforeach; ?>
</table></body></html>

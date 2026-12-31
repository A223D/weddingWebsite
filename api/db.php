<?php
declare(strict_types=1);

function config(): array {
    static $cfg = null;
    if ($cfg === null) {
        $file = __DIR__ . '/config.php';
        if (!is_file($file)) {
            http_response_code(500);
            exit('Missing api/config.php (copy api/config.sample.php).');
        }
        $cfg = require $file;
    }
    return $cfg;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $configured = config()['database_dir'] ?? null;
        if ($configured === null && in_array(PHP_SAPI, ['cli-server', 'cli'], true)) {
            // Keep existing dev.bat installations working.
            $dir = dirname(__DIR__) . '/data';
            if (!is_dir($dir)) mkdir($dir, 0750, true);
        } else {
            $dir = $configured ? realpath($configured) : false;
            $root = realpath($_SERVER['DOCUMENT_ROOT'] ?: dirname(__DIR__));
            if (!$dir || !$root || !is_dir($dir) || !is_writable($dir)
                || str_starts_with($dir . DIRECTORY_SEPARATOR, $root . DIRECTORY_SEPARATOR)) {
                http_response_code(500);
                exit('Private RSVP storage unavailable.');
            }
        }
        $pdo = new PDO('sqlite:' . $dir . '/rsvp.sqlite');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        // Open schema: every submission is one JSON blob, so form fields can change freely.
        $pdo->exec('CREATE TABLE IF NOT EXISTS rsvps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            ip_hash TEXT,
            data TEXT NOT NULL
        )');
    }
    return $pdo;
}

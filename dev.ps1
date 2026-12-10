# Local dev server for Windows: serves the site AND the real PHP RSVP backend.
# Usage: double-click dev.bat (or run .\dev.bat), then open http://localhost:8000
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Get-Command php -ErrorAction SilentlyContinue)) {
    Write-Host "PHP was not found on your PATH."
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        $a = Read-Host "Install PHP now with winget? (y/n)"
        if ($a -eq 'y') {
            winget install --id PHP.PHP.8.3 -e
            Write-Host "Done. Close this window and run dev.bat again so PATH refreshes."
            exit 0
        }
    }
    Write-Host "Install PHP from https://windows.php.net/download, add it to PATH, and re-run."
    exit 1
}

# Load the extensions used by the RSVP backend without needing a php.ini.
$phpArgs = @('-d', 'extension=sqlite3', '-d', 'extension=pdo_sqlite', '-d', 'extension=mbstring')
$phpDirectory = Split-Path (Get-Command php).Source
$bundledExtensions = Join-Path $phpDirectory 'ext'
if (Test-Path (Join-Path $bundledExtensions 'php_pdo_sqlite.dll')) {
    $phpArgs = @('-d', "extension_dir=$bundledExtensions") + $phpArgs
}
& php @phpArgs -r "exit(extension_loaded('pdo_sqlite') && extension_loaded('mbstring') ? 0 : 1);"
if ($LASTEXITCODE -ne 0) {
    Write-Host "The RSVP backend needs the PHP extensions pdo_sqlite and mbstring."
    exit 1
}

# First run: create a local-only config (admin password is "dev").
if (-not (Test-Path 'api/config.php')) {
    $hash = & php -r "echo password_hash('dev', PASSWORD_DEFAULT);"
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not generate the local admin password hash.'
    }
    $cfg = "<?php`nreturn ['admin_password_hash' => '$hash', 'secret' => 'local-dev-secret'];`n"
    Set-Content -Path 'api/config.php' -Value $cfg -Encoding ASCII
    Write-Host "Created api/config.php (admin password: dev)."
}

Write-Host ""
Write-Host "Site:  http://localhost:8000"
Write-Host "Admin: http://localhost:8000/admin/   (password: dev)"
Write-Host "Ctrl+C to stop."
& php @phpArgs -S localhost:8000

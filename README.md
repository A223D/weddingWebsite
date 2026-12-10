# Wedding Website

Static invitation page (based on [simple-wedding-invitation](https://github.com/retros-id/simple-wedding-invitation), MIT) plus a small PHP + SQLite RSVP backend.

## Layout
- `index.html`, `css/`, `js/`, `image/`: the public site. The RSVP form posts JSON to `api/rsvp.php`.
- `api/rsvp.php`: stores each submission as a JSON blob, so form fields can change freely.
- `admin/`: password-protected report with a table, summaries, CSV download and delete.
- `data/`: SQLite database (created on first submission, git-ignored, web access denied).

## Local development (Windows)
Double-click `dev.bat` (or run it in a terminal), then open http://localhost:8000.
It offers to install PHP via winget if missing, creates a local `api/config.php` (admin password `dev`),
and serves the site plus the real RSVP backend. Edit `index.html`, `css/`, `js/` and refresh.
Test responses at http://localhost:8000/admin/. Local submissions live in `data/` and are git-ignored.

## Setup on the PHP host (e.g. Nixihost)
1. Upload everything to the web root.
2. Copy `api/config.sample.php` to `api/config.php`. Set `secret` and `admin_password_hash`
   (`php -r 'echo password_hash("your-password", PASSWORD_DEFAULT);'`).
3. Make sure `data/` is writable by PHP.
4. Visit `/admin/` to view responses.

GitHub Pages and Vercel cannot run PHP, so the site and the RSVP backend must live on the PHP host.

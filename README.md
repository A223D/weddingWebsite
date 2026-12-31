# Wedding Website

Static invitation page (based on [simple-wedding-invitation](https://github.com/retros-id/simple-wedding-invitation), MIT) plus a small PHP + SQLite RSVP backend.

## Layout
- `index.html`, `css/`, `js/`, `image/`: the public site. The RSVP form posts JSON to `api/rsvp.php`.
- `api/rsvp.php`: stores each submission as a JSON blob, so form fields can change freely.
- `admin/`: password-protected report with a table, summaries, CSV download and delete.
- `data/`: local development database only. Production uses a private directory outside the web root.

## Local development (Windows)
Double-click `dev.bat` (or run it in a terminal), then open http://localhost:8000.
It offers to install PHP via winget if missing, creates a local `api/config.php` (admin password `dev`),
and serves the site plus the real RSVP backend. Edit `index.html`, `css/`, `js/` and refresh.
Test responses at http://localhost:8000/admin/. Local submissions live in `data/` and are git-ignored.

## NixiHost deployment

1. Save the generated password from `deployment-private/admin-password.txt` in a password manager. Never upload the password file. Remove the local plaintext copy once saved.
2. In cPanel File Manager, create `wedding-private` directly in the account home, outside **all** document roots including `public_html`. Use permissions 0700. Upload only `deployment-private/config.php` there (0600). It holds the password hash and secret and sets `database_dir` to its own directory.
3. Extract `wedding.zip` into the wedding subdomain document root and remove the uploaded archive. Delete any temporary `check.php`. Leave cPanel's own files intact.
4. Copy `api/config.sample.php` to `api/config.php` in the document root. Edit the path in the copy to match the absolute path of the private config from step 2. This loader contains no credentials.
5. Over HTTPS, send test RSVPs for both answers, verify counts in `/admin/`, export CSV, then delete the test rows. Confirm `rsvp.sqlite` was created in `wedding-private` only.

Keep the private directory and the public loader across uploads. If migrating an existing installation, back up and move the existing SQLite database while writes are stopped before accepting new submissions. Confirm backups include the private directory.

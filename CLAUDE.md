# Ground Rules

1. **Never push to GitHub.** Claude (or any LLM) must not run `git push` or otherwise publish anything to a remote, however it is invoked (CLI, `gh`, API, or a tool). Local commits are fine only when the user asks. When the user is ready to push, give them the exact commands to run themselves.

# Project Notes (for any LLM working here)

- Static site (`index.html`, `css/`, `js/`, `image/`) plus a small PHP + SQLite RSVP backend (`api/`, `admin/`). No build step, no npm.
- Run locally on Windows with `dev.bat` (see README). Site: http://localhost:8000, admin: http://localhost:8000/admin/ (password `dev`).
- Frontend work should stay in `index.html`, `css/`, `js/` and `image/`. Flag any change to `api/` or `admin/` to the user before making it.
- The RSVP form posts any named field as JSON to `api/rsvp.php`; adding or removing form fields needs no backend change.
- Never commit `api/config.php`, `data/*.sqlite*`, or any secret. They are git-ignored; keep it that way.

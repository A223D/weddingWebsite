const assert = require("node:assert/strict");
const { execFileSync, spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

async function startApi(t) {
  const php = execFileSync("php", ["-r", "echo PHP_BINARY;"], { encoding: "utf8" }).trim();
  const extensionDir = path.join(path.dirname(php), "ext");
  const bundled = await fs.access(path.join(extensionDir, "php_pdo_sqlite.dll")).then(() => true, () => false);
  const args = bundled ? ["-d", `extension_dir=${extensionDir}`] : [];
  const loadedModules = execFileSync(php, [...args, "-m"], { encoding: "utf8" }).split(/\r?\n/);
  for (const extension of ["pdo_sqlite", "mbstring"]) {
    if (!loadedModules.includes(extension)) args.push("-d", `extension=${extension}`);
  }

  const tempRoot = await fs.realpath(os.tmpdir());
  const directory = await fs.mkdtemp(path.join(tempRoot, "wedding-rsvp-test-"));
  let server;
  t.after(async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      const closed = once(server, "close");
      server.kill();
      await closed;
    }
    assert.equal(path.dirname(directory), tempRoot);
    await fs.rm(directory, { recursive: true, force: true });
  });

  const web = path.join(directory, "public");
  await fs.mkdir(web);
  await fs.mkdir(path.join(directory, "private"));
  const api = path.join(web, "api");
  await fs.mkdir(api);
  for (const file of ["rsvp.php", "db.php"]) {
    await fs.copyFile(path.join(__dirname, "../api", file), path.join(api, file));
  }
  await fs.writeFile(path.join(api, "config.php"), "<?php return ['secret' => 'test-fixture', 'database_dir' => dirname(__DIR__, 2) . '/private'];");

  server = spawn(php, [...args, "-S", "127.0.0.1:0"], { cwd: web, windowsHide: true });
  const port = await new Promise((resolve, reject) => {
    let logs = "";
    const timeout = setTimeout(() => reject(new Error(`PHP server did not start. ${logs}`)), 5000);
    server.once("error", error => { clearTimeout(timeout); reject(error); });
    server.once("close", code => { clearTimeout(timeout); reject(new Error(`PHP exited with ${code}. ${logs}`)); });
    server.stderr.setEncoding("utf8");
    server.stderr.on("data", chunk => {
      logs += chunk;
      const started = logs.match(/http:\/\/127\.0\.0\.1:(\d+)\) started/);
      if (started) {
        clearTimeout(timeout);
        resolve(Number(started[1]));
      }
    });
  });

  return {
    directory,
    request: (method, body) => fetch(`http://127.0.0.1:${port}/api/rsvp.php`, {
      method,
      body,
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5000)
    }),
    submissions() {
      const output = execFileSync(php, [...args, "-r",
        'require "api/db.php"; echo json_encode(db()->query("SELECT data FROM rsvps ORDER BY id")->fetchAll(PDO::FETCH_COLUMN));'
      ], { cwd: web, encoding: "utf8" });
      return JSON.parse(output).map(row => JSON.parse(row));
    }
  };
}

test("PHP RSVP endpoint with isolated SQLite storage", async t => {
  const api = await startApi(t);

  async function expectResponse(method, body, status, json) {
    const response = await api.request(method, body);
    assert.equal(response.status, status);
    assert.match(response.headers.get("content-type"), /^application\/json\b/);
    assert.deepEqual(await response.json(), json);
  }

  await t.test("rejects requests using GET", async () => {
    await expectResponse("GET", undefined, 405, { ok: false, error: "POST only" });
  });
  await t.test("rejects malformed, empty, and oversized submissions", async () => {
    await expectResponse("POST", "{", 400, { ok: false, error: "Invalid JSON" });
    await expectResponse("POST", "{}", 400, { ok: false, error: "Empty submission" });
    await expectResponse("POST", JSON.stringify({ message: "x".repeat(20001) }), 413, { ok: false, error: "Too large" });
  });
  await t.test("stores a valid RSVP without the honeypot field", async () => {
    await expectResponse("POST", JSON.stringify({
      name: " Test Guest ", attending: "Yes", guests: "2", message: "Congratulations!", website: ""
    }), 200, { ok: true });
    assert.deepEqual(api.submissions(), [
      { name: "Test Guest", attending: "Yes", guests: "2", message: "Congratulations!" }
    ]);
  });
  await t.test("accepts a filled honeypot without storing a response", async () => {
    await expectResponse("POST", JSON.stringify({ name: "Bot", website: "filled" }), 200, { ok: true });
    assert.equal(api.submissions().length, 1);
  });
  await t.test("normalizes declines and stores the database outside the site", async () => {
    await expectResponse("POST", JSON.stringify({ attending: "No", guests: "3" }), 200, { ok: true });
    assert.equal(api.submissions()[1].guests, "0");
    await fs.access(path.join(api.directory, "private", "rsvp.sqlite"));
    await assert.rejects(fs.access(path.join(api.directory, "public", "data", "rsvp.sqlite")), { code: "ENOENT" });
  });
  await t.test("rejects the sixth stored submission from one client", async () => {
    for (let number = 3; number <= 5; number++) {
      await expectResponse("POST", JSON.stringify({ name: `Test Guest ${number}`, attending: "No" }), 200, { ok: true });
    }
    await expectResponse("POST", JSON.stringify({ name: "Test Guest 6" }), 429, {
      ok: false, error: "Too many submissions, try later"
    });
    assert.equal(api.submissions().length, 5);
  });
});

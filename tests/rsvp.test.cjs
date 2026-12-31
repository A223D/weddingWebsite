const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { setImmediate: nextTurn } = require("node:timers/promises");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "../js/rsvp.js"), "utf8");

function loadForm(fetch, fields = { name: "Test Guest", attending: "Yes", guests: "2", website: "" }) {
  const button = { disabled: false };
  const status = { textContent: "" };
  const field = {};
  const guests = { closest: () => field };
  const attending = {
    value: fields.attending,
    addEventListener(event, fn) { assert.equal(event, "change"); this.change = fn; }
  };
  let resetCount = 0;
  let submit;
  const form = {
    addEventListener(event, handler) {
      assert.equal(event, "submit");
      submit = handler;
    },
    querySelector(selector) {
      assert.equal(selector, "button[type=submit]");
      return button;
    },
    reset() { resetCount++; attending.value = ""; }
  };
  vm.runInNewContext(script, {
    document: {
      addEventListener(event, handler) {
        assert.equal(event, "DOMContentLoaded");
        handler();
      },
      getElementById(id) { return { "rsvp-form": form, "rsvp-status": status, "rsvp-attending": attending, "rsvp-guests": guests }[id]; }
    },
    FormData: function (submittedForm) {
      assert.equal(submittedForm, form);
      return new Map(Object.entries(fields));
    },
    fetch
  });
  return {
    button, field, guests, attending,
    status,
    get resetCount() { return resetCount; },
    submit() {
      let prevented = false;
      submit({ preventDefault: () => { prevented = true; } });
      assert.equal(prevented, true);
    }
  };
}

test("posts all named fields and restores the form after success", async () => {
  const fields = { name: "Test Guest", attending: "Yes", guests: "1", message: "Congratulations!", website: "" };
  let resolveResponse;
  const pending = new Promise(resolve => { resolveResponse = resolve; });
  const form = loadForm((url, request) => {
    assert.equal(url, "api/rsvp.php");
    assert.equal(request.method, "POST");
    assert.equal(request.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(request.body), fields);
    return pending;
  }, fields);

  form.submit();
  assert.equal(form.button.disabled, true);
  assert.equal(form.status.textContent, "Sending...");
  resolveResponse({ json: async () => ({ ok: true }) });
  await nextTurn();
  assert.equal(form.status.textContent, "Thank you! Your RSVP has been received.");
  assert.equal(form.resetCount, 1);
  assert.equal(form.button.disabled, false);
});

for (const [name, fetch, message] of [
  ["an API error", async () => ({ json: async () => ({ ok: false, error: "Too many submissions, try later" }) }), "Too many submissions, try later"],
  ["an API error with no message", async () => ({ json: async () => ({ ok: false }) }), "Something went wrong."],
  ["a network failure", async () => { throw new Error("Offline"); }, "Network error, please try again."],
  ["a response that is not JSON", async () => ({ json: async () => { throw new SyntaxError("Invalid JSON"); } }), "Network error, please try again."]
]) {
  test(`shows ${name} and keeps the guest's answers available for retry`, async () => {
    const form = loadForm(fetch);
    form.submit();
    await nextTurn();
    assert.equal(form.status.textContent, message);
    assert.equal(form.resetCount, 0);
    assert.equal(form.button.disabled, false);
  });
}

test("a decline hides the count, submits zero and resets the controls", async () => {
  let sent;
  const form = loadForm(async (_, request) => {
    sent = JSON.parse(request.body);
    return { json: async () => ({ ok: true }) };
  }, { attending: "No", guests: "4" });
  assert.equal(form.field.hidden, true);
  form.attending.value = "Yes";
  form.attending.change();
  assert.equal(form.guests.disabled, false);
  form.attending.value = "No";
  form.attending.change();
  assert.equal(form.guests.disabled, true);
  form.submit();
  await nextTurn();
  assert.equal(sent.guests, "0");
  assert.equal(form.field.hidden, false);
  assert.equal(form.guests.disabled, false);
});

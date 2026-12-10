// Submits the RSVP form as JSON to api/rsvp.php. Any named field in the form is sent.
document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("rsvp-form");
  if (!form) return;
  var status = document.getElementById("rsvp-status");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    status.textContent = "Sending...";
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    fetch("api/rsvp.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res.ok) { status.textContent = "Thank you! Your RSVP has been received."; form.reset(); }
        else { status.textContent = res.error || "Something went wrong."; }
      })
      .catch(function () { status.textContent = "Network error, please try again."; })
      .finally(function () { btn.disabled = false; });
  });
});

const countdown = document.getElementById("reception-countdown");
const receptionStart = document.getElementById("reception-start");
const startTime = Date.parse(receptionStart.dateTime);
const units = [
  { element: countdown.querySelector(".days"), seconds: 86400 },
  { element: countdown.querySelector(".hours"), seconds: 3600 },
  { element: countdown.querySelector(".minutes"), seconds: 60 },
  { element: countdown.querySelector(".seconds"), seconds: 1 }
];

function renderCountdown() {
  let remaining = Math.ceil((startTime - Date.now()) / 1000);
  countdown.hidden = remaining <= 0;
  if (countdown.hidden) return;

  for (const unit of units) {
    unit.element.textContent = String(Math.floor(remaining / unit.seconds)).padStart(2, "0");
    remaining %= unit.seconds;
  }
}

renderCountdown();
if (!countdown.hidden) {
  const timer = window.setInterval(() => {
    renderCountdown();
    if (countdown.hidden) window.clearInterval(timer);
  }, 1000);
}

const heroVideo = document.querySelector(".hero-background-video");
const heroVideoToggle = document.querySelector(".hero-video-toggle");
const heroMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function updateHeroVideoButton() {
  heroVideoToggle.textContent = heroVideo.paused ? "Play background video" : "Pause background video";
}

function playHeroVideo() {
  heroVideo.play().catch(updateHeroVideoButton);
}

function applyHeroMotionPreference() {
  heroVideo.hidden = heroMotion.matches;
  heroVideoToggle.hidden = heroMotion.matches;

  if (heroMotion.matches) {
    heroVideo.pause();
    return;
  }

  if (!heroVideo.hasAttribute("src")) {
    heroVideo.defaultPlaybackRate = 0.6;
    heroVideo.src = heroVideo.dataset.src;
    heroVideo.playbackRate = heroVideo.defaultPlaybackRate;
  }
  playHeroVideo();
}

heroVideo.addEventListener("play", updateHeroVideoButton);
heroVideo.addEventListener("pause", updateHeroVideoButton);
heroVideoToggle.addEventListener("click", () => {
  if (heroVideo.paused) playHeroVideo();
  else heroVideo.pause();
});
heroMotion.addEventListener("change", applyHeroMotionPreference);
applyHeroMotionPreference();

if ("IntersectionObserver" in window && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const aboutObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("about-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });

  document.querySelectorAll("[data-about-reveal]").forEach(element => aboutObserver.observe(element));

  const dressCodeObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("dress-code-figure-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.25 });

  document.querySelectorAll("[data-dress-code-figure]").forEach(figure => dressCodeObserver.observe(figure));
}

document.querySelectorAll(".family-photo-toggle").forEach(button => {
  const familyNames = button.getAttribute("aria-describedby");
  const weddingPhoto = button.querySelector(".family-photo-back");

  button.addEventListener("click", () => {
    const showWeddingPhoto = button.getAttribute("aria-pressed") === "false";
    button.setAttribute("aria-pressed", String(showWeddingPhoto));
    button.setAttribute("aria-describedby", showWeddingPhoto ? `${familyNames} ${weddingPhoto.id}` : familyNames);
  });

  button.disabled = false;
});

document.querySelectorAll("[data-dress-code-dialog]").forEach(button => {
  const dialog = document.getElementById(button.dataset.dressCodeDialog);

  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

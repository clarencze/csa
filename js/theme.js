/* =====================================================
   THEME (LIGHT / DARK)
   Theme toggle + Byte's torch transition into dark mode.
   ===================================================== */

const themeToggleBtn = document.getElementById("theme-toggle");
const htmlEl = document.documentElement;
const themeText = document.getElementById("mode-text");
const transitionOverlay = document.getElementById("transition-overlay");
const themeTorchFlame = mascot.querySelector(".theme-torch-flame");
let isThemeTransitioning = false;
let mascotThemeStart = null;

const wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration));

function applyTheme(isDark) {
  htmlEl.classList.toggle('dark', isDark);
  localStorage.theme = isDark ? 'dark' : 'light';
  themeText.textContent = isDark ? "LIGHT MODE" : "DARK MODE";
  themeToggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
}

function sendMascotToThemeStage() {
  const wasHidden = mascot.hidden;
  mascot.hidden = false;
  const startRect = mascot.getBoundingClientRect();

  mascotThemeStart = {
    hidden: wasHidden,
    left: startRect.left,
    top: startRect.top,
    facingLeft: mascot.classList.contains("is-facing-left"),
  };

  clearTimeout(mascotMoveTimer);
  clearTimeout(mascotWalkTimer);
  clearTimeout(mascotTalkTimer);
  cancelAnimationFrame(mascotCollisionFrame);
  heroName?.classList.remove("is-mascot-triggered");

  mascot.style.bottom = "auto";
  mascot.style.left = `${startRect.left}px`;
  mascot.style.top = `${startRect.top}px`;
  mascot.classList.remove("is-facing-left", "is-near-left", "is-near-right", "is-near-top");
  mascot.classList.add("is-theme-guide");

  // Force the starting coordinates to render before Byte walks to center stage.
  void mascot.offsetWidth;
  const stageLeft = Math.max(24, window.innerWidth / 2 - mascot.offsetWidth / 2 - 12);
  const stageTop = Math.max(32, window.innerHeight / 2 - mascot.offsetHeight / 2);
  mascot.classList.add("is-walking");
  mascot.style.left = `${stageLeft}px`;
  mascot.style.top = `${stageTop}px`;
  showMascotMessage("Lights out! Stay close—I've got this.", 1900, true);
}

async function returnMascotFromThemeStage() {
  if (!mascotThemeStart) return;

  mascot.classList.remove("has-theme-torch", "is-talking", "is-excited");
  mascot.classList.add("is-walking");
  mascot.classList.toggle("is-facing-left", mascotThemeStart.left < mascot.getBoundingClientRect().left);
  mascot.style.left = `${mascotThemeStart.left}px`;
  mascot.style.top = `${mascotThemeStart.top}px`;
  await wait(620);

  mascot.classList.remove("is-theme-guide", "is-walking");
  mascot.classList.toggle("is-facing-left", mascotThemeStart.facingLeft);
  mascot.hidden = mascotThemeStart.hidden;
  mascotThemeStart = null;
  updateMascotNameCollision();
}

// Check states
if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
  applyTheme(true);
} else {
  applyTheme(false);
}

themeToggleBtn.addEventListener("click", async () => {
  if (isThemeTransitioning) return;

  const enteringDarkMode = !htmlEl.classList.contains('dark');

  if (reducedMotion.matches) {
    applyTheme(enteringDarkMode);
    return;
  }

  isThemeTransitioning = true;
  mascotThemeSequenceActive = true;
  themeToggleBtn.disabled = true;
  clearTimeout(mascotMoveTimer);

  if (enteringDarkMode) {
    // The real wandering Byte walks into the blackout and lights the page.
    transitionOverlay.classList.add("is-active");
    await wait(260);
    applyTheme(true);
    sendMascotToThemeStage();
    await wait(600);
    mascot.classList.remove("is-walking");
    mascot.classList.add("has-theme-torch");
    showMascotMessage("Night mode online. Let there be light!", 1900, true);
    await wait(300);

    const flameRect = themeTorchFlame.getBoundingClientRect();
    transitionOverlay.style.setProperty("--torch-x", `${flameRect.left + flameRect.width / 2}px`);
    transitionOverlay.style.setProperty("--torch-y", `${flameRect.top + flameRect.height / 2}px`);
    transitionOverlay.classList.add("is-revealing");
    await wait(1450);
    transitionOverlay.classList.remove("is-active");
    await wait(230);
    await returnMascotFromThemeStage();
  } else {
    // Leaving dark mode stays intentionally quick and unobtrusive.
    transitionOverlay.classList.add("is-active");
    await wait(220);
    applyTheme(false);
    await wait(180);
    transitionOverlay.classList.remove("is-active");
    await wait(230);
  }

  // Reset the hidden stage only after it has faded out, preventing a black flash.
  transitionOverlay.classList.remove("is-revealing");
  transitionOverlay.style.removeProperty("--torch-x");
  transitionOverlay.style.removeProperty("--torch-y");
  themeToggleBtn.disabled = false;
  isThemeTransitioning = false;
  mascotThemeSequenceActive = false;
  if (!mascot.hidden) mascotMoveTimer = setTimeout(moveMascot, 2600);
});

/* =====================================================
   BYTE (MASCOT) MOVEMENT
   Wandering, dragging, hide/show, talking. Dialogue lives in js/data/byte-messages.js.
   ===================================================== */

const mascot = document.getElementById("mascot");
const mascotRobot = mascot.querySelector(".mascot-robot");
const mascotMessage = document.getElementById("mascot-message");
const mascotVisibilityButton = document.getElementById("mascot-visibility");
const heroName = document.querySelector(".hero-name-roll");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let mascotMoveTimer;
let mascotTalkTimer;
let mascotWalkTimer;
let mascotDragStartX = 0;
let mascotDragStartY = 0;
let mascotDragStartLeft = 0;
let mascotDragStartTop = 0;
let mascotWasDragged = false;
let mascotSpokeDuringDrag = false;
let mascotPointerY = 0;
let mascotScrollFrame;
let mascotCollisionFrame;
let currentMascotSection = "hero";
let mascotSectionTimer;
let mascotThemeSequenceActive = false;

function updateMascotNameCollision() {
  if (mascot.hidden || !heroName || !mascotRobot) {
    heroName?.classList.remove("is-mascot-triggered");
    return;
  }

  const botRect = mascotRobot.getBoundingClientRect();
  const nameRect = heroName.getBoundingClientRect();
  const overlapsName = botRect.left < nameRect.right
    && botRect.right > nameRect.left
    && botRect.top < nameRect.bottom
    && botRect.bottom > nameRect.top;

  heroName.classList.toggle("is-mascot-triggered", overlapsName);
}

function watchMascotNameCollision(duration = 2800) {
  cancelAnimationFrame(mascotCollisionFrame);
  const stopAt = performance.now() + duration;

  function checkCollision(now) {
    updateMascotNameCollision();
    if (now < stopAt) mascotCollisionFrame = requestAnimationFrame(checkCollision);
  }

  mascotCollisionFrame = requestAnimationFrame(checkCollision);
}

function showMascotMessage(message, duration = 2600, excited = false) {
  mascotMessage.textContent = message;
  mascot.classList.add("is-talking");
  mascot.classList.toggle("is-excited", excited);
  clearTimeout(mascotTalkTimer);
  mascotTalkTimer = setTimeout(() => mascot.classList.remove("is-talking"), duration);
  if (excited) setTimeout(() => mascot.classList.remove("is-excited"), 450);
}

function makeMascotTalk() {
  const contextualMessage = mascotSectionMessages[currentMascotSection];
  const message = Math.random() < 0.65 && contextualMessage
    ? contextualMessage
    : mascotMessages[Math.floor(Math.random() * mascotMessages.length)];
  showMascotMessage(message, 2600, true);
}

function makeMascotReactToDrag() {
  const message = mascotDragMessages[Math.floor(Math.random() * mascotDragMessages.length)];
  showMascotMessage(message, 2200);
}

function setMascotHidden(hidden, persist = true, announce = true) {
  mascot.hidden = hidden;
  mascotVisibilityButton.textContent = hidden ? "Show Byte" : "Hide Byte";
  mascotVisibilityButton.setAttribute("aria-pressed", hidden ? "true" : "false");
  if (persist) localStorage.setItem("byteHidden", hidden ? "true" : "false");
  if (hidden) {
    clearTimeout(mascotMoveTimer);
    clearTimeout(mascotTalkTimer);
    clearTimeout(mascotWalkTimer);
    mascot.classList.remove("is-walking");
    cancelAnimationFrame(mascotScrollFrame);
    cancelAnimationFrame(mascotCollisionFrame);
    updateMascotNameCollision();
  } else if (announce) {
    clearTimeout(mascotMoveTimer);
    mascotMoveTimer = setTimeout(moveMascot, 500);
    showMascotMessage("Byte is back online.", 1800, true);
  }
}

setMascotHidden(localStorage.getItem("byteHidden") === "true", false, false);
mascotVisibilityButton.addEventListener("click", () => setMascotHidden(!mascot.hidden));

const mascotSectionObserver = new IntersectionObserver((entries) => {
  const visibleSection = entries.find((entry) => entry.isIntersecting);
  if (!visibleSection || visibleSection.target.id === currentMascotSection) return;
  currentMascotSection = visibleSection.target.id;
  if (mascot.hidden || mascotThemeSequenceActive || !mascotSectionMessages[currentMascotSection]) return;
  clearTimeout(mascotSectionTimer);
  mascotSectionTimer = setTimeout(() => {
    showMascotMessage(mascotSectionMessages[currentMascotSection], 2800);
  }, 450);
}, { rootMargin: "-42% 0px -42% 0px", threshold: 0 });

document.querySelectorAll("main > section").forEach((section) => mascotSectionObserver.observe(section));

function moveMascot() {
  if (mascot.hidden || mascotThemeSequenceActive || reducedMotion.matches || document.hidden) return;
  const edgePadding = 20;
  const maximumLeft = Math.max(edgePadding, window.innerWidth - mascot.offsetWidth - edgePadding);
  const maximumTop = Math.max(edgePadding, window.innerHeight - mascot.offsetHeight - edgePadding);
  const currentPosition = mascot.getBoundingClientRect();
  const nextLeft = edgePadding + Math.random() * (maximumLeft - edgePadding);
  const nextTop = edgePadding + Math.random() * (maximumTop - edgePadding);
  mascot.classList.toggle("is-facing-left", nextLeft < currentPosition.left);
  updateMascotEdgeState(nextLeft, nextTop);
  mascot.style.bottom = "auto";
  mascot.classList.add("is-walking");
  mascot.style.left = `${nextLeft}px`;
  mascot.style.top = `${nextTop}px`;
  watchMascotNameCollision();
  clearTimeout(mascotWalkTimer);
  mascotWalkTimer = setTimeout(() => mascot.classList.remove("is-walking"), 2650);
  clearTimeout(mascotMoveTimer);
  mascotMoveTimer = setTimeout(moveMascot, 4500 + Math.random() * 4500);
}

function updateMascotEdgeState(left, top) {
  mascot.classList.toggle("is-near-left", left < 140);
  mascot.classList.toggle("is-near-right", left > window.innerWidth - 270);
  mascot.classList.toggle("is-near-top", top < 125);
}

function autoScrollWhileDragging() {
  const scrollZone = Math.min(110, window.innerHeight * 0.2);
  let scrollSpeed = 0;

  if (mascotPointerY < scrollZone) {
    scrollSpeed = -18 * (1 - mascotPointerY / scrollZone);
  } else if (mascotPointerY > window.innerHeight - scrollZone) {
    scrollSpeed = 18 * ((mascotPointerY - (window.innerHeight - scrollZone)) / scrollZone);
  }

  if (scrollSpeed !== 0) window.scrollBy(0, scrollSpeed);
  updateMascotNameCollision();
  mascotScrollFrame = requestAnimationFrame(autoScrollWhileDragging);
}

mascot.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || mascotThemeSequenceActive) return;
  clearTimeout(mascotMoveTimer);
  mascotDragStartX = event.clientX;
  mascotDragStartY = event.clientY;
  mascotPointerY = event.clientY;
  const mascotPosition = mascot.getBoundingClientRect();
  mascotDragStartLeft = mascotPosition.left;
  mascotDragStartTop = mascotPosition.top;
  mascotWasDragged = false;
  mascotSpokeDuringDrag = false;
  clearTimeout(mascotWalkTimer);
  mascot.classList.add("is-dragging", "is-walking");
  mascot.style.bottom = "auto";
  mascot.style.top = `${mascotDragStartTop}px`;
  mascot.setPointerCapture(event.pointerId);
  cancelAnimationFrame(mascotScrollFrame);
  mascotScrollFrame = requestAnimationFrame(autoScrollWhileDragging);
});

mascot.addEventListener("pointermove", (event) => {
  if (!mascot.hasPointerCapture(event.pointerId)) return;
  const distanceX = event.clientX - mascotDragStartX;
  const distanceY = event.clientY - mascotDragStartY;
  mascotPointerY = event.clientY;
  if (Math.hypot(distanceX, distanceY) > 4) {
    mascotWasDragged = true;
    if (!mascotSpokeDuringDrag) {
      mascotSpokeDuringDrag = true;
      makeMascotReactToDrag();
    }
  }
  const edgePadding = 12;
  const maximumLeft = window.innerWidth - mascot.offsetWidth - edgePadding;
  const maximumTop = window.innerHeight - mascot.offsetHeight - edgePadding;
  const nextLeft = Math.min(maximumLeft, Math.max(edgePadding, mascotDragStartLeft + distanceX));
  const nextTop = Math.min(maximumTop, Math.max(edgePadding, mascotDragStartTop + distanceY));
  mascot.classList.toggle("is-facing-left", distanceX < 0);
  updateMascotEdgeState(nextLeft, nextTop);
  mascot.style.left = `${nextLeft}px`;
  mascot.style.top = `${nextTop}px`;
  updateMascotNameCollision();
});

function finishMascotDrag(event) {
  if (!mascot.hasPointerCapture(event.pointerId)) return;
  mascot.releasePointerCapture(event.pointerId);
  cancelAnimationFrame(mascotScrollFrame);
  mascot.classList.remove("is-dragging", "is-walking");
  clearTimeout(mascotMoveTimer);
  mascotMoveTimer = setTimeout(moveMascot, 3500);
}

mascot.addEventListener("pointerup", finishMascotDrag);
mascot.addEventListener("pointercancel", finishMascotDrag);
mascot.addEventListener("click", (event) => {
  if (mascotWasDragged) {
    event.preventDefault();
    mascotWasDragged = false;
    return;
  }
  makeMascotTalk();
});
window.addEventListener("scroll", updateMascotNameCollision, { passive: true });
window.addEventListener("resize", () => {
  moveMascot();
  updateMascotNameCollision();
});
document.addEventListener("visibilitychange", () => {
  clearTimeout(mascotMoveTimer);
  if (!document.hidden) moveMascot();
});
if (!mascot.hidden) setTimeout(moveMascot, 1600);

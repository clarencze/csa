/* =========================================================
   SHARED
   ========================================================= */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const htmlEl = document.documentElement;
const pad = (n) => String(n).padStart(2, "0");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* =========================================================
   BOOT SCREEN
   Counts 0 to 100 while the page loads (at least ~1.6s, at most 4s),
   lifts away like a curtain, then the hero name rises into place.
   ========================================================= */
const bootDone = (function runBoot() {
  const boot = document.getElementById("boot");
  if (!boot || !htmlEl.classList.contains("booting")) {
    boot?.remove();
    return Promise.resolve();
  }

  const countEl = document.getElementById("boot-count");
  const bar = document.getElementById("boot-progress");
  const minimum = reducedMotion.matches ? 300 : 1600;
  const start = performance.now();
  let loaded = document.readyState === "complete";
  window.addEventListener("load", () => { loaded = true; }, { once: true });

  // Reveal the counter once the display font has loaded (or after 900ms regardless).
  const showCount = () => boot.classList.add("fonts-ready");
  if (document.fonts?.load) document.fonts.load('700 1em "Space Grotesk"').then(showCount, showCount);
  setTimeout(showCount, 900);

  // Stagger index for each letter of the name.
  document.querySelectorAll(".hero-text-line.first span").forEach((span, i) => span.style.setProperty("--i", i));

  return new Promise((resolve) => {
    let finished = false;
    let lastShown = -1;

    function render(progress) {
      const value = Math.round(progress * 100);
      if (value === lastShown) return;
      lastShown = value;
      countEl.textContent = value;
      bar.style.transform = `scaleX(${progress.toFixed(3)})`;
      if (value % 10 === 0) boot.setAttribute("aria-valuenow", String(value));
    }

    function finish() {
      if (finished) return;
      finished = true;
      render(1);
      try { sessionStorage.setItem("booted", "1"); } catch (e) { /* private mode */ }
      setTimeout(() => {
        if (!reducedMotion.matches) htmlEl.classList.add("intro");
        boot.classList.add("is-done");
        htmlEl.classList.remove("booting");
        resolve();
        setTimeout(() => boot.remove(), 1100);
        setTimeout(() => htmlEl.classList.remove("intro"), 2200);
      }, reducedMotion.matches ? 0 : 280);
    }

    function tick(now) {
      if (finished) return;
      const t = Math.min(1, (now - start) / minimum);
      const eased = 1 - Math.pow(1 - t, 2.4);
      const progress = loaded ? eased : Math.min(eased, 0.9);
      render(progress);
      if (progress >= 1) finish();
      else requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
    setTimeout(finish, 4000); // safety net for slow networks
  });
})();

// The palette's "Send an email" command reuses the contact section's mailto link.
const mailLink = document.querySelector('#contact a[href^="mailto:"]');

/* =========================================================
   PROJECT DATA
   ========================================================= */
const projects = [
  {
    slug: "resisorter",
    glow: "#3DDC97",
    tagline: "ESP32-CAM sorter with an on-device ML model",
    short: "ResiSorter",
    title: "ResiSorter: AI-Integrated Resistor Sorter",
    desc: "A team-built sorter that uses an ESP32-CAM to identify resistors by value and condition and sort them into bins. As the machine learning developer, I collected and prepared the image datasets and trained the identification model with PyTorch, TensorFlow and Edge Impulse.",
    lang: ["Python", "TensorFlow", "PyTorch", "Edge Impulse"],
    meta: [
      ["Role", "Machine Learning Developer"],
      ["Date", "Nov 2026"],
      ["Platform", "ESP32-CAM"],
      ["Model accuracy", "97.0% (int8, validation)"],
    ],
    images: [
      { src: "assets/img/resisorter.webp", label: "Hardware build" },
      { src: "assets/img/resisorter-model.png", label: "Model results in Edge Impulse" },
    ],
  },
  {
    slug: "iot-platform",
    glow: "#4F8BFF",
    tagline: "IoT platform for devices, automation rules and commands",
    short: "DakilaIoT",
    title: "DakilaIoT Control Center",
    desc: "An IoT platform for registering devices, tracking certificates, setting automation rules and sending commands. Built during my internship with a Django backend and a Vue.js and Tailwind CSS frontend. I implemented the REST APIs between the two and tested each endpoint in Postman to make sure it worked. The team used Docker for consistent development environments and Git for version control.",
    lang: ["Python", "Django", "Vue.js", "Tailwind CSS", "PostgreSQL", "Docker", "Postman"],
    meta: [
      ["Role", "Full-Stack Developer"],
      ["Date", "Aug 2026"],
      ["Platform", "Web application"],
      ["Context", "Internship, Dakila Soft"],
    ],
    images: [
      { src: "assets/img/iot-dashboard.png", label: "Dashboard" },
      { src: "assets/img/iot-login.webp", label: "Sign-in page" },
    ],
  },
  {
    slug: "jewelry-finds",
    glow: "#E8B04B",
    tagline: "Luxury jewelry marketplace, live on Vercel",
    short: "Jewelry Finds",
    title: "Jewelry Finds by CSA",
    desc: "A buy-and-sell marketplace for luxury jewelry, watches and accessories in the Philippines. The Django REST API and PostgreSQL backend feeds a React and Tailwind CSS frontend with a product grid, search, filters and detailed product pages, plus a seller control center for managing listings. Deployed live on Vercel.",
    lang: ["React", "Django", "PostgreSQL", "Tailwind CSS"],
    meta: [
      ["Role", "Full-Stack Developer"],
      ["Date", "Jul 2026"],
      ["Platform", "Web application"],
      ["Hosting", "Vercel"],
    ],
    live: "https://jewelry-finds.vercel.app/",
    images: [
      { src: "assets/img/jewelry-home.webp", label: "Home page" },
      { src: "assets/img/jewelry-about.png", label: "About section" },
      { src: "assets/img/jewelry-seller.png", label: "Seller control center" },
    ],
  },
  {
    slug: "dsp-simulator",
    glow: "#A66BFF",
    tagline: "Real-time signal simulator for the desktop",
    short: "DSP App",
    title: "Digital Signal Processing Application",
    desc: "A desktop app that simulates analog and digital signals in real time and draws them oscilloscope-style, covering Butterworth and Chebyshev filter analysis, DFT/FFT, windowing functions, Z-transform concepts, and audio and image processing in the frequency domain. As the backend developer, I built the data processing and analysis backend and maintained the frontend so the two worked together reliably.",
    lang: ["Python", "Java", "PyQt6", "NumPy"],
    meta: [
      ["Role", "Backend Developer"],
      ["Date", "May 2026"],
      ["Platform", "Desktop application"],
      ["Interface", "Interactive GUI"],
    ],
    images: [
      { src: "assets/img/dsp.png", label: "Main workspace" },
      { src: "assets/img/dsp-2.png", label: "Signal view" },
      { src: "assets/img/dsp-3.png", label: "Filter analysis" },
      { src: "assets/img/dsp-4.png", label: "Frequency domain" },
    ],
  },
];

/* =========================================================
   PROJECT GRID
   ========================================================= */
const projectListEl = document.getElementById("project-grid");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function externalLink(className, text, href) {
  const a = el("a", className, text);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function metaValue(project, label) {
  return project.meta.find(([key]) => key === label)?.[1];
}

// Each project is an open "spread": a fanned stack of screenshots on one side,
// the details on the other. Sides alternate down the page.
const projectRows = projects.map((project, index) => {
  const spread = el("article", "project-spread");
  spread.id = `project-${project.slug}`;
  if (project.glow) spread.style.setProperty("--glow", project.glow);

  // Screenshot stack (up to 3 cards). Click opens the viewer.
  const count = project.images.length;
  const shots = el("button", "spread-shots");
  shots.type = "button";
  shots.setAttribute("aria-label", `Open ${count} screenshot${count > 1 ? "s" : ""} of ${project.title}`);
  project.images.slice(0, 3).forEach((image, i) => {
    const card = el("span", "shot");
    card.style.setProperty("--n", i);
    const img = el("img");
    img.src = image.src;
    img.alt = i === 0 ? `${project.title}: ${image.label}` : "";
    img.loading = "lazy";
    img.decoding = "async";
    if (i === 0) img.addEventListener("error", () => shots.classList.add("is-broken"));
    card.append(img);
    shots.append(card);
  });
  shots.append(el("span", "shot-count", `${count} ${count > 1 ? "screens" : "screen"} ↗`));
  shots.addEventListener("click", () => {
    if (!shots.classList.contains("is-broken")) openLightbox(index, 0);
  });

  // Tilt the stack toward the pointer (mouse only)
  if (finePointer) {
    shots.addEventListener("pointermove", (event) => {
      const r = shots.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      shots.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
      shots.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
    });
    shots.addEventListener("pointerleave", () => {
      shots.style.removeProperty("--ry");
      shots.style.removeProperty("--rx");
    });
  }

  // Details
  const info = el("div", "spread-info");
  const kicker = el("p", "spread-kicker");
  kicker.append(
    el("span", "accent", metaValue(project, "Role") || ""),
    el("span", "", metaValue(project, "Date") || "")
  );
  const meta = el("dl", "spread-meta");
  project.meta
    .filter(([label]) => label !== "Role" && label !== "Date")
    .forEach(([label, value]) => {
      const item = el("div");
      item.append(el("dt", "", label), el("dd", "", value));
      meta.append(item);
    });
  const tags = el("ul", "spread-tags");
  project.lang.forEach((tag) => tags.append(el("li", "", tag)));

  const links = el("div", "spread-links");
  if (project.live) links.append(externalLink("btn btn-primary btn-sm", "Live demo ↗", project.live));
  if (project.github) links.append(externalLink("btn btn-sm", "Source ↗", project.github));
  const viewBtn = el("button", "btn btn-sm", "View screenshots");
  viewBtn.type = "button";
  viewBtn.addEventListener("click", () => openLightbox(index, 0));
  links.append(viewBtn);

  info.append(
    el("span", "spread-num", pad(index + 1)),
    kicker,
    el("h3", "spread-title", project.title),
    el("p", "spread-desc", project.desc),
    meta,
    tags,
    links
  );

  spread.append(shots, info);
  projectListEl.append(spread);
  return spread;
});

/* One project at a time: the spreads share one spot; tabs, arrows, keys and swipes switch them. */
const projectNav = el("nav", "project-nav");
projectNav.setAttribute("aria-label", "Projects");
const prevBtn = el("button", "project-arrow", "←");
prevBtn.type = "button";
prevBtn.setAttribute("aria-label", "Previous project");
const nextBtn = el("button", "project-arrow", "→");
nextBtn.type = "button";
nextBtn.setAttribute("aria-label", "Next project");
const tabsEl = el("div", "project-tabs");
const projectTabs = projects.map((project, i) => {
  const tab = el("button", "project-tab");
  tab.type = "button";
  tab.style.setProperty("--glow", project.glow || "var(--accent)");
  tab.append(el("span", "project-tab-num", pad(i + 1)), el("span", "project-tab-name", project.short));
  tab.addEventListener("click", () => goToProject(i));
  tabsEl.append(tab);
  return tab;
});
projectNav.append(prevBtn, tabsEl, nextBtn);
projectListEl.after(projectNav);

let activeProject = 0;
let stageSeen = false;
let swapTimer;

function showProject(index, instant = false) {
  const count = projectRows.length;
  index = (index + count) % count;
  const previous = projectRows[activeProject];
  const target = projectRows[index];
  activeProject = index;

  projectTabs.forEach((tab, i) => {
    tab.classList.toggle("is-active", i === index);
    tab.setAttribute("aria-current", i === index ? "true" : "false");
  });

  clearTimeout(swapTimer);
  projectRows.forEach((row) => {
    if (row !== previous && row !== target) row.classList.remove("is-active", "is-in");
    row.inert = row !== target;
  });
  if (previous === target) {
    target.classList.add("is-active");
    if (stageSeen) target.classList.add("is-in");
    return;
  }
  // Old one swings out, then the new one swings in.
  previous.classList.remove("is-in");
  const bringIn = () => {
    previous.classList.remove("is-active");
    target.classList.add("is-active");
    requestAnimationFrame(() => requestAnimationFrame(() => target.classList.add("is-in")));
  };
  if (instant || reducedMotion.matches) bringIn();
  else swapTimer = setTimeout(bringIn, 320);
}

prevBtn.addEventListener("click", () => goToProject(activeProject - 1));
nextBtn.addEventListener("click", () => goToProject(activeProject + 1));

// Arrow keys while the projects section is on screen
const projectsSection = document.getElementById("projects");
let projectsInView = false;
document.addEventListener("keydown", (event) => {
  if (!projectsInView || event.altKey || event.metaKey || event.ctrlKey) return;
  if (document.querySelector("dialog[open]")) return;
  if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (event.key === "ArrowRight") goToProject(activeProject + 1);
  else if (event.key === "ArrowLeft") goToProject(activeProject - 1);
});

// Swipe on touch screens
let swipeStart = null;
projectListEl.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "mouse") swipeStart = { x: event.clientX, y: event.clientY };
});
projectListEl.addEventListener("pointerup", (event) => {
  if (!swipeStart || projectsPinned()) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showProject(activeProject + (dx < 0 ? 1 : -1));
});
projectListEl.addEventListener("pointercancel", () => { swipeStart = null; });

/* Desktop: the section pins in place and each screen of scrolling moves one project.
   Invisible snap points (one per project) make each step settle cleanly. */
const pinQuery = window.matchMedia("(min-width: 900px) and (min-height: 640px)");
const projectsPinned = () => projectsSection.classList.contains("is-pinned");
projectsSection.style.setProperty("--project-count", projectRows.length);
const snapPoints = projectRows.map((_, i) => {
  const point = el("span", "project-snap");
  point.setAttribute("aria-hidden", "true");
  point.style.top = `${i * 100}vh`;
  projectsSection.append(point);
  return point;
});

function updatePin() {
  projectsSection.classList.toggle("is-pinned", pinQuery.matches);
  syncProjectToScroll();
}

function syncProjectToScroll() {
  if (!projectsPinned()) return;
  const offset = -projectsSection.getBoundingClientRect().top;
  const index = Math.min(projectRows.length - 1, Math.max(0, Math.round(offset / window.innerHeight)));
  if (index !== activeProject) showProject(index);
}

function goToProject(index) {
  const count = projectRows.length;
  index = (index + count) % count;
  if (!projectsPinned()) {
    showProject(index);
    return;
  }
  const top = projectsSection.getBoundingClientRect().top + window.scrollY + index * window.innerHeight;
  if (reducedMotion.matches) window.scrollTo(0, top);
  else glideTo(top);
}

let pinTicking = false;
window.addEventListener("scroll", () => {
  if (pinTicking) return;
  pinTicking = true;
  requestAnimationFrame(() => { pinTicking = false; syncProjectToScroll(); });
}, { passive: true });
pinQuery.addEventListener("change", updatePin);

/* =========================================================
   PAGED SCROLLING (desktop with a mouse or trackpad)
   One wheel flick / key press = glide to the next stop.
   Stops: each section (short ones centred under the top bar),
   extra stops inside sections taller than the screen,
   and one stop per pinned project.
   ========================================================= */
const pagedQuery = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px) and (min-height: 640px)");
const pagingOn = () => pagedQuery.matches && !reducedMotion.matches;
const topbarHeight = () => document.querySelector(".topbar")?.offsetHeight || 0;

function scrollStops() {
  const vh = window.innerHeight;
  const bar = topbarHeight();
  const avail = vh - bar;
  const maxScroll = document.documentElement.scrollHeight - vh;
  const stops = [0];
  document.querySelectorAll("main > section, .site-footer").forEach((section) => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const height = section.offsetHeight;
    if (section === projectsSection && projectsPinned()) {
      projectRows.forEach((_, i) => stops.push(top + i * vh));
      return;
    }
    if (height <= avail) {
      stops.push(top - bar - (avail - height) / 2); // centred under the top bar
      return;
    }
    // Taller than the screen: start at its top, step through, end with its bottom on screen.
    const end = top + height - vh;
    for (let y = top - bar; y < end - 40; y += avail * 0.85) stops.push(y);
    stops.push(end);
  });
  stops.push(maxScroll);
  return stops
    .map((y) => Math.round(Math.min(maxScroll, Math.max(0, y))))
    .sort((x, y) => x - y)
    .reduce((list, y) => {
      // Merge stops closer than 200px so every flick is a real move (the top of the page always stays).
      const last = list[list.length - 1];
      if (last === undefined) list.push(y);
      else if (y - last >= 200) list.push(y);
      else if (last !== 0) list[list.length - 1] = y;
      return list;
    }, []);
}

let gliding = false;
let glideFrame = 0;
let glideTarget = 0;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutCubic = (t) => 1 - (1 - t) ** 3;

function glideTo(target, done, minDuration = 0) {
  cancelAnimationFrame(glideFrame);
  const start = window.scrollY;
  const distance = target - start;
  glideTarget = target;
  if (Math.abs(distance) < 2) { gliding = false; done?.(); return; }
  // Already moving? Ease out from the current speed instead of starting slow again.
  const ease = gliding ? easeOutCubic : easeInOutCubic;
  const duration = Math.max(minDuration, Math.min(850, Math.max(520, 420 + Math.abs(distance) * 0.2)));
  const root = document.documentElement;
  root.style.scrollBehavior = "auto"; // our animation, not the CSS one
  const began = performance.now();
  gliding = true;
  const step = (now) => {
    const t = Math.min(1, (now - began) / duration);
    window.scrollTo(0, start + distance * ease(t));
    if (t < 1) {
      glideFrame = requestAnimationFrame(step);
    } else {
      gliding = false;
      root.style.scrollBehavior = "";
      done?.();
    }
  };
  glideFrame = requestAnimationFrame(step);
}

// Next stop from where we're heading (so quick repeated flicks chain), not where we are.
function pageStep(dir) {
  const stops = scrollStops();
  const from = gliding ? glideTarget : window.scrollY;
  const target = dir > 0 ? stops.find((s) => s > from + 8) : [...stops].reverse().find((s) => s < from - 8);
  if (target === undefined) return false;
  // The 3D hero intro (js/hero3d.js) plays its own zoom from the top, then jumps to `target`.
  if (window.heroIntro?.intercept(dir, from, target)) return true;
  glideTo(target);
  return true;
}

// Tell a fresh swipe/notch apart from trackpad momentum. A swipe ramps up, peaks, then
// coasts down. A rise only counts as a new swipe once the last one has started coasting;
// a short pause or a change of direction always counts.
let lastWheelTime = 0;
let lastWheelSize = 0;
let lastWheelDir = 0;
let wheelPeaked = true;
let lastStepTime = 0; // when the last wheel step started
function isNewGesture(event) {
  const now = performance.now();
  const size = Math.abs(event.deltaY);
  const dir = Math.sign(event.deltaY);
  let fresh = now - lastWheelTime > 140 || dir !== lastWheelDir;
  if (!fresh && size < lastWheelSize * 0.9) wheelPeaked = true; // coasting down
  // A new swipe on top of momentum, but only once the last step has had time to land:
  // momentum often surges mid-glide, and counting that as a swipe skipped a whole stop.
  if (!fresh && wheelPeaked && size > lastWheelSize * 1.6 && size > 12 && now - lastStepTime > 650) fresh = true;
  if (fresh) wheelPeaked = false;
  lastWheelTime = now;
  lastWheelSize = size;
  lastWheelDir = dir;
  return fresh;
}

function updatePaging() {
  document.documentElement.classList.toggle("paged", pagingOn());
}
pagedQuery.addEventListener("change", updatePaging);
updatePaging();

window.addEventListener("wheel", (event) => {
  if (!pagingOn() || event.ctrlKey) return;
  if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
  if (document.querySelector("dialog[open]") || document.body.classList.contains("no-scroll")) return;
  event.preventDefault();
  if (!event.deltaY) return;
  if (isNewGesture(event) && pageStep(Math.sign(event.deltaY))) lastStepTime = performance.now();
}, { passive: false });

document.addEventListener("keydown", (event) => {
  if (!pagingOn() || event.altKey || event.metaKey || event.ctrlKey) return;
  if (document.querySelector("dialog[open]") || event.target.closest?.("input, textarea, select, [contenteditable]")) return;
  const down = event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !event.shiftKey);
  const up = event.key === "ArrowUp" || event.key === "PageUp" || (event.key === " " && event.shiftKey);
  if (!down && !up) return;
  if (event.key === " " && event.target.closest?.("button, a")) return;
  event.preventDefault();
  pageStep(down ? 1 : -1);
});

showProject(0, true);
updatePin();

if (reducedMotion.matches || !("IntersectionObserver" in window)) {
  stageSeen = true;
  projectsInView = true;
  projectRows[0].classList.add("is-in");
} else {
  new IntersectionObserver(([entry]) => {
    projectsInView = entry.isIntersecting;
    if (entry.isIntersecting && !stageSeen) {
      stageSeen = true;
      projectRows[activeProject].classList.add("is-in");
    }
  }, { threshold: 0.2 }).observe(projectListEl);
}

/* =========================================================
   LIGHTBOX
   ========================================================= */
const lightboxEl = document.getElementById("project-lightbox");
const lightboxImageEl = document.getElementById("lightbox-image");
const lightboxCaptionEl = document.getElementById("lightbox-caption");
const lightboxPrevEl = document.getElementById("lightbox-prev");
const lightboxNextEl = document.getElementById("lightbox-next");
const lightboxCloseEl = document.getElementById("lightbox-close");
let lightboxProject = 0;
let lightboxImage = 0;
let lightboxReturnFocus = null;
let lightboxBusy = false;
let lightboxQueued = null; // a click made mid-animation plays right after

// Dots under the caption: one per screenshot, clickable.
const lightboxDotsEl = el("div", "lightbox-dots");
lightboxCaptionEl.after(lightboxDotsEl);

function renderDots() {
  const count = projects[lightboxProject].images.length;
  lightboxDotsEl.replaceChildren();
  lightboxDotsEl.hidden = count < 2;
  for (let i = 0; i < count; i += 1) {
    const dot = el("button", "lightbox-dot");
    dot.type = "button";
    dot.setAttribute("aria-label", `Screenshot ${i + 1} of ${count}`);
    dot.setAttribute("aria-current", i === lightboxImage ? "true" : "false");
    dot.addEventListener("click", () => {
      if (i !== lightboxImage) changeLightboxImage(i > lightboxImage ? 1 : -1, i);
    });
    lightboxDotsEl.append(dot);
  }
}

function updateLightbox() {
  const project = projects[lightboxProject];
  const image = project.images[lightboxImage];
  lightboxImageEl.src = image.src;
  lightboxImageEl.alt = `${project.title}: ${image.label}`;
  lightboxCaptionEl.textContent = `${project.title} · ${image.label} · ${pad(lightboxImage + 1)} / ${pad(project.images.length)}`;
  const single = project.images.length < 2;
  lightboxPrevEl.hidden = single;
  lightboxNextEl.hidden = single;
  lightboxDotsEl.querySelectorAll(".lightbox-dot").forEach((dot, i) => dot.setAttribute("aria-current", String(i === lightboxImage)));
}

function openLightbox(projectIndex, imageIndex) {
  lightboxProject = projectIndex;
  lightboxImage = imageIndex;
  lightboxReturnFocus = document.activeElement;
  renderDots();
  updateLightbox();
  lightboxEl.showModal();
  document.body.classList.add("no-scroll");
  lightboxCloseEl.focus();
}

// Slide the current screenshot out, swap it once the next one has loaded, slide that one in.
async function changeLightboxImage(direction, toIndex) {
  const count = projects[lightboxProject].images.length;
  if (count < 2) return;
  if (lightboxBusy) {
    lightboxQueued = { direction, toIndex };
    return;
  }
  const nextIndex = toIndex ?? (lightboxImage + direction + count) % count;

  if (reducedMotion.matches) {
    lightboxImage = nextIndex;
    updateLightbox();
    return;
  }

  lightboxBusy = true;
  const shift = 70 * direction;
  const out = lightboxImageEl.animate(
    [
      { transform: "none", opacity: 1, filter: "blur(0)" },
      { transform: `translateX(${-shift}px) scale(.96)`, opacity: 0, filter: "blur(6px)" },
    ],
    { duration: 220, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" }
  );
  lightboxCaptionEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
  await out.finished;

  lightboxImage = nextIndex;
  updateLightbox();
  try { await lightboxImageEl.decode(); } catch { /* show it anyway */ }

  const enter = lightboxImageEl.animate(
    [
      { transform: `translateX(${shift}px) scale(.96)`, opacity: 0, filter: "blur(6px)" },
      { transform: "none", opacity: 1, filter: "blur(0)" },
    ],
    { duration: 420, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
  );
  out.cancel();
  lightboxCaptionEl.getAnimations().forEach((a) => a.cancel());
  lightboxCaptionEl.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: 80, fill: "backwards" });
  await enter.finished.catch(() => {});
  lightboxBusy = false;
  if (lightboxQueued && lightboxEl.open) {
    const { direction: d, toIndex: t } = lightboxQueued;
    lightboxQueued = null;
    changeLightboxImage(d, t);
  }
}

lightboxCloseEl.addEventListener("click", () => lightboxEl.close());
lightboxPrevEl.addEventListener("click", () => changeLightboxImage(-1));
lightboxNextEl.addEventListener("click", () => changeLightboxImage(1));
lightboxEl.addEventListener("click", (event) => {
  if (event.target === lightboxEl) lightboxEl.close();
});
lightboxEl.addEventListener("close", () => {
  lightboxQueued = null;
  document.body.classList.remove("no-scroll");
  lightboxReturnFocus?.focus({ preventScroll: true });
});
lightboxEl.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") changeLightboxImage(-1);
  if (event.key === "ArrowRight") changeLightboxImage(1);
});

// Swipe left / right on touch screens.
let swipeStartX = null;
lightboxEl.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "mouse") swipeStartX = event.clientX;
});
lightboxEl.addEventListener("pointerup", (event) => {
  if (swipeStartX === null) return;
  const dx = event.clientX - swipeStartX;
  swipeStartX = null;
  if (Math.abs(dx) > 50) changeLightboxImage(dx < 0 ? 1 : -1);
});

/* =========================================================
   CONTACT: copy the email address
   ========================================================= */
// Clipboard API first; fall back to a hidden textarea for older or restricted browsers.
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to the textarea method
    }
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}

function initCopyEmail() {
  const button = document.getElementById("copy-email");
  const label = document.getElementById("copy-email-label");
  const status = document.getElementById("copy-status");
  if (!button || !mailLink) return;
  const address = mailLink.getAttribute("href").replace(/^mailto:/, "");
  let resetTimer;

  button.addEventListener("click", async () => {
    try {
      await copyText(address);
      label.textContent = "Copied";
      status.textContent = `${address} is on your clipboard.`;
    } catch {
      label.textContent = "Copy email";
      status.textContent = `Copy failed. The address is ${address}.`;
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      label.textContent = "Copy email";
      status.textContent = "";
    }, 2500);
  });
}
initCopyEmail();

/* =========================================================
   POINTER GLOW ON CARDS
   ========================================================= */
document.addEventListener("pointermove", (event) => {
  const card = event.target.closest?.(".glow");
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  card.style.setProperty("--my", `${event.clientY - rect.top}px`);
}, { passive: true });

/* =========================================================
   SCROLL REVEAL
   ========================================================= */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    revealObserver.unobserve(entry.target);
  });
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

document.querySelectorAll(".reveal").forEach((node, i) => {
  if (node.closest(".project-list")) node.style.transitionDelay = `${(i % 3) * 70}ms`;
  revealObserver.observe(node);
});

/* =========================================================
   SCROLL ANIMATIONS
   1. giant titles rise word by word   2. hero depth on scroll
   3. lists build themselves           4. tech stack pieces fly to their slots
   5. section labels type themselves
   ========================================================= */
(function initScrollFx() {
  const heroName = document.querySelector(".hero-name-roll");
  const heroKicker = document.querySelector(".hero-kicker");
  const hero = document.getElementById("hero");

  // 2 is scroll-linked.
  let frame = null;
  function onScroll() {
    frame = null;
    if (reducedMotion.matches || !hero || hero.classList.contains("has-3d")) return;
    const p = Math.min(1, window.scrollY / Math.max(1, hero.offsetHeight));
    heroName.style.translate = `0 ${(p * 140).toFixed(1)}px`;
    heroName.style.opacity = (1 - p * 0.75).toFixed(3);
    heroKicker.style.translate = `0 ${(p * 70).toFixed(1)}px`;
    heroKicker.style.opacity = (1 - p * 0.9).toFixed(3);
  }
  window.addEventListener("scroll", () => {
    if (!frame) frame = requestAnimationFrame(onScroll);
  }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  if (reducedMotion.matches) return;
  htmlEl.classList.add("fx");

  // 1. Split each section title into masked words.
  document.querySelectorAll(".section-title").forEach((title) => {
    const words = title.textContent.trim().split(/\s+/);
    title.setAttribute("aria-label", words.join(" "));
    title.replaceChildren(...words.flatMap((word, i) => {
      const outer = el("span", "word");
      outer.setAttribute("aria-hidden", "true");
      outer.style.setProperty("--w", i);
      outer.append(el("span", "", word));
      return i < words.length - 1 ? [outer, document.createTextNode(" ")] : [outer];
    }));
  });

  // 5. Prepare the typed labels.
  const labels = [...document.querySelectorAll(".section-path")].map((label) => {
    const textNode = [...label.childNodes].reverse().find((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (!textNode) return null;
    const typed = el("span", "typed");
    const full = textNode.textContent;
    typed.dataset.text = full;
    label.setAttribute("aria-label", label.textContent.trim());
    label.replaceChild(typed, textNode);
    label.classList.add("type-label");
    return label;
  }).filter(Boolean);

  async function typeLabel(label) {
    const typed = label.querySelector(".typed");
    if (!typed || typed.dataset.done) return;
    typed.dataset.done = "1";
    typed.classList.add("is-typing");
    for (const char of typed.dataset.text) {
      typed.textContent += char;
      await wait(32);
    }
    await wait(500);
    typed.classList.remove("is-typing");
  }

  // 4. Summon the tech stack: every tool flies in from a random point off-screen,
  //    spinning and blurred in flight, overshoots its slot slightly and lands
  //    with a shockwave. When the last one lands, the panel takes a small thud.
  function summonTools(list) {
    const tools = [...list.querySelectorAll(".stack-tool")];
    const reach = Math.hypot(window.innerWidth, window.innerHeight);
    list.classList.add("is-summoning"); // fly over neighbouring sections
    let lastLanding = 0;

    tools.forEach((tool) => {
      const row = tool.closest(".stack-row");
      const rowIndex = [...list.children].indexOf(row);
      const indexInRow = [...row.querySelectorAll(".stack-tool")].indexOf(tool);

      // Start somewhere around the screen edge, roughly a screen's width away.
      const angle = Math.random() * Math.PI * 2;
      const distance = reach * (0.55 + Math.random() * 0.35);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance * 0.7;
      const spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 360);
      const delay = rowIndex * 110 + indexInRow * 70 + Math.random() * 60;
      const duration = 820 + Math.random() * 260;
      lastLanding = Math.max(lastLanding, delay + duration);

      const flight = tool.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(.45)`, opacity: 0, filter: "blur(8px)" },
        { opacity: 1, offset: 0.2 },
        { transform: "translate(0, 0) rotate(0deg) scale(1.14)", filter: "blur(0)", offset: 0.8 },
        { transform: "translate(0, 0) rotate(0deg) scale(.96)", offset: 0.9 },
        { transform: "none", opacity: 1, filter: "none" },
      ], { duration, delay, easing: "cubic-bezier(.22, .8, .3, 1)", fill: "backwards" });

      flight.finished.then(() => {
        tool.classList.add("is-landing");
        setTimeout(() => tool.classList.remove("is-landing"), 750);
      }).catch(() => {});
    });

    // The thud once everything has arrived.
    setTimeout(() => {
      list.classList.remove("is-summoning");
      list.animate([
        { transform: "translateY(0)" },
        { transform: "translateY(4px)", offset: 0.3 },
        { transform: "translateY(-1px)", offset: 0.65 },
        { transform: "translateY(0)" },
      ], { duration: 360, easing: "ease-out" });
    }, lastLanding);
  }

  // 3. Lists that build themselves.
  const lists = [...document.querySelectorAll(".stack-list")];
  lists.forEach((list) => {
    list.classList.add("build");
    [...list.children].forEach((row, i) => row.style.setProperty("--d", i * 90));
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const target = entry.target;
      observer.unobserve(target);

      if (target.classList.contains("build")) {
        target.classList.add("is-built");
        if (target.classList.contains("stack-list")) summonTools(target);
        const total = target.children.length * 90 + 1000;
        setTimeout(() => target.classList.add("is-settled"), total);
      } else if (target.classList.contains("type-label")) {
        typeLabel(target);
      } else {
        target.classList.add("is-in");
      }
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });

  document.querySelectorAll(".section-title, .contact-big").forEach((node) => observer.observe(node));
  lists.forEach((list) => observer.observe(list));
  labels.forEach((label) => observer.observe(label));
})();

/* =========================================================
   ACTIVE TAB + STATUS BAR
   ========================================================= */
const navLinks = document.querySelectorAll(".nav-link");
const statusSectionEl = document.getElementById("status-section");
const statusClockEl = document.getElementById("status-clock");

function setActiveSection(id) {
  navLinks.forEach((link) => {
    link.setAttribute("aria-current", link.getAttribute("href") === `#${id}` ? "true" : "false");
  });
  const tab = document.querySelector(`.nav-link[href="#${id}"]`);
  if (tab) statusSectionEl.textContent = tab.dataset.file;
}

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) setActiveSection(entry.target.id);
  });
}, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

document.querySelectorAll("main > section").forEach((section) => sectionObserver.observe(section));
setActiveSection("hero");

// Menu-bar clock, macOS style ("Wed 4:52 PM"), in Philippine time.
const clockFormat = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "short", hour: "numeric", minute: "2-digit" });
function tickClock() {
  statusClockEl.textContent = clockFormat.format(new Date()).replace(",", "");
}
tickClock();
setInterval(tickClock, 30000);


/* =========================================================
   DOCK: macOS-style magnification
   ========================================================= */
function initDock() {
  const dock = document.getElementById("dock");
  if (!dock) return;
  const items = [...dock.querySelectorAll(".dock-item")];
  const canHover = window.matchMedia("(hover: hover)").matches;
  if (!canHover || reducedMotion.matches) return;

  const reach = 150; // pixels from the pointer where icons still grow
  const maxScale = 1.55;

  dock.addEventListener("pointermove", (event) => {
    items.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
      const strength = Math.max(0, 1 - distance / reach);
      const scale = 1 + (maxScale - 1) * Math.cos((1 - strength) * Math.PI / 2) ** 2 * (strength > 0 ? 1 : 0);
      item.style.setProperty("--dock-scale", scale.toFixed(3));
    });
  });

  dock.addEventListener("pointerleave", () => {
    items.forEach((item) => item.style.setProperty("--dock-scale", "1"));
  });
}
initDock();

/* =========================================================
   THEME TRANSITIONS
   To light: the dark page is pulled away tile by tile, starting near
   the toggle button, and each piece shrinks and drops as it goes.
   To dark: blobs of dark are thrown at the page and splat until it is
   covered.
   Both use the browser's page snapshots (View Transitions) with a mask
   made of many layers that we resize every frame.
   ========================================================= */
const themeToggleBtn = document.getElementById("theme-toggle");
const themeText = document.getElementById("mode-text");
let themeAnimating = false;

function applyTheme(isDark) {
  htmlEl.classList.toggle("dark", isDark);
  localStorage.theme = isDark ? "dark" : "light";
  themeText.textContent = isDark ? "Light" : "Dark";
  themeToggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const easeInBack = (t) => 2.4 * t * t * t - 1.4 * t * t;      // pulls back a touch, then goes
const easeOutBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // lands with a small overshoot

// To light: one mask layer per tile. A tile at full size keeps that patch of dark visible.
function buildPeel(origin) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const size = Math.max(90, Math.round(Math.min(w, h) / 7)); // tile size
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  const ox = origin.x;
  const oy = origin.y;
  const far = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
  const tiles = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = c * size + size / 2;
      const cy = r * size + size / 2;
      // Pieces near the button go first, with a little randomness so it feels hand-picked.
      const delay = (Math.hypot(cx - ox, cy - oy) / far) * 520 + Math.random() * 180;
      tiles.push({ cx, cy, delay, drop: 30 + Math.random() * 50 });
    }
  }
  const dur = 380;
  return {
    total: Math.max(...tiles.map((t) => t.delay)) + dur,
    layers: tiles.length,
    image: "linear-gradient(#000 0 0)",
    frame(time) {
      const sizes = [];
      const positions = [];
      for (const t of tiles) {
        const p = clamp01((time - t.delay) / dur);
        const gone = Math.max(0, easeInBack(p));                 // 0 = still there, 1 = removed
        const s = (size + 2) * (1 - gone);                       // +2 hides hairline seams
        const y = t.cy + t.drop * gone;                          // falls only as it shrinks
        sizes.push(`${s.toFixed(1)}px ${s.toFixed(1)}px`);
        positions.push(`${(t.cx - s / 2).toFixed(1)}px ${(y - s / 2).toFixed(1)}px`);
      }
      return { sizes, positions };
    },
  };
}

// To dark: one mask layer per blob (a splat plus a few droplets), and one final cover.
function buildSplats() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cols = w > h ? 4 : 2;
  const rows = w > h ? 3 : 4;
  const cw = w / cols;
  const ch = h / rows;
  const radius = Math.hypot(cw, ch) * 0.78; // big enough that neighbours overlap
  const throws = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      throws.push({
        x: (c + 0.5 + (Math.random() - 0.5) * 0.4) * cw,
        y: (r + 0.5 + (Math.random() - 0.5) * 0.4) * ch,
      });
    }
  }
  throws.sort(() => Math.random() - 0.5);

  const blobs = [];
  const dur = 300;
  throws.forEach((t, i) => {
    const delay = i * (560 / throws.length) + Math.random() * 60;
    blobs.push({ x: t.x, y: t.y, r: radius * (0.85 + Math.random() * 0.25), delay, dur });
    // Droplets flung around the splat, arriving a moment later
    const drops = 3 + Math.floor(Math.random() * 3);
    for (let d = 0; d < drops; d += 1) {
      const angle = Math.random() * Math.PI * 2;
      const dist = radius * (0.95 + Math.random() * 0.5);
      blobs.push({
        x: t.x + Math.cos(angle) * dist,
        y: t.y + Math.sin(angle) * dist,
        r: radius * (0.07 + Math.random() * 0.1),
        delay: delay + 90 + Math.random() * 80,
        dur: 220,
      });
    }
  });
  const total = Math.max(...blobs.map((b) => b.delay + b.dur));
  return {
    total: total + 60,
    layers: blobs.length + 1,
    image: blobs.map(() => "radial-gradient(closest-side, #000 calc(100% - 1.5px), #0000 100%)").concat("linear-gradient(#000 0 0)").join(", "),
    frame(time) {
      const sizes = [];
      const positions = [];
      for (const b of blobs) {
        const p = clamp01((time - b.delay) / b.dur);
        const d = 2 * b.r * Math.max(0, easeOutBack(p));
        sizes.push(`${d.toFixed(1)}px ${d.toFixed(1)}px`);
        positions.push(`${(b.x - d / 2).toFixed(1)}px ${(b.y - d / 2).toFixed(1)}px`);
      }
      // Safety cover at the very end, so no light speck is left behind
      sizes.push(time >= total ? "100% 100%" : "0px 0px");
      positions.push("0 0");
      return { sizes, positions };
    },
  };
}

function setMask(plan, time) {
  const { sizes, positions } = plan.frame(time);
  htmlEl.style.setProperty("--vt-ms", sizes.join(", "));
  htmlEl.style.setProperty("--vt-mp", positions.join(", "));
}

function toggleTheme(origin = themeToggleBtn) {
  const toDark = !htmlEl.classList.contains("dark");
  if (!document.startViewTransition || reducedMotion.matches) {
    applyTheme(toDark);
    return;
  }
  if (themeAnimating) return;
  themeAnimating = true;

  const rect = origin.getBoundingClientRect();
  const plan = toDark ? buildSplats() : buildPeel({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  const image = plan.image.includes(",") ? plan.image : Array(plan.layers).fill(plan.image).join(", ");
  htmlEl.style.setProperty("--vt-mi", image);
  setMask(plan, 0);
  htmlEl.classList.add(toDark ? "theme-splat" : "theme-peel");

  const transition = document.startViewTransition(() => applyTheme(toDark));
  transition.ready.then(() => {
    // Keep the snapshots on screen for as long as the effect runs.
    htmlEl.animate({ opacity: [1, 1] }, { duration: plan.total + 40, pseudoElement: "::view-transition-new(root)" });
    const start = performance.now();
    const tick = (now) => {
      const time = now - start;
      setMask(plan, time);
      if (time < plan.total) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).catch(() => {});

  transition.finished.finally(() => {
    htmlEl.classList.remove("theme-splat", "theme-peel");
    ["--vt-mi", "--vt-ms", "--vt-mp"].forEach((name) => htmlEl.style.removeProperty(name));
    themeAnimating = false;
  });
}

applyTheme(htmlEl.classList.contains("dark"));
themeToggleBtn.addEventListener("click", () => toggleTheme());

/* =========================================================
   COMMAND PALETTE
   ========================================================= */
const paletteEl = document.getElementById("palette");
const paletteInput = document.getElementById("palette-input");
const paletteList = document.getElementById("palette-list");
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
document.getElementById("palette-shortcut").textContent = isMac ? "⌘ K" : "Ctrl K";

const ICONS = {
  section: '<path d="M4 6h16M4 12h10M4 18h7"/>',
  project: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  link: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  action: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
};

function scrollToTarget(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
  if (target.classList.contains("project-spread")) {
    goToProject(projectRows.indexOf(target));
    return;
    target.classList.add("is-targeted");
    setTimeout(() => target.classList.remove("is-targeted"), 1600);
  }
}

function openUrl(url) {
  window.open(url, "_blank", "noopener");
}

const commands = [
  ...[...document.querySelectorAll(".nav-link")].map((tab) => ({
    group: "Sections",
    kind: "section",
    label: tab.dataset.file,
    hint: tab.getAttribute("href"),
    run: () => scrollToTarget(tab.getAttribute("href")),
  })),
  ...projects.map((project) => ({
    group: "Projects",
    kind: "project",
    label: project.title,
    hint: project.slug,
    run: () => scrollToTarget(`#project-${project.slug}`),
  })),
  { group: "Links", kind: "link", label: "GitHub", hint: "github.com/clarencze", run: () => openUrl("https://github.com/clarencze") },
  { group: "Links", kind: "link", label: "LinkedIn", hint: "linkedin.com", run: () => openUrl("https://www.linkedin.com/in/clarence-aquino-3b7141417/") },
  { group: "Links", kind: "link", label: "Send an email", hint: "mail", run: () => mailLink?.click() },
  { group: "Links", kind: "link", label: "Résumé (PDF)", hint: "pdf", run: () => openUrl("assets/Clarence_Aquino_Resume.pdf") },
  { group: "Actions", kind: "action", label: "Toggle light / dark theme", hint: "theme", run: () => toggleTheme() },
];

let visibleCommands = [];
let activeIndex = 0;
let paletteReturnFocus = null;

function renderPalette() {
  const query = paletteInput.value.trim().toLowerCase();
  visibleCommands = commands.filter((cmd) => `${cmd.label} ${cmd.hint} ${cmd.group}`.toLowerCase().includes(query));
  activeIndex = Math.min(activeIndex, Math.max(visibleCommands.length - 1, 0));
  paletteList.replaceChildren();

  if (!visibleCommands.length) {
    paletteList.append(el("li", "palette-empty", `No results for “${paletteInput.value.trim()}”`));
    paletteInput.removeAttribute("aria-activedescendant");
    return;
  }

  let lastGroup = "";
  visibleCommands.forEach((cmd, i) => {
    if (cmd.group !== lastGroup) {
      lastGroup = cmd.group;
      const heading = el("li", "palette-group", cmd.group);
      heading.setAttribute("role", "presentation");
      paletteList.append(heading);
    }
    const item = el("li", "palette-item");
    item.id = `palette-item-${i}`;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", i === activeIndex ? "true" : "false");
    item.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[cmd.kind]}</svg>`;
    item.append(el("span", "", cmd.label), el("span", "palette-hint", cmd.hint));
    item.addEventListener("pointermove", () => {
      if (activeIndex !== i) setActive(i);
    });
    item.addEventListener("click", () => runCommand(i));
    paletteList.append(item);
  });
  paletteInput.setAttribute("aria-activedescendant", `palette-item-${activeIndex}`);
}

function setActive(index) {
  activeIndex = index;
  paletteList.querySelectorAll(".palette-item").forEach((item, i) => {
    item.setAttribute("aria-selected", i === index ? "true" : "false");
  });
  paletteInput.setAttribute("aria-activedescendant", `palette-item-${index}`);
  document.getElementById(`palette-item-${index}`)?.scrollIntoView({ block: "nearest" });
}

function runCommand(index) {
  const cmd = visibleCommands[index];
  if (!cmd) return;
  paletteReturnFocus = null;
  paletteEl.close();
  cmd.run();
}

function openPalette() {
  if (paletteEl.open) return;
  paletteReturnFocus = document.activeElement;
  paletteInput.value = "";
  activeIndex = 0;
  renderPalette();
  paletteEl.showModal();
  document.body.classList.add("no-scroll");
  paletteInput.focus();
}

paletteInput.addEventListener("input", () => {
  activeIndex = 0;
  renderPalette();
});

paletteInput.addEventListener("keydown", (event) => {
  if (!visibleCommands.length) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    setActive((activeIndex + 1) % visibleCommands.length);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    setActive((activeIndex - 1 + visibleCommands.length) % visibleCommands.length);
  } else if (event.key === "Enter") {
    event.preventDefault();
    runCommand(activeIndex);
  }
});

paletteEl.addEventListener("click", (event) => {
  if (event.target === paletteEl) paletteEl.close();
});
paletteEl.addEventListener("close", () => {
  document.body.classList.remove("no-scroll");
  paletteReturnFocus?.focus({ preventScroll: true });
});

document.getElementById("palette-open").addEventListener("click", openPalette);
document.getElementById("status-palette").addEventListener("click", openPalette);

document.addEventListener("keydown", (event) => {
  const typing = event.target.closest?.("input, textarea, [contenteditable]");
  if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (paletteEl.open) paletteEl.close();
    else openPalette();
  } else if (event.key === "/" && !typing && !paletteEl.open && !lightboxEl.open) {
    event.preventDefault();
    openPalette();
  }
});


/* =========================================================
   HOW I WORK: power up the trace when it comes into view
   ========================================================= */
(function initFlow() {
  const flow = document.querySelector(".flow");
  if (!flow) return;
  if (reducedMotion.matches) { flow.classList.add("is-on"); return; }
  new IntersectionObserver(([entry]) => {
    flow.classList.toggle("is-on", entry.isIntersecting);
  }, { threshold: 0.45 }).observe(flow);
})();

/* =========================================================
   WHO I AM: profile card tilts toward the pointer
   ========================================================= */
(function initProfileCard() {
  const card = document.querySelector(".profile-card");
  if (!card || reducedMotion.matches || !finePointer) return;
  card.addEventListener("pointermove", (event) => {
    const r = card.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width - 0.5;
    const y = (event.clientY - r.top) / r.height - 0.5;
    card.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${(-y * 14).toFixed(2)}deg`);
  });
  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--ry", "0deg");
    card.style.setProperty("--rx", "0deg");
  });
})();

/* =========================================================
   PROJECTS ENTRANCE: sheet slides over How I work
   --cover goes 0 → 1 while the top of #projects rises through the screen;
   How I work drifts down at half speed so it looks like it stays behind.
   ========================================================= */
(function initProjectsEntrance() {
  const process = document.getElementById("process");
  const projectsEl = document.getElementById("projects");
  const inner = process?.querySelector(".container");
  if (!process || !projectsEl || !inner || reducedMotion.matches) return;
  htmlEl.classList.add("stacking");
  let frame = 0;
  // Where How I work sits "at rest" (same rule as the paged scroll stops): nothing
  // recedes until you scroll past that point toward Projects.
  function restY() {
    const vh = window.innerHeight, bar = topbarHeight(), avail = vh - bar;
    const top = process.getBoundingClientRect().top + window.scrollY;
    const h = process.offsetHeight;
    return h <= avail ? top - bar - (avail - h) / 2 : top + h - vh;
  }
  function update() {
    frame = 0;
    const end = projectsEl.getBoundingClientRect().top + window.scrollY;
    // 120px of slack past the stop: browsers (Safari especially) can settle a few dozen px off it,
    // and that must not start the blur.
    const start = Math.max(restY(), end - window.innerHeight) + 120;
    const past = window.scrollY - start;
    const p = end - start > 40 ? Math.min(1, Math.max(0, past / (end - start))) : 0;
    htmlEl.style.setProperty("--cover", p.toFixed(3));
    inner.style.translate = p > 0 && p < 1 ? `0 ${(past * 0.5).toFixed(1)}px` : "";
  }
  window.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

/* =========================================================
   WHO I AM: print the terminal when it comes into view; live "uptime"
   ========================================================= */
(function initWhoami() {
  const term = document.querySelector(".term");
  if (!term) return;
  const up = term.querySelector("[data-uptime]");
  if (up) {
    const [y, m] = up.dataset.uptime.split("-").map(Number);
    const now = new Date();
    const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
    if (months > 0) up.textContent = `${Math.floor(months / 12)}y ${months % 12}m (since Aug 2023)`;
  }
  if (reducedMotion.matches) { term.classList.add("is-on"); return; }
  // The terminal builds itself: the window opens, the title bar draws, then the lines print.
  // The hero intro holds it while the heading flies in from the monitor, then builds it.
  let held = false, built = false, timer = 0;
  const build = () => {
    held = false;
    built = true;
    clearTimeout(timer);
    term.classList.remove("is-pending", "is-build", "is-on", "is-instant");
    void term.offsetWidth;
    term.classList.add("is-build");
    timer = setTimeout(() => term.classList.add("is-on"), 650);
  };
  window.whoamiTerm = {
    hold() {
      held = true;
      built = false;
      clearTimeout(timer);
      term.classList.remove("is-build", "is-on");
      term.classList.add("is-pending");
    },
    build,
    // already printed, no animation (the intro shows it finished on the monitor first)
    show() {
      held = false;
      built = true;
      clearTimeout(timer);
      term.classList.remove("is-pending", "is-build");
      term.classList.add("is-on", "is-instant");
    },
    // back to unbuilt; it builds again the next time it comes into view
    reset() {
      held = false;
      built = false;
      clearTimeout(timer);
      term.classList.remove("is-pending", "is-build", "is-on", "is-instant");
    },
  };
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !held && !built) build();
  }, { threshold: 0.35 });
  io.observe(term);
})();

/* Who I am: size the terminal's text to fill the room between the heading and the
   dock (largest that fits, capped by the window's width). Phones keep the CSS size. */
(function initTermFit() {
  const section = document.getElementById("about");
  const term = section?.querySelector(".term");
  const head = section?.querySelector(".section-head");
  if (!term || !head) return;
  const MIN = 10.5, MAX = 22;
  const widthCap = () => {
    const w = window.innerWidth, h = window.innerHeight;
    return w * (w <= 1100 && h >= w ? 0.021 : 0.0135); // tablets in portrait can go bigger
  };
  function fit() {
    term.style.fontSize = "";
    if (window.innerWidth <= 700) return;
    const cs = getComputedStyle(section);
    const avail = window.innerHeight - topbarHeight() - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let size = Math.max(MIN, Math.min(widthCap(), MAX));
    for (let i = 0; i < 4; i += 1) {
      term.style.fontSize = `${size.toFixed(2)}px`;
      const room = avail - (term.getBoundingClientRect().top - head.getBoundingClientRect().top) - 4;
      const h = term.offsetHeight;
      if (h <= room || size <= MIN) break;
      size = Math.max(MIN, (size * room) / h - 0.1);
    }
  }
  let queued = false;
  window.addEventListener("resize", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fit(); });
  });
  document.fonts?.ready.then(fit);
  fit();
})();

/* =========================================================
   TECH STACK: endless belts. Copy each row's chips until one set is wider than
   the row, then double it so translateX(-50%) loops without a seam.
   ========================================================= */
(function initBelts() {
  if (reducedMotion.matches) return;
  document.querySelectorAll(".belt").forEach((belt) => {
    const track = belt.querySelector(".belt-track");
    const win = belt.querySelector(".belt-window");
    const originals = [...track.children];
    const copy = () => originals.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      track.appendChild(c);
    });
    let guard = 0;
    while (track.scrollWidth < win.clientWidth + 40 && guard++ < 12) copy();
    const set = [...track.children];
    set.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      track.appendChild(c);
    });
    // same speed for every row (about 45px a second)
    belt.style.setProperty("--dur", `${(track.scrollWidth / 2 / 45).toFixed(1)}s`);
    belt.classList.add("is-looping");
  });
})();

/* =========================================================
   WHO I AM: a little ASCII scene at the bottom right of the terminal: a small
   house with a smoking chimney, a golden ginkgo tree shedding
   petals that pile up (and slowly clear), and rocks. About 9 frames a second,
   only while the terminal is on screen.
   ========================================================= */
(function initGinkgo() {
  const pre = document.querySelector(".ginkgo");
  if (!pre) return;
  const W = 40, H = 10, GROUND = H - 1, CX = 19.5; // CX: canopy centre column
  const LEAF = ["@", "%", "&", "*", "#"];
  const FALL = ["*", ",", "'", "`", "."];
  const rand = (n) => Math.floor(Math.random() * n);
  const tone = () => `l${1 + rand(4)}`;

  const canopy = [];
  for (let y = 0; y <= 4; y++) for (let x = 0; x < W; x++) {
    const dx = (x - CX) / 9.2, dy = (y - 2.1) / 2.6;
    if (dx * dx + dy * dy <= 1 && !(y === 4 && Math.abs(x - CX) < 2)) canopy.push({ x, y, c: LEAF[rand(5)], t: tone() });
  }
  // fixed pieces: [row, column, text, class]
  const fixed = [
    // trunk
    [4, 18, "\\", "bark"], [4, 21, "/", "bark"], [5, 19, "\\", "bark"], [5, 20, "|", "bark"],
    [6, 20, "|", "bark"], [7, 20, "|", "bark"], [8, 19, "/", "bark"], [8, 20, "|", "bark"], [8, 21, "\\", "bark"],
    // house
    [4, 5, "_", "house"], [5, 3, "/\\|", "roof"], [6, 2, "/  \\", "roof"], [7, 1, "/____\\", "roof"],
    [8, 1, "|", "house"], [8, 2, "[]", "win"], [8, 4, "n", "house"], [8, 5, "|", "house"],
    // rocks and grass
    [7, 31, "__", "rock"], [8, 30, "(__)", "rock"], [8, 34, "_", "rock"], [8, 36, "o", "rock"],
    [8, 10, ",", "grass"], [8, 13, "'", "grass"], [8, 26, ",", "grass"], [8, 38, ".", "grass"],
  ];
  let falling = [];
  let smoke = [];
  const pile = new Map();

  const esc = (c) => c.replace(/&/g, "&amp;");
  function draw() {
    const grid = Array.from({ length: H }, () => Array(W).fill(" "));
    for (let x = 0; x < W; x++) grid[GROUND][x] = `<span class="soil">_</span>`;
    for (const [y, x, text, cls] of fixed) [...text].forEach((ch, i) => { grid[y][x + i] = `<span class="${cls}">${esc(ch)}</span>`; });
    for (const l of canopy) grid[l.y][l.x] = `<span class="${l.t}">${esc(l.c)}</span>`;
    for (const [x, p] of pile) grid[GROUND][x] = `<span class="${p.t}">${esc(p.c)}</span>`;
    for (const s of smoke) { const y = Math.round(s.y), x = Math.round(s.x); if (y >= 0 && x >= 0 && x < W && grid[y][x] === " ") grid[y][x] = `<span class="smoke">${s.c}</span>`; }
    for (const f of falling) {
      const x = Math.round(f.x), y = Math.round(f.y);
      if (y >= 0 && y < GROUND && x >= 0 && x < W) grid[y][x] = `<span class="${f.t}">${FALL[f.spin % FALL.length]}</span>`;
    }
    pre.innerHTML = grid.map((r) => r.join("")).join("\n");
  }

  function step() {
    for (let i = 0; i < 3; i++) { const l = canopy[rand(canopy.length)]; l.c = LEAF[rand(5)]; l.t = tone(); }
    if (falling.length < 6 && Math.random() < 0.4) {
      const from = canopy.filter((l) => l.y >= 3);
      const l = from[rand(from.length)];
      falling.push({ x: l.x, y: l.y + 1, x0: l.x, t: l.t, spin: rand(5), phase: Math.random() * 6.28, vy: 0.28 + Math.random() * 0.2 });
    }
    falling = falling.filter((f) => {
      f.y += f.vy;
      f.phase += 0.55;
      f.x = Math.max(0, Math.min(W - 1, f.x0 + Math.sin(f.phase) * 1.6 + (f.y - 4) * 0.35 * Math.sign(f.x0 - CX)));
      f.spin++;
      if (f.y >= GROUND) { pile.set(Math.round(f.x), { c: ["*", "&", ",", "%"][rand(4)], t: f.t, age: 0 }); return false; }
      return true;
    });
    for (const [x, p] of pile) if (++p.age > 90) pile.delete(x);
    // chimney smoke drifts up and right
    if (Math.random() < 0.3) smoke.push({ x: 5, y: 3, c: "~" });
    smoke = smoke.filter((s) => { s.y -= 0.35; s.x += 0.25; s.c = s.y < 1.5 ? "." : s.y < 2.5 ? "~" : "~"; return s.y > -0.5; });
    draw();
  }

  draw();
  if (reducedMotion.matches) return;
  let timer = 0;
  const io = new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(step, 110);
  });
  io.observe(pre);
})();

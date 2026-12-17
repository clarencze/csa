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
    tagline: "IoT platform for devices, automation rules and commands",
    short: "DakilaIoT",
    title: "DakilaIoT Control Center",
    desc: "An IoT platform for registering devices, tracking certificates, setting automation rules and sending commands. Built during my internship with a Django backend and a Vue.js and Tailwind CSS frontend. I implemented the REST APIs between the two, and the team used Docker for consistent development environments and Git for version control.",
    lang: ["Python", "Django", "Vue.js", "Tailwind CSS", "PostgreSQL", "Docker"],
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
const canHoverPreview = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function externalLink(className, text, href) {
  const a = el("a", className, text);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

// Floating screenshot that follows the pointer over a row (mouse only).
const previewEl = el("div", "project-preview");
previewEl.setAttribute("aria-hidden", "true");
const previewImg = el("img");
previewImg.alt = "";
previewEl.append(previewImg);
document.body.append(previewEl);

function movePreview(event) {
  previewEl.style.transform = `translate3d(${event.clientX + 28}px, ${event.clientY - 90}px, 0)`;
}

function metaValue(project, label) {
  return project.meta.find(([key]) => key === label)?.[1];
}

const projectRows = projects.map((project, index) => {
  const row = el("article", "project-row");
  row.id = `project-${project.slug}`;
  const panelId = `project-panel-${project.slug}`;

  // Collapsed row: number, title + one-line summary, date, toggle
  const head = el("button", "project-row-head");
  head.type = "button";
  head.setAttribute("aria-expanded", "false");
  head.setAttribute("aria-controls", panelId);
  const titleWrap = el("span", "row-title");
  titleWrap.append(el("span", "row-name", project.title), el("span", "row-tagline", project.tagline));
  const toggle = el("span", "row-toggle");
  toggle.setAttribute("aria-hidden", "true");
  head.append(
    el("span", "row-index", pad(index + 1)),
    titleWrap,
    el("span", "row-meta", metaValue(project, "Date") || metaValue(project, "Platform") || ""),
    toggle
  );

  // Expanded panel: description, details, tech, links and a screenshot
  const panel = el("div", "project-panel");
  panel.id = panelId;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", project.title);
  panel.inert = true;
  const inner = el("div", "project-panel-inner");
  const grid = el("div", "project-panel-grid");

  const info = el("div", "panel-info");
  const meta = el("dl", "panel-meta");
  project.meta.forEach(([label, value]) => {
    const item = el("div");
    item.append(el("dt", "", label), el("dd", "", value));
    meta.append(item);
  });
  const links = el("div", "panel-links");
  if (project.live) links.append(externalLink("btn btn-primary btn-sm", "Live demo ↗", project.live));
  if (project.github) links.append(externalLink("btn btn-sm", "Source ↗", project.github));
  info.append(
    el("p", "panel-desc", project.desc),
    meta,
    el("p", "panel-tags", project.lang.join("  ·  "))
  );
  if (links.children.length) info.append(links);

  const count = project.images.length;
  const shot = el("button", "panel-shot");
  shot.type = "button";
  shot.setAttribute("aria-label", `Open ${count} screenshot${count > 1 ? "s" : ""} of ${project.title}`);
  const img = el("img");
  img.src = project.images[0].src;
  img.alt = `${project.title}: ${project.images[0].label}`;
  img.loading = "lazy";
  img.decoding = "async";
  img.addEventListener("error", () => shot.classList.add("is-broken"));
  shot.append(img, el("span", "panel-shot-count", `⧉ ${count} ${count > 1 ? "screens" : "screen"}`));
  shot.addEventListener("click", () => {
    if (!shot.classList.contains("is-broken")) openLightbox(index, 0);
  });

  // Previous / next navigation between projects
  const nav = el("div", "panel-nav");
  const prev = el("button", "panel-nav-btn", "← Previous");
  prev.type = "button";
  const counter = el("span", "panel-nav-count", `${pad(index + 1)} / ${pad(projects.length)}`);
  const next = el("button", "panel-nav-btn", "Next project →");
  next.type = "button";
  prev.addEventListener("click", () => goToProject(index - 1, -1));
  next.addEventListener("click", () => goToProject(index + 1, 1));
  nav.append(prev, counter, next);

  grid.append(info, shot);
  inner.append(grid, nav);
  panel.append(inner);
  row.append(head, panel);
  projectListEl.append(row);

  head.addEventListener("click", () => {
    if (row.classList.contains("is-open")) {
      setRowOpen(row, false);
      return;
    }
    const current = projectRows.findIndex((r) => r.classList.contains("is-open"));
    switchTo(index, current === -1 || index > current ? 1 : -1, false);
  });

  if (canHoverPreview) {
    head.addEventListener("pointerenter", (event) => {
      if (row.classList.contains("is-open")) return;
      previewImg.src = project.images[0].src;
      movePreview(event);
      previewEl.classList.add("is-visible");
    });
    head.addEventListener("pointermove", movePreview);
    head.addEventListener("pointerleave", () => previewEl.classList.remove("is-visible"));
  }
  return row;
});

// One project open at a time. `dir` (1 forward, -1 back) sets which side content slides from.
function setRowOpen(row, open, dir = 1) {
  projectRows.forEach((other) => {
    const isThis = other === row;
    const shouldOpen = isThis && open;
    if (shouldOpen) other.style.setProperty("--dir", dir);
    other.classList.toggle("is-open", shouldOpen);
    other.classList.remove("is-leaving");
    other.querySelector(".project-row-head").setAttribute("aria-expanded", String(shouldOpen));
    other.querySelector(".project-panel").inert = !shouldOpen;
  });
  if (open) previewEl.classList.remove("is-visible");
}

// Slide the open project out, then open the target with its content sliding in.
let switching = false;
function switchTo(targetIndex, dir, scroll) {
  if (switching) return;
  const target = projectRows[targetIndex];
  const current = projectRows.find((r) => r.classList.contains("is-open"));
  const open = () => {
    setRowOpen(target, true, dir);
    if (scroll) {
      // Wait for the previous panel to finish collapsing, or the target shifts mid-scroll.
      setTimeout(() => target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" }), reducedMotion.matches ? 0 : 480);
    }
    switching = false;
  };
  switching = true;
  if (!current || current === target || reducedMotion.matches) {
    open();
    return;
  }
  current.style.setProperty("--dir", dir);
  current.classList.add("is-leaving");
  setTimeout(open, 260);
}

function goToProject(index, dir) {
  const count = projectRows.length;
  switchTo((index + count) % count, dir, true);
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
    if (reducedMotion.matches || !hero) return;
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
  const lists = [...document.querySelectorAll(".stack-list, .project-list")];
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
   TERMINAL INTRO
   ========================================================= */
async function runTerminal() {
  const lines = [...document.querySelectorAll("#terminal-body .t-line")];
  if (reducedMotion.matches) {
    lines.forEach((line) => line.classList.add("is-shown"));
    return;
  }

  const typed = lines.map((line) => {
    const cmd = line.querySelector(".t-cmd");
    if (cmd) {
      cmd.dataset.text = cmd.textContent;
      cmd.textContent = "";
    }
    return cmd;
  });

  await wait(500);
  for (let i = 0; i < lines.length; i += 1) {
    const cmd = typed[i];
    lines[i].classList.add("is-shown");
    if (cmd) {
      cmd.classList.add("is-typing");
      for (const char of cmd.dataset.text) {
        cmd.textContent += char;
        await wait(38 + Math.random() * 55);
      }
      await wait(260);
      cmd.classList.remove("is-typing");
    } else {
      await wait(110);
    }
  }
}
bootDone.then(runTerminal);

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
   THEME (circle reveal from the toggle button)
   ========================================================= */
const themeToggleBtn = document.getElementById("theme-toggle");
const themeText = document.getElementById("mode-text");

function applyTheme(isDark) {
  htmlEl.classList.toggle("dark", isDark);
  localStorage.theme = isDark ? "dark" : "light";
  themeText.textContent = isDark ? "Light" : "Dark";
  themeToggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

function toggleTheme(origin = themeToggleBtn) {
  const toDark = !htmlEl.classList.contains("dark");
  if (!document.startViewTransition || reducedMotion.matches) {
    applyTheme(toDark);
    return;
  }

  // To dark: the dark page wraps outward from the button.
  // To light: the dark page unwraps toward the top-right corner, so the
  // light page sweeps in from the bottom-left.
  let x;
  let y;
  if (toDark) {
    const rect = origin.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  } else {
    x = window.innerWidth;
    y = 0;
  }
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const small = `circle(0px at ${x}px ${y}px)`;
  const full = `circle(${radius}px at ${x}px ${y}px)`;
  htmlEl.classList.toggle("theme-unwrap", !toDark);

  const transition = document.startViewTransition(() => applyTheme(toDark));
  transition.ready.then(() => {
    htmlEl.animate(
      { clipPath: toDark ? [small, full] : [full, small] },
      {
        duration: 560,
        easing: toDark ? "cubic-bezier(.2, .7, .2, 1)" : "cubic-bezier(.6, 0, .8, .3)",
        pseudoElement: toDark ? "::view-transition-new(root)" : "::view-transition-old(root)",
      }
    );
  });
  transition.finished.finally(() => htmlEl.classList.remove("theme-unwrap"));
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
  if (target.classList.contains("project-row")) {
    setRowOpen(target, true);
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

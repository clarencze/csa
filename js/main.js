/* =========================================================
   SHARED
   ========================================================= */
// Set in <head>: the visitor's own choice, else the system setting.
const reducedMotion = { matches: document.documentElement.classList.contains("reduce-motion") };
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
  { // the general view before the projects: a museum hall with one exhibit per project
    overview: true,
    slug: "overview",
    tagline: "All of it at a glance",
    short: "Overview",
    title: "Overview",
    desc: "",
    did: [],
    lang: [],
    meta: [],
    images: [],
  },
  {
    slug: "rolled",
    glow: "#FF6B57",
    ink: "#B3301C", // the same colour, dark enough for text in light mode
    tagline: "Camera roll recaps for iPhone, with AI on your own PC",
    short: "Rolled",
    title: "Rolled: Camera Roll Recaps",
    desc: "An iPhone app that turns your camera roll into recaps of your week, month, half year and year.",
    did: [
      "Built the app with React Native and Expo",
      "Connected it to a vision AI running on your own PC, so photos aren't uploaded to the internet",
      "Wrote automated tests that run on GitHub Actions",
    ],
    lang: ["JavaScript", "React Native", "Expo", "Ollama"],
    meta: [
      ["Role", "App Developer"],
      ["Date", "Dec 2026"],
      ["Platform", "iPhone, through Expo Go"],
      ["AI model", "Qwen3-VL, runs locally"],
    ],
    github: "https://github.com/clarencze/rolled-app",
    show: "phone", // tall screenshots on a ring of phones; looks best with four images
    images: [ // focus: the part shown when his monitor crops them wide (js/hero3d.js)
      { src: "assets/img/rolled-home.webp", label: "Your rolls", focus: "50% 12%" },
      { src: "assets/img/rolled-month.webp", label: "A month's recap", focus: "50% 45%" },
      { src: "assets/img/rolled-race.webp", label: "The fullest month", focus: "50% 45%" },
      { src: "assets/img/rolled-week.webp", label: "Picking a week", focus: "50% 60%" },
    ],
  },
  {
    slug: "resisorter",
    glow: "#3DDC97",
    ink: "#0B7548", // the same colour, dark enough for text in light mode
    tagline: "ESP32-CAM sorter with an on-device ML model",
    short: "ResiSorter",
    title: "ResiSorter: AI-Integrated Resistor Sorter",
    desc: "A team-built machine that uses an ESP32-CAM to identify resistors by value and condition, then sorts them into bins.",
    did: [
      "Collected and prepared the image datasets",
      "Trained the identification model with PyTorch, TensorFlow and Edge Impulse",
    ],
    lang: ["Python", "TensorFlow", "PyTorch", "Edge Impulse"],
    meta: [
      ["Role", "Machine Learning Developer"],
      ["Date", "Nov 2026"],
      ["Platform", "ESP32-CAM"],
      ["Model accuracy", "97.0% (int8, validation)"],
    ],
    show: "photo", // big photos; the others show on a laptop
    images: [
      { src: "assets/img/resisorter.webp", label: "Hardware build", focus: "50% 72%" },
      { src: "assets/img/resisorter-model.webp", label: "Model results in Edge Impulse", focus: "50% 0%" },
    ],
  },
  {
    slug: "iot-platform",
    glow: "#4F8BFF",
    ink: "#2459CC", // the same colour, dark enough for text in light mode
    tagline: "IoT platform for devices, automation rules and commands",
    short: "DakilaIoT",
    title: "DakilaIoT Control Center",
    desc: "An IoT platform for registering devices, tracking certificates, setting automation rules and sending commands.",
    did: [
      "Implemented the REST APIs between the Django backend and the Vue.js and Tailwind CSS frontend",
      "Tested each endpoint in Postman",
      "Worked with the team in Docker and Git",
    ],
    lang: ["Python", "Django", "Vue.js", "Tailwind CSS", "PostgreSQL", "Docker", "Postman"],
    meta: [
      ["Role", "Full-Stack Developer"],
      ["Date", "Aug 2026"],
      ["Platform", "Web application"],
      ["Context", "Internship, Dakila Soft"],
    ],
    images: [
      { src: "assets/img/iot-dashboard.webp", label: "Dashboard" },
      { src: "assets/img/iot-login.webp", label: "Sign-in page" },
    ],
  },
  {
    slug: "jewelry-finds",
    glow: "#E8B04B",
    ink: "#86590A", // the same colour, dark enough for text in light mode
    tagline: "Luxury jewelry marketplace, live on Vercel",
    short: "Jewelry Finds",
    title: "Jewelry Finds by CSA",
    desc: "A buy-and-sell marketplace for luxury jewelry, watches and accessories in the Philippines.",
    did: [
      "Built the Django REST API with PostgreSQL, and the React and Tailwind CSS frontend",
      "Developed the product grid, search, filters and seller control center",
      "Deployed it live on Vercel",
    ],
    lang: ["React", "Django", "PostgreSQL", "Tailwind CSS"],
    meta: [
      ["Role", "Full-Stack Developer"],
      ["Date", "Jul 2026"],
      ["Platform", "Web application"],
      ["Hosting", "Vercel"],
    ],
    live: "https://jewelry-finds.vercel.app/",
    stand: "laptop-dark", // which device it stands on in 3D (js/showroom3d.js)
    images: [
      { src: "assets/img/jewelry-home.webp", label: "Home page" },
      { src: "assets/img/jewelry-about.webp", label: "About section" },
      { src: "assets/img/jewelry-seller.webp", label: "Seller control center" },
    ],
  },
  {
    slug: "dsp-simulator",
    glow: "#A66BFF",
    ink: "#7437D1", // the same colour, dark enough for text in light mode
    tagline: "Real-time signal simulator for the desktop",
    short: "DSP App",
    title: "Digital Signal Processing Application",
    desc: "A desktop app that simulates signals in real time, covering Butterworth and Chebyshev filters, DFT/FFT, windowing, Z-transforms, and audio and image processing.",
    did: [
      "Built the data processing and analysis backend",
      "Maintained the frontend so the two worked together reliably",
    ],
    lang: ["Python", "Java", "PyQt6", "NumPy"],
    meta: [
      ["Role", "Backend Developer"],
      ["Date", "May 2026"],
      ["Platform", "Desktop application"],
      ["Interface", "Interactive GUI"],
    ],
    stand: "monitor",
    images: [
      { src: "assets/img/dsp-2.webp", label: "FFT and DFT spectrum" },
      { src: "assets/img/dsp-3.webp", label: "Windowing" },
      { src: "assets/img/dsp-4.webp", label: "Image processing" },
      { src: "assets/img/dsp.webp", label: "Title screen" },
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

// The laptop keyboard, drawn once and shared: 57 separate key elements per laptop made
// scrolling into this section stutter on integrated graphics.
let keyboardUrl = "";
function keyboardPicture() {
  if (keyboardUrl) return keyboardUrl;
  const c = document.createElement("canvas");
  c.width = 1200; c.height = 400;
  const g = c.getContext("2d");
  const rows = [ // key widths in key units
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
    [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8],
    [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3],
    [1, 1, 1, 1.3, 5.4, 1.3, 1, 1, 1],
  ];
  const gap = 11, rowH = (c.height - gap * (rows.length + 1)) / rows.length;
  g.fillStyle = "#15171d";
  rows.forEach((row, r) => {
    const unit = (c.width - gap * (row.length + 1)) / row.reduce((sum, w) => sum + w, 0);
    let x = gap;
    row.forEach((w) => {
      g.beginPath();
      g.roundRect ? g.roundRect(x, gap + r * (rowH + gap), w * unit, rowH, 9) : g.rect(x, gap + r * (rowH + gap), w * unit, rowH);
      g.fill();
      x += w * unit + gap;
    });
  });
  keyboardUrl = c.toDataURL();
  return keyboardUrl;
}

// Each project is an open "spread": details on the left, and on the right its screenshots
// on a 3D laptop (or, for hardware, as large photos).
const shotState = []; // per project: [open screenshot, how many times it was switched]
function overviewSpread(project, index) {
  const spread = el("article", "project-spread is-overview");
  spread.id = `project-${project.slug}`;
  shotState[index] = [0, 0];
  const real = projects.map((p, i) => [p, i]).filter(([p]) => !p.overview);

  // Framed pictures for when 3D isn't available; js/showroom3d.js builds the hall instead.
  const shots = el("div", "spread-shots is-group");
  shots.setAttribute("aria-hidden", "true");
  // The same choices for keyboards and screen readers: the hall itself shows only names
  const info = el("div", "spread-info overview-keys");
  info.append(el("h3", "", project.title));
  for (const [p, i] of real) {
    const pic = el("span", "group-pic"), frame = el("span", "group-frame"), img = el("img");
    Object.assign(img, { src: p.images[0].src, alt: "", loading: "lazy", decoding: "async" });
    if (p.images[0].focus) img.style.objectPosition = p.images[0].focus;
    frame.append(img);
    pic.append(frame, el("span", "group-name", p.short));
    pic.addEventListener("click", () => goToProject(i));
    shots.append(pic);

    const button = el("button", "", p.short);
    button.type = "button";
    button.dataset.project = i;
    button.addEventListener("click", () => goToProject(i));
    button.addEventListener("focus", () => pic.classList.add("is-near"));
    button.addEventListener("blur", () => pic.classList.remove("is-near"));
    info.append(button);
  }
  spread.append(shots, info);
  projectListEl.append(spread);
  return spread;
}

const projectRows = projects.map((project, index) => {
  if (project.overview) return overviewSpread(project, index);
  const spread = el("article", "project-spread");
  spread.id = `project-${project.slug}`;
  if (project.glow) spread.style.setProperty("--glow", project.glow);
  if (project.ink) spread.style.setProperty("--ink", project.ink);

  // A click shows the next image: photos go to the back of the stack, the laptop swaps its screen.
  // Only the "View screenshots" button opens the full-size viewer.
  const count = project.images.length;
  const show = project.show || "laptop";
  const onLaptop = show === "laptop";
  const shots = el("button", `spread-shots is-${show}`);
  shots.type = "button";
  let front = 0; // index of the image on top
  let shotHolder = shots;
  if (onLaptop) {
    const laptop = el("span", "laptop");
    laptop.setAttribute("aria-hidden", "true");
    const lid = el("span", "laptop-lid");
    shotHolder = el("span", "laptop-screen");
    lid.append(shotHolder);
    const deck = el("span", "laptop-deck");
    const keys = el("span", "laptop-keys");
    keys.style.backgroundImage = `url(${keyboardPicture()})`;
    deck.append(keys, el("span", "laptop-pad"));
    laptop.append(el("span", "laptop-shadow"), deck, el("span", "laptop-front"), lid);
    shots.append(laptop);
  }
  if (show === "phone") {
    shotHolder = el("span", "phones");
    shots.append(shotHolder);
  }
  const cards = project.images.map((image, i) => {
    const card = el("span", "shot");
    const img = el("img");
    img.src = image.src;
    img.alt = ""; // the button's label names the image on top
    img.loading = "lazy";
    img.decoding = "async";
    if (image.focus) img.style.objectPosition = image.focus;
    if (i === 0) img.addEventListener("error", () => shots.classList.add("is-broken"));
    card.append(img);
    shotHolder.append(card);
    return card;
  });
  const shotCount = el("span", "shot-count");
  shots.append(shotCount);
  let turns = 0; // phones: how many places the ring has turned (keeps counting, so it always turns the same way)
  const arrange = () => {
    if (show === "phone") cards.forEach((card, i) => card.style.setProperty("--a", `${((i - turns) * 360) / count}deg`));
    // data-pos: 0 = on top, 1 and 2 = fanned behind, 3+ = hidden until their turn
    cards.forEach((card, i) => { card.dataset.pos = Math.min(3, (i - front + count) % count); });
    const { label } = project.images[front];
    shotCount.textContent = `${label} · ${front + 1} / ${count}`;
    shots.setAttribute("aria-label", `${project.title}: ${label}, ${front + 1} of ${count}.${count > 1 ? " Show next image." : ""}`);
    shotState[index] = [front, turns]; // js/showroom3d.js shows the same picture in 3D
    projectListEl.dispatchEvent(new CustomEvent("shotchange", { bubbles: true, detail: { project: index, front, turns } }));
  };
  arrange();
  shots.addEventListener("click", () => {
    if (count < 2 || shots.classList.contains("is-broken")) return;
    const leaving = cards[front];
    const from = getComputedStyle(leaving).transform;
    front = (front + 1) % count;
    turns += 1;
    shots.classList.add("has-switched");
    arrange();
    if (reducedMotion.matches || show !== "photo") return; // the laptop's and phones' swaps are all CSS
    // The top card slides out to the side, then tucks in behind (the others move up via CSS).
    cards.forEach((card) => card.getAnimations().forEach((a) => a instanceof CSSTransition || a.cancel()));
    // Phones have no room beside the stack, so it only slides part of the way.
    const aside = `translate(${window.innerWidth < 900 ? 34 : 58}%, -3%) rotate(9deg) scale(.94)`;
    leaving.animate([
      { transform: from, zIndex: 5, opacity: 1, filter: "brightness(1)", easing: "cubic-bezier(.3, .7, .4, 1)" },
      { transform: aside, zIndex: 5, opacity: 1, filter: "brightness(1)", offset: 0.45 },
      { transform: aside, zIndex: 0, opacity: 1, filter: "brightness(1)", offset: 0.45, easing: "cubic-bezier(.4, 0, .2, 1)" },
      { zIndex: 0 },
    ], { duration: 640 });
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
  viewBtn.addEventListener("click", () => openLightbox(index, front));
  links.append(viewBtn);

  // One line on what it is, then what I did
  const about = el("div", "spread-desc");
  const did = el("ul", "spread-did");
  did.setAttribute("aria-label", "What I did");
  project.did.forEach((point) => did.append(el("li", "", point)));
  about.append(el("p", "", project.desc), did);

  info.append(
    kicker,
    el("h3", "spread-title", project.title),
    about,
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
  if (project.ink) tab.style.setProperty("--ink", project.ink);
  tab.append(el("span", "project-tab-name", project.short));
  tab.addEventListener("click", () => goToProject(i));
  tabsEl.append(tab);
  return tab;
});
projectNav.append(prevBtn, tabsEl, nextBtn);
projectListEl.after(projectNav);

// Each project lights the whole section in its colour; switching fades one into the next.
const washEl = el("div", "project-wash");
washEl.setAttribute("aria-hidden", "true");
const washes = projects.map((project) => {
  const wash = el("i");
  wash.style.setProperty("--glow", project.glow || "var(--accent)");
  washEl.append(wash);
  return wash;
});
document.getElementById("projects").prepend(washEl);

let activeProject = 0;
let stageSeen = false;
let swapTimer;

function showProject(index, instant = false) {
  const count = projectRows.length;
  index = (index + count) % count;
  const from = index < activeProject ? -1 : 1; // the side the new project comes in from
  const previous = projectRows[activeProject];
  const target = projectRows[index];
  activeProject = index;

  projectTabs.forEach((tab, i) => {
    tab.classList.toggle("is-active", i === index);
    tab.setAttribute("aria-current", i === index ? "true" : "false");
  });
  // Phones: keep the open project's name in view when the row of names slides
  const openTab = projectTabs[index];
  tabsEl.scrollTo({ left: openTab.offsetLeft - tabsEl.offsetLeft - (tabsEl.clientWidth - openTab.offsetWidth) / 2, behavior: instant || reducedMotion.matches ? "instant" : "smooth" });

  washes.forEach((wash, i) => wash.classList.toggle("is-on", i === index));
  projectsSection.classList.toggle("is-hall", !!projects[index].overview);
  projectListEl.dispatchEvent(new CustomEvent("projectchange", { bubbles: true }));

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
  // The old one leaves one way, then the new one follows from the other side.
  previous.style.setProperty("--from", -from);
  target.style.setProperty("--from", from);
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
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goToProject(activeProject + (dx < 0 ? 1 : -1));
});
projectListEl.addEventListener("pointercancel", () => { swipeStart = null; });

/* Desktop: the section pins in place and each screen of scrolling moves one project.
   Invisible snap points (one per project) make each step settle cleanly. */
const pinQuery = window.matchMedia("(min-width: 900px) and (min-height: 540px)");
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
    // Switched from further down (swipe while reading): bring the new project's top into view
    const top = projectNav.getBoundingClientRect().top - topbarHeight() - 12;
    if (top < 0) window.scrollBy({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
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
const pagedQuery = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px) and (min-height: 540px)");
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

/* The hero's "View projects" button: a ride instead of a jump. From the top it plays the
   desk intro (js/hero3d.js) into the monitor, then travels down through Who I am and How I
   work, easing off as each one passes, and stops at the first project. Scrolling, a tap or
   a key takes over at any point. */
// Where the page rests when it shows a section
function restAt(node) {
  const bar = topbarHeight(), top = node.getBoundingClientRect().top + window.scrollY, h = node.offsetHeight, avail = window.innerHeight - bar;
  if (node === projectsSection && projectsPinned()) return top;
  return h <= avail ? top - bar - (avail - h) / 2 : top - bar;
}
function rideTo(section) {
  const root = document.documentElement;
  const from = window.scrollY;
  const between = [...document.querySelectorAll("main > section")].map((node) => [node, restAt(node)]).filter(([node, y]) => node !== section && y > from + 200 && y < restAt(section) - 200).map(([, y]) => y);
  const stops = [from, ...between, restAt(section)].map(Math.round);
  const legs = stops.length - 1;
  cancelAnimationFrame(glideFrame);
  root.style.scrollBehavior = "auto";
  root.style.scrollSnapType = "none";
  gliding = true;
  glideTarget = stops.at(-1);
  const began = performance.now(), duration = 1000 * legs + 250;
  const takeOver = ["touchstart", "pointerdown", "keydown", "wheel"];
  const end = () => {
    cancelAnimationFrame(glideFrame);
    takeOver.forEach((type) => window.removeEventListener(type, end, true));
    root.style.scrollBehavior = "";
    root.style.scrollSnapType = "";
    root.classList.remove("riding");
    if (gliding && glideTarget === stops.at(-1)) gliding = false;
  };
  const step = (now) => {
    const t = Math.min(1, (now - began) / duration) * legs;
    const leg = Math.min(legs - 1, Math.floor(t)), k = t - leg;
    const eased = k - (0.94 * Math.sin(2 * Math.PI * k)) / (2 * Math.PI); // slow at both ends of every leg
    window.scrollTo(0, stops[leg] + (stops[leg + 1] - stops[leg]) * eased);
    if (t < legs) glideFrame = requestAnimationFrame(step);
    else end();
  };
  takeOver.forEach((type) => window.addEventListener(type, end, { capture: true, passive: true }));
  glideFrame = requestAnimationFrame(step);
}
const viewProjects = document.querySelector('.hero .btn[href="#projects"]');
["pointerenter", "focus", "touchstart"].forEach((type) => viewProjects?.addEventListener(type, () => {
  if (!reducedMotion.matches) window.heroIntro?.prepare();
}, { passive: true }));
viewProjects?.addEventListener("click", async (event) => {
  if (reducedMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (window.heroIntro?.busy) return;
  htmlEl.classList.add("riding"); // heavy background work waits for this to go
  hideBar();
  // From the top: fly into his screen, which opens the projects. From anywhere else: ride the page.
  const flewIn = await window.heroIntro?.play(1.25, Math.round(restAt(projectsSection)));
  history.pushState(null, "", "#projects");
  if (flewIn) htmlEl.classList.remove("riding");
  else rideTo(projectsSection);
});

showProject(0, true);
updatePin();

// The 3D showroom (js/showroom3d.js) draws the devices; which project and screenshot is open stays here.
window.projectStage = {
  section: projectsSection,
  list: projectListEl,
  rows: projectRows,
  projects,
  current: () => activeProject,
  front: (i) => shotState[i][0],
  shown: (i) => shotState[i],
  open: goToProject,
};

// Once the page has settled, load and decode the project screenshots one at a time,
// so arriving at a project doesn't stall the scroll.
window.addEventListener("load", () => bootDone.then(() => setTimeout(async () => {
  for (const img of projectListEl.querySelectorAll("img")) {
    while (htmlEl.classList.contains("riding")) await wait(200); // not in the middle of the ride
    img.loading = "eager";
    try { await img.decode(); } catch { /* a missing image shows its own fallback */ }
  }
}, 1500)));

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
      if (!button.hasAttribute("aria-disabled")) status.textContent = "";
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
let moveLens = () => {}; // initSectionBar: slides the highlight to the current section
const statusSectionEl = document.getElementById("status-section");
const statusClockEl = document.getElementById("status-clock");

function setActiveSection(id) {
  const place = id === "process" ? "about" : id; // "How I work" has no button of its own, it belongs to About
  navLinks.forEach((link) => {
    link.setAttribute("aria-current", link.getAttribute("href") === `#${place}` ? "true" : "false");
  });
  moveLens();
  htmlEl.dataset.mood = id; // css/style.css: each section has its own background light
  const file = document.getElementById(id)?.dataset.file;
  if (file) statusSectionEl.textContent = file;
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
   SECTION BAR: a glass lens marks the current section. The bar slides away while you
   scroll down and only returns once the page has really come to rest, so slow scrolling
   never makes it blink. Scrolling up brings it back straight away.
   ========================================================= */
let hideBar = () => {};
(function initSectionBar() {
  const bar = document.getElementById("dock");
  if (!bar) return;
  const lens = bar.querySelector(".dock-lens");
  const links = [...bar.querySelectorAll(".nav-link")];

  let marked = null;
  moveLens = () => {
    const link = links.find((item) => item.getAttribute("aria-current") === "true");
    lens.classList.toggle("is-on", !!link);
    if (link) {
      const jump = !marked || link === marked; // appearing or resizing: no slide
      if (jump) lens.style.transition = "opacity .25s";
      lens.style.width = `${link.offsetWidth}px`;
      lens.style.transform = `translateX(${link.offsetLeft}px)`;
      if (jump) { void lens.offsetWidth; lens.style.transition = ""; }
      else if (!reducedMotion.matches) lens.animate([{ scale: "1 1" }, { scale: "1.08 .88", offset: 0.35 }, { scale: "1 1" }], { duration: 480, easing: "ease-out" });
    }
    marked = link || null;
  };
  moveLens();
  new ResizeObserver(() => moveLens()).observe(bar);

  const REST = 1100; // ms without any movement before it counts as stopped
  const DOWN = 8;    // px down before it hides
  const UP = 24;     // px up before it returns
  let away = false, timer = 0, movedAt = 0, touching = false, own = false;
  const place = () => Math.min(Math.max(0, window.scrollY), document.documentElement.scrollHeight - window.innerHeight); // without the rubber band
  let turn = place(), last = turn; // where the current direction began

  const show = () => { away = false; bar.classList.remove("is-away"); };
  const moving = () => touching || gliding || window.heroIntro?.busy || htmlEl.classList.contains("riding");
  function rest() {
    const now = performance.now();
    if (moving()) movedAt = now;
    const left = movedAt + REST - now;
    if (left > 0) { timer = setTimeout(rest, moving() ? 120 : left); return; } // a finger or a glide is watched closely
    timer = 0;
    own = false;
    turn = last = place();
    show();
  }
  const moved = () => { movedAt = performance.now(); if (!timer) timer = setTimeout(rest, REST); };
  hideBar = () => {
    moved();
    if (away || own || bar.querySelector(":focus-visible")) return;
    away = true;
    bar.classList.add("is-away");
  };

  window.addEventListener("scroll", () => {
    const y = place();
    if (y === last) return;
    if ((y > last) !== (last > turn)) turn = last; // changed direction
    last = y;
    moved();
    if (y - turn > DOWN) hideBar();
    else if (away && turn - y > UP) show();
  }, { passive: true });
  window.addEventListener("wheel", (event) => {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || document.querySelector("dialog[open]")) return;
    own = false;
    if (away) moved();
    // The desk intro starts before the page itself moves
    if (event.deltaY > 0 && window.heroIntro?.busy) hideBar();
  }, { passive: true });
  const touch = (event) => { touching = event.touches.length > 0; if (away) moved(); };
  // The end is heard on the touched element itself: if it is redrawn under the finger (the
  // typing terminal), the event no longer reaches the window
  window.addEventListener("touchstart", (event) => {
    touch(event);
    ["touchend", "touchcancel"].forEach((type) => event.target.addEventListener(type, touch, { passive: true, once: true }));
  }, { passive: true });

  // Picking a section from the bar keeps it in view for the trip; so does reaching it with Tab
  bar.addEventListener("click", (event) => { if (event.target.closest("a")) { own = true; moved(); } });
  bar.addEventListener("focusin", () => { if (bar.querySelector(":focus-visible")) show(); });
})();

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
   ANIMATIONS ON / OFF
   Many Windows laptops ship with animation effects off, which browsers report as
   "reduce motion". The site respects that, but offers a one-click override.
   ========================================================= */
function setMotion(on) {
  try { localStorage.motion = on ? "on" : "off"; } catch (e) { /* private mode */ }
  location.reload(); // every effect is wired up once at load
}

(function initMotionPrompt() {
  let choice = null;
  try { choice = localStorage.motion; } catch (e) { /* private mode */ }
  if (!reducedMotion.matches || choice) return;
  const pill = el("div", "motion-pill");
  pill.setAttribute("role", "status");
  const turnOn = el("button", "motion-pill-on", "Turn on");
  const keepOff = el("button", "motion-pill-off", "Keep off");
  turnOn.type = keepOff.type = "button";
  turnOn.addEventListener("click", () => setMotion(true));
  keepOff.addEventListener("click", () => {
    try { localStorage.motion = "off"; } catch (e) { /* private mode */ }
    pill.remove();
  });
  pill.append(el("span", "", "Your system has animations off."), turnOn, keepOff);
  bootDone.then(() => document.body.append(pill));
})();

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
  const isProject = target.classList.contains("project-spread");
  // On phones only the open project is laid out, so scroll to the section instead
  const scrollEl = isProject && !projectsPinned() ? projectsSection : target;
  scrollEl.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
  if (isProject) {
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
  ...[...document.querySelectorAll("main > section[data-file]")].map((section) => ({
    group: "Sections",
    kind: "section",
    label: section.dataset.file,
    hint: `#${section.id}`,
    run: () => scrollToTarget(`#${section.id}`),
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
  { group: "Links", kind: "link", label: "Send an email", hint: "mail", run: () => { if (mailLink) window.location.href = mailLink.href; } },
  { group: "Links", kind: "link", label: "Résumé (PDF)", hint: "pdf", run: () => openUrl("assets/Clarence_Aquino_Resume.pdf") },
  { group: "Actions", kind: "action", label: "Toggle light / dark theme", hint: "theme", run: () => toggleTheme() },
  { group: "Actions", kind: "action", label: reducedMotion.matches ? "Turn animations on" : "Turn animations off", hint: "motion", run: () => setMotion(reducedMotion.matches) },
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
   HOW I WORK: one window goes from a conversation to a page people can open. It plays once when the
   section comes into view and stops on the finished page; picking a step takes over.
   ========================================================= */
(function initMake() {
  const make = document.querySelector(".make");
  if (!make) return;
  const steps = [...make.querySelectorAll(".make-steps li")];
  const buttons = steps.map((step) => step.querySelector("button"));
  const last = steps.length - 1;
  const stay = [4200, 3400, 4400]; // how long each step shows before the next one
  let stage = 0, timer = 0, done = false;

  function show(index) {
    stage = index;
    make.dataset.stage = index;
    steps.forEach((step, i) => step.classList.toggle("is-now", i === index));
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  }
  function stop() {
    clearTimeout(timer);
    make.classList.remove("is-playing");
  }
  function play() {
    clearTimeout(timer);
    if (stage >= last) { done = true; stop(); return; }
    make.style.setProperty("--stay", `${stay[stage]}ms`);
    make.classList.add("is-playing");
    timer = setTimeout(() => { show(stage + 1); play(); }, stay[stage]);
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => { done = true; stop(); show(i); }));

  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    make.classList.add("is-on");
    show(last); // no playing: the finished page, and each step on request
    return;
  }
  show(0);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) make.classList.add("is-on");
    if (done) return;
    if (entry.isIntersecting) play(); else stop();
  }, { threshold: 0.45 }).observe(make);
})();

/* =========================================================
   FOOTER: the big RENZ is a neon sign. It flickers on when you reach it, and each letter
   lights up as the pointer (or a tap) touches it, then cools down.
   ========================================================= */
let powerSign = () => {}; // the plug in the contact section switches the sign on for good
(function initNeon() {
  const sign = document.querySelector(".footer-wordmark");
  const word = sign?.querySelector("span");
  if (!word) return;
  const letters = [...word.textContent].map((char, i) => {
    const letter = el("b", "neon", char);
    letter.dataset.letter = char;
    letter.style.setProperty("--i", i);
    return letter;
  });
  word.replaceChildren(...letters);
  // No power, no light: the letters only answer the pointer once the plug is in
  const flicker = (letter) => {
    if (!letter.classList.contains("is-on") || reducedMotion.matches) return;
    letter.animate([{ opacity: 1 }, { opacity: 0.2, offset: 0.2 }, { opacity: 0.8, offset: 0.4 }, { opacity: 0.35, offset: 0.55 }, { opacity: 1 }], { duration: 420, pseudoElement: "::after" });
  };
  letters.forEach((letter) => {
    letter.addEventListener("pointerenter", () => flicker(letter));
    letter.addEventListener("pointerdown", () => flicker(letter));
  });
  let onScreen = false, powered = false, ignite = [];
  const switchOn = (wait) => {
    ignite.forEach(clearTimeout);
    ignite = letters.map((letter, i) => setTimeout(() => letter.classList.add("is-on"), wait + i * 220));
  };
  powerSign = (on, wait = 0) => {
    powered = on;
    ignite.forEach(clearTimeout);
    if (!on) letters.forEach((letter) => letter.classList.remove("is-on"));
    else if (onScreen) switchOn(wait);
  };
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && powered) switchOn(250);
  }, { threshold: 0.5 }).observe(word);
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
  // Phones and tablets scroll on their own thread, so moving How I work from here would lag
  // behind the finger and shake. There the sheet simply slides over it (CSS sets --cover).
  const small = window.matchMedia("(max-width: 899px)");
  function update() {
    frame = 0;
    if (small.matches) {
      [inner, projectsEl].forEach((node) => node.style.removeProperty("--cover"));
      inner.style.translate = "";
      return;
    }
    const end = projectsEl.getBoundingClientRect().top + window.scrollY;
    // 120px of slack past the stop: browsers (Safari especially) can settle a few dozen px off it,
    // and that must not start the blur.
    const start = Math.max(restY(), end - window.innerHeight) + 120;
    const past = window.scrollY - start;
    const p = end - start > 40 ? Math.min(1, Math.max(0, past / (end - start))) : 0;
    [inner, projectsEl].forEach((node) => node.style.setProperty("--cover", p.toFixed(3)));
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
   TECH STACK: the keyboard. Keys press on hover, tap or by typing on a real keyboard, and
   the little screen says where each tool was used (worked out from the project list above).
   "Remove keycaps" pops them all off. Then any keycap can go on any switch, or be left
   anywhere, by dragging, or by picking one (tap / Enter) and then choosing a spot.
   js/keyboard3d.js draws it all in 3D (`view`); without WebGL the HTML keyboard is shown.
   ========================================================= */
(function initKeyboard() {
  const stage = document.querySelector(".kbd-stage");
  if (!stage) return;
  const kbd = stage.querySelector(".kbd");
  const plate = stage.querySelector(".kbd-plate");
  const list = stage.querySelector(".kbd-keys");
  const lightBar = stage.querySelector(".kbd-light");
  const screen = stage.querySelector(".kbd-screen");
  const [screenName, screenInfo] = screen.children;
  let view = null; // the 3D version, once js/keyboard3d.js is ready
  const status = document.getElementById("kbd-status");
  const removeBtn = document.getElementById("kbd-remove");
  const resetBtn = document.getElementById("kbd-reset");

  const usedIn = (name) => {
    const word = new RegExp(`(^|[^\\w+])${name.replace(/[.+]/g, "\\$&")}s?($|[^\\w+])`);
    return projects.filter((p) => p.lang.includes(name)
      || (name !== "CSS" && word.test([p.desc, ...p.did, ...p.meta.map((m) => m[1])].join(" | ")))).map((p) => p.short);
  };
  const join = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

  const keys = [...list.children].map((slot, i) => {
    const button = slot.firstElementChild;
    const name = button.querySelector(".key-name").textContent;
    const used = usedIn(name);
    const info = button.dataset.layer + (used.length ? ` · used in ${join(used)}` : "");
    button.setAttribute("aria-label", `${name}. ${info.replace(" · ", ", ")}`);
    return { i, slot, button, name, info, at: i }; // at: switch number, or { x, y, r } when loose
  });

  // The switches under the caps
  const socketsEl = el("div", "kbd-sockets");
  const sockets = keys.map((_, i) => {
    const socket = el("button", "kbd-socket");
    socket.type = "button";
    socket.addEventListener("click", () => { if (picked) placeOn(picked, i); });
    socketsEl.append(socket);
    return socket;
  });
  socketsEl.inert = true;
  list.before(socketsEl);
  const labelSockets = () => sockets.forEach((socket, i) => {
    const on = keys.find((key) => key.at === i);
    socket.setAttribute("aria-label", `Switch ${i + 1}, ${on ? on.name : "empty"}`);
    socket.tabIndex = on ? -1 : 0;
  });

  /* ---------- pressing ---------- */
  const idleText = () => (loose ? ["Keycaps off", finePointer ? "Drag them onto any switch, or leave them anywhere" : "Drag one, or tap it and then tap a spot"] : ["28 tools", "Press a key to see where I used it"]);
  const show = (key) => {
    const [title, info] = key ? [key.name, key.info] : idleText();
    say(title, info, key);
  };
  function say(title, info, key) {
    screenName.textContent = title;
    screenInfo.textContent = info;
    view?.screen(title, info, key);
  }
  const mark = (key, down, lit) => {
    if (down !== undefined) { key.down = down; key.slot.classList.toggle("is-down", down); }
    if (lit !== undefined) { key.lit = lit; key.slot.classList.toggle("is-lit", lit); }
    view?.wake();
  };
  const timers = new Map();
  function press(key, ms = 160) {
    show(key);
    mark(key, true, true);
    (timers.get(key) || []).forEach(clearTimeout);
    timers.set(key, [
      setTimeout(() => mark(key, false), ms),
      setTimeout(() => mark(key, undefined, false), ms + 700),
    ]);
  }
  function hold(key, on) {
    if (on) { show(key); (timers.get(key) || []).forEach(clearTimeout); }
    mark(key, on, on);
  }
  function wave() {
    if (reducedMotion.matches) return;
    if (view) { view.wave(); return; }
    lightBar.classList.remove("is-sweeping");
    void lightBar.offsetWidth;
    lightBar.classList.add("is-sweeping");
    const width = plate.offsetWidth || 1;
    keys.forEach((key) => {
      if (typeof key.at !== "number") return;
      const x = sockets[key.at].offsetLeft / width;
      setTimeout(() => { key.slot.classList.add("is-down"); setTimeout(() => key.slot.classList.remove("is-down"), 150); }, 120 + x * 800);
    });
  }

  /* ---------- where each cap sits ---------- */
  let loose = false;   // the board is flat and caps can be moved
  let picked = null;
  let top = 10;        // the last one touched lies on top
  // Measured once and reused, because asking the browser again for every cap is slow.
  // Forgotten (geo = null) whenever the board changes size.
  let geo = null;
  const measure = () => {
    if (geo) return geo;
    const w = sockets[0].offsetWidth, h = sockets[0].offsetHeight;
    const ox = socketsEl.offsetLeft, oy = socketsEl.offsetTop;
    const l = -(kbd.offsetLeft + plate.offsetLeft), t = -(kbd.offsetTop + plate.offsetTop);
    geo = {
      w, h,
      spots: sockets.map((s) => ({ x: ox + s.offsetLeft, y: oy + s.offsetTop })),
      area: { l, t, r: l + stage.offsetWidth - w, b: t + stage.offsetHeight - h }, // where a loose cap may lie
      side: kbd.offsetLeft,                          // free space beside the board
      under: kbd.offsetHeight - (kbd.offsetTop + plate.offsetTop) + 24,
    };
    return geo;
  };
  const home = (i) => measure().spots[i];
  const size = measure;
  const area = () => measure().area;
  const point = (key) => {
    if (typeof key.at === "number") return { ...home(key.at), r: 0 };
    const a = area();
    return { x: a.l + (a.r - a.l) * key.at.x, y: a.t + (a.b - a.t) * key.at.y, r: key.at.r };
  };
  const toLoose = (x, y, r) => {
    const a = area();
    const part = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from || 1)));
    return { x: part(x, a.l, a.r), y: part(y, a.t, a.b), r };
  };
  function put(key, at) {
    if (view) { synced = false; queueMicrotask(syncView); return; } // once per change, however many caps moved
    at ??= point(key);
    const from = home(key.i);
    const still = at.x === from.x && at.y === from.y && !at.r;
    key.slot.style.transform = still ? "" : `translate(${at.x - from.x}px, ${at.y - from.y}px) rotate(${at.r || 0}deg)`;
    key.slot.classList.toggle("is-off", typeof key.at !== "number");
  }
  let synced = true;
  function syncView() { if (view && !synced) { synced = true; view.sync(); } }
  const custom = () => keys.some((key) => key.at !== key.i);
  function refresh() {
    labelSockets();
    removeBtn.hidden = loose;
    resetBtn.hidden = !loose && !custom();
    resetBtn.textContent = loose ? "Put them back" : "Reset layout";
  }
  function setLoose(on) {
    loose = on;
    stage.classList.toggle("is-loose", on);
    geo = null;
    socketsEl.inert = !on;
    if (!on) pick(null);
    refresh();
    show(null);
    view?.loosen();
  }
  // Every switch filled again: tip the keyboard back up so it can be typed on
  function settle() {
    refresh();
    if (keys.every((key) => typeof key.at === "number")) {
      setLoose(false);
      if (custom()) say("Your layout", "Nice. Now try typing on it");
      setTimeout(wave, 450);
    }
  }
  function pick(key) {
    picked?.slot.classList.remove("is-picked");
    picked = key;
    view?.wake();
    if (!key) return;
    key.slot.classList.add("is-picked");
    key.slot.style.zIndex = ++top;
    show(key);
    status.textContent = `${key.name} picked up. Choose a switch.`;
  }
  function placeOn(key, i) {
    const other = keys.find((k) => k.at === i && k !== key);
    if (other) { other.at = key.at; put(other); } // swap places
    key.at = i;
    const hadFocus = picked === key;
    pick(null);
    put(key);
    press(key);
    status.textContent = `${key.name} placed on switch ${i + 1}${other ? `, swapped with ${other.name}` : ""}.`;
    if (hadFocus) key.button.focus({ preventScroll: true });
    settle();
  }
  const placeLoose = (key, x, y) => placeAt(key, toLoose(x, y, Math.random() * 16 - 8));
  function placeAt(key, at) {
    key.at = at;
    pick(null);
    put(key);
    refresh();
  }

  removeBtn.addEventListener("click", () => {
    setLoose(true);
    if (view) {
      const spots = view.scatter();
      [...keys].sort(() => Math.random() - 0.5).forEach((key, n) => { key.at = spots[n]; put(key); });
      afterRemoving();
      return;
    }
    const { w, h } = size(), a = area();
    const { side, under } = measure();
    const beside = side > w * 1.6;
    const order = [...keys].sort(() => Math.random() - 0.5);
    // Loose rows with some wobble, so it looks tipped out but every name can still be read
    const wobble = (amount) => (Math.random() - 0.5) * amount;
    const piles = beside ? 2 : 1;
    const each = order.length / piles;
    const span = beside ? side - w * 0.1 : a.r - a.l + w;
    const cols = Math.max(1, Math.min(7, Math.floor(span / (w * 0.86))));
    const rows = Math.ceil(each / cols);
    const from = beside ? a.t : under;
    order.forEach((key, n) => {
      const pile = Math.floor(n / each), slot = n % each;
      const col = slot % cols, row = Math.floor(slot / cols);
      const across = cols > 1 ? (col / (cols - 1)) * (span - w) : 0;
      const x = (pile ? a.r - (span - w) : a.l) + across + wobble(w * 0.14);
      const y = from + ((a.b - from) * row) / Math.max(1, rows - 1) + wobble(h * 0.16);
      key.at = toLoose(x, y, wobble(22));
      key.slot.style.zIndex = top + order.length - n; // upper rows on top: names sit at the bottom of a cap
      key.slot.style.transitionDelay = `${n * 14}ms`;
      put(key);
    });
    top += order.length;
    setTimeout(() => keys.forEach((key) => { key.slot.style.transitionDelay = ""; }), 1000);
    afterRemoving();
  });
  function afterRemoving() {
    refresh();
    status.textContent = "All keycaps are off. Pick one, then choose a switch.";
    resetBtn.focus({ preventScroll: true });
  }
  resetBtn.addEventListener("click", () => {
    keys.forEach((key, n) => {
      key.at = key.i;
      key.slot.style.transitionDelay = `${n * 12}ms`;
      put(key);
    });
    setTimeout(() => keys.forEach((key) => { key.slot.style.transitionDelay = ""; key.slot.style.zIndex = ""; }), 950);
    setLoose(false);
    if (!view) setTimeout(wave, 800); // in 3D every cap already flashes as it lands
    status.textContent = "Keycaps are back in their original places.";
    removeBtn.focus({ preventScroll: true });
  });

  /* ---------- dragging and tapping ---------- */
  let drag = null;
  let justDragged = false;
  const nearest = (x, y) => {
    const { w, h } = size();
    let best = -1, bestD = 1;
    sockets.forEach((_, i) => {
      const s = home(i);
      const d = Math.hypot((x - s.x) / (w * 0.62), (y - s.y) / (h * 0.7));
      if (d < bestD) { best = i; bestD = d; }
    });
    return best;
  };
  keys.forEach((key) => {
    const { button, slot } = key;
    button.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !loose) hold(key, true); });
    button.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !drag) { hold(key, false); if (!picked) show(null); } });
    button.addEventListener("pointerdown", (e) => {
      if (e.button || drag) return;
      justDragged = false;
      // Fingers only drag once the caps are off, so swiping over the keyboard still scrolls the page
      if (!loose && e.pointerType !== "mouse") return;
      drag = { key, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, target: -1 };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener("pointermove", (e) => {
      if (!drag || drag.key !== key || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 7) return;
        drag.moved = true;
        hold(key, false);
        pick(null);
        drag.from = point(key);
        if (!loose) setLoose(true);
        show(key);
        slot.classList.add("is-held");
        slot.style.zIndex = ++top;
      }
      const a = area();
      drag.at = { x: Math.min(a.r, Math.max(a.l, drag.from.x + dx)), y: Math.min(a.b, Math.max(a.t, drag.from.y + dy)), r: 0 };
      put(key, drag.at);
      const target = nearest(drag.at.x, drag.at.y);
      if (target !== drag.target) {
        sockets[drag.target]?.classList.remove("is-target");
        sockets[target]?.classList.add("is-target");
        drag.target = target;
      }
    });
    const drop = (e) => {
      if (!drag || drag.key !== key || e.pointerId !== drag.id) return;
      const { moved, at, target } = drag;
      drag = null;
      if (!moved) return;
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 60);
      slot.classList.remove("is-held");
      sockets[target]?.classList.remove("is-target");
      if (target >= 0) placeOn(key, target);
      else placeLoose(key, at.x, at.y);
    };
    button.addEventListener("pointerup", drop);
    button.addEventListener("pointercancel", drop);
    button.addEventListener("click", (e) => {
      if (justDragged) return;
      if (!loose) { press(key); return; }
      if (picked === key) pick(null);
      else if (picked && typeof key.at === "number") placeOn(picked, key.at);
      else {
        pick(key);
        // Picked with Enter or Space: go straight to the first empty switch, Tab moves to the next
        if (!e.detail) sockets.find((socket) => !socket.tabIndex)?.focus({ preventScroll: true });
      }
    });
  });
  // With a cap picked up, a tap on an empty spot puts it down there
  stage.addEventListener("click", (e) => {
    if (view || !picked || e.target.closest("button")) return;
    const box = plate.getBoundingClientRect(), { w, h } = size();
    placeLoose(picked, e.clientX - box.left - w / 2, e.clientY - box.top - h / 2);
  });

  /* ---------- typing on a real keyboard ---------- */
  let onScreen = false, seen = false, lastLetter = "", turn = 0;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && picked) { picked.button.focus({ preventScroll: true }); pick(null); show(null); return; }
    if (!onScreen || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
    if (document.querySelector("dialog[open]") || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const letter = e.key.toLowerCase();
    const matches = keys.filter((key) => key.name[0].toLowerCase() === letter && typeof key.at === "number");
    if (!matches.length) return;
    turn = letter === lastLetter ? turn + 1 : 0; // P again: the next tool that starts with P
    lastLetter = letter;
    press(matches[turn % matches.length]);
  });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && !seen) { seen = true; if (view) view.enter(); else setTimeout(wave, 350); }
  }, { threshold: 0.4 }).observe(stage);
  // Paint the caps a screen early, so scrolling to them stays smooth
  new IntersectionObserver(([entry]) => stage.classList.toggle("is-near", entry.isIntersecting), { rootMargin: "100% 0px" }).observe(stage);
  new ResizeObserver(() => { geo = null; if (!drag && !view) keys.forEach((key) => put(key)); }).observe(stage);
  refresh();

  window.keyboardBoard = {
    stage, keys, sockets, press, hold, show, wave, pick, placeOn, placeAt, setLoose,
    get loose() { return loose; },
    get picked() { return picked; },
    attach(v) {
      keys.forEach((key) => { key.slot.style.transform = ""; });
      view = v;
      show(null);
    },
    detach() {
      view = null;
      geo = null;
      keys.forEach((key) => put(key));
    },
  };
})();

/* =========================================================
   CONTACT: the plug. Drag it (or click it) into the socket and power runs along the
   wires: "connect." lights up, then each link, then the RENZ sign in the footer.
   ========================================================= */
(function initPower() {
  const stage = document.querySelector(".power");
  if (!stage) return;
  const svg = stage.querySelector(".power-wires");
  const plug = stage.querySelector(".power-plug");
  const socket = stage.querySelector(".power-socket");
  const [lets, connect] = stage.querySelectorAll(".mask-inner");
  const linksEl = stage.querySelector(".contact-links");
  const tiles = [...stage.querySelectorAll(".contact-tile")];
  const sign = document.querySelector(".footer-wordmark");
  const NS = "http://www.w3.org/2000/svg";
  const path = (cls, parent = svg) => {
    const node = document.createElementNS(NS, "path");
    node.setAttribute("class", cls);
    parent.append(node);
    return node;
  };
  const wires = document.createElementNS(NS, "g");
  svg.append(wires);
  const cable = ["cable-edge", "cable", "cable-shine"].map((cls) => path(cls));
  plug.hidden = false;

  // Everything here runs on the plug: without power the buttons and links do nothing
  // except point at the cable.
  const powered = [...stage.querySelectorAll(".contact-actions .btn, .contact-tile")];
  const note = document.getElementById("copy-status");
  const asleep = "No power yet. Plug in the cable to use these.";
  function lock(locked) {
    stage.classList.toggle("is-locked", locked);
    powered.forEach((node) => {
      if (locked) node.setAttribute("aria-disabled", "true");
      else node.removeAttribute("aria-disabled");
    });
    if (locked) note.textContent = asleep;
    else if (note.textContent === asleep) note.textContent = "";
  }
  const refuse = (e) => {
    if (on || !e.target.closest(".contact-actions .btn, .contact-tile")) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "click") beg();
  };
  stage.addEventListener("click", refuse, true);
  stage.addEventListener("auxclick", refuse, true); // middle click opens links too
  stage.addEventListener("dragstart", (e) => { if (!on) e.preventDefault(); });
  // "Plug me in": the plug wiggles, scrolled into view first if it isn't (phones)
  function beg() {
    const box = plug.getBoundingClientRect();
    const hidden = box.top < 70 || box.bottom > window.innerHeight - 100;
    if (hidden) plug.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
    plug.classList.remove("is-begging");
    void plug.offsetWidth;
    setTimeout(() => plug.classList.add("is-begging"), hidden ? 450 : 0);
  }
  plug.addEventListener("animationend", () => plug.classList.remove("is-begging"));
  if (!finePointer) plug.querySelector(".power-hint").textContent = "tap or drag to plug in";

  const pos = { x: 0, y: 0, vx: 0, vy: 0 };
  let rest = { x: 0, y: 0 }, seat = { x: 0, y: 0 }, start = { x: 0, y: 0 };
  let on = false, held = null, frame = 0, last = 0, goal = null;

  // Offsets inside .power (transforms from the title animation don't count)
  function offset(node) {
    let x = 0, y = 0;
    for (let n = node; n && n !== stage; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: node.offsetWidth, h: node.offsetHeight };
  }

  function layout() {
    const W = stage.offsetWidth;
    if (!W) return;
    const wide = window.innerWidth >= 900;
    const a = offset(lets), b = offset(connect);
    const sw = socket.offsetWidth, sh = sw * 0.6, pw = plug.offsetWidth, ph = pw * (72 / 132);
    let sx, sy;
    if (wide) {
      sx = b.x - sw - 18;
      sy = b.y + b.h * 0.5 - sh / 2;
    } else {
      sx = W - sw - 14;
      sy = (a.y + a.h + b.y) / 2 - sh / 2 - 6;
    }
    socket.style.transform = `translate(${sx}px, ${sy}px)`;
    // Seated: the prongs (25% of the plug) are inside the socket
    seat = { x: sx - pw * 0.76, y: sy + sh / 2 - ph / 2 };
    start = wide ? { x: a.x + a.w + 6, y: a.y + a.h * 0.52 } : { x: a.x + a.w + 6, y: a.y + a.h * 0.6 };
    rest = wide
      ? { x: Math.max(20, Math.min(a.x + a.w * 0.55, seat.x - pw * 1.1)), y: seat.y + 14 }
      : { x: 22, y: seat.y + 4 };
    if (!held) Object.assign(pos, on ? seat : rest, { vx: 0, vy: 0 });

    // Wires: socket → each link → the sign
    wires.replaceChildren();
    const list = offset(linksEl);
    const boxes = tiles.map(offset);
    const signY = sign ? sign.getBoundingClientRect().top - stage.getBoundingClientRect().top - 4 : stage.offsetHeight;
    const routes = [];
    if (wide) {
      const x0 = sx + sw * 0.5, y0 = sy + sh - 4;
      const under = b.y + b.h;                              // bottom of the big word
      const bus = under + (list.y - under) * 0.45, mid = W / 2;
      const firstRow = Math.min(...boxes.map((t) => t.y));
      boxes.forEach((t) => {
        const x = t.x + t.w / 2;
        if (t.y < firstRow + 5) routes.push(`M${x0} ${y0}V${bus}H${x}V${t.y}`);
        else routes.push(`M${x0} ${y0}V${bus}H${mid}V${t.y - 14}H${x}V${t.y}`);
      });
      routes.push(`M${x0} ${y0}V${bus}H${mid}V${signY}`);
    } else {
      const x0 = sx + sw - 6, y0 = sy + sh / 2, edge = W - 3;
      boxes.forEach((t) => routes.push(`M${x0} ${y0}H${edge}V${t.y + t.h / 2}H${t.x + t.w}`));
      const end = list.y + list.h + 26;
      routes.push(`M${x0} ${y0}H${edge}V${end}H${W / 2}V${signY}`);
    }
    routes.forEach((d) => path("wire", wires).setAttribute("d", d));
    routes.forEach((d, i) => {
      const live = path("wire-live", wires);
      live.setAttribute("d", d);
      live.setAttribute("pathLength", 1);
      live.style.setProperty("--t", `${0.1 + i * 0.16}s`);
    });
    draw();
  }

  function draw() {
    const pw = plug.offsetWidth, ph = pw * (72 / 132);
    const turnBy = on ? 0 : Math.max(-16, Math.min(16, (pos.y - seat.y) * 0.05 - 6 + pos.vx * 0.25));
    plug.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${turnBy.toFixed(1)}deg)`;
    // the cable leaves "Let's" to the right and comes into the back of the plug
    const rad = (turnBy * Math.PI) / 180;
    const cx = pos.x + pw / 2, cy = pos.y + ph / 2;
    const tail = { x: cx - (pw / 2 - 5) * Math.cos(rad), y: cy - (pw / 2 - 5) * Math.sin(rad) };
    const dist = Math.hypot(tail.x - start.x, tail.y - start.y);
    const bow = Math.max(60, Math.min(170, dist * 0.55));
    const d = `M${start.x} ${start.y}C${start.x + bow} ${start.y} ${tail.x - bow * Math.cos(rad)} ${tail.y - bow * Math.sin(rad) + 10} ${tail.x} ${tail.y}`;
    cable.forEach((node) => node.setAttribute("d", d));
  }

  // The plug swings to its goal on a spring, and stops the loop once it is still
  function step(now) {
    const dt = Math.min(2.5, (now - last) / 16.7);
    last = now;
    const k = goal === seat ? 0.11 : 0.055, damp = goal === seat ? 0.62 : 0.86;
    pos.vx = (pos.vx + (goal.x - pos.x) * k * dt) * damp ** dt;
    pos.vy = (pos.vy + (goal.y - pos.y) * k * dt) * damp ** dt;
    pos.x += pos.vx * dt;
    pos.y += pos.vy * dt;
    const left = Math.hypot(goal.x - pos.x, goal.y - pos.y);
    if (left < (goal === seat ? 3 : 0.3) && Math.hypot(pos.vx, pos.vy) < (goal === seat ? 4 : 0.2)) {
      frame = 0;
      Object.assign(pos, goal, { vx: 0, vy: 0 });
      if (goal === seat && !on) power(true);
      draw();
      return;
    }
    draw();
    frame = requestAnimationFrame(step);
  }
  function go(to) {
    goal = to;
    if (reducedMotion.matches) {
      Object.assign(pos, to, { vx: 0, vy: 0 });
      if (to === seat && !on) power(true);
      draw();
      return;
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  }
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };

  let lamps = [];
  function power(state) {
    if (on === state) return;
    on = state;
    stage.classList.toggle("is-on", on);
    lock(!on);
    plug.setAttribute("aria-pressed", String(on));
    plug.setAttribute("aria-label", on ? "Unplug the cable" : "Plug in the cable");
    lamps.forEach(clearTimeout);
    const quick = reducedMotion.matches;
    if (on) {
      if (!quick) sparks();
      lamps = tiles.map((tile, i) => setTimeout(() => tile.classList.add("is-live"), quick ? 0 : 850 + i * 160));
    } else tiles.forEach((tile) => tile.classList.remove("is-live"));
    powerSign(on, quick ? 0 : 1500);
  }
  function sparks() {
    const x = seat.x + plug.offsetWidth * 0.8, y = seat.y + plug.offsetWidth * 0.27;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.4, r = 34 + Math.random() * 46;
      const spark = path("spark");
      spark.setAttribute("d", `M${x} ${y}l${Math.cos(angle) * 13} ${Math.sin(angle) * 13}`);
      spark.animate([
        { transform: `translate(${Math.cos(angle) * 14}px, ${Math.sin(angle) * 14}px)`, opacity: 1 },
        { transform: `translate(${Math.cos(angle) * r}px, ${Math.sin(angle) * r + 16}px)`, opacity: 0 },
      ], { duration: 420 + Math.random() * 260, easing: "cubic-bezier(.1, .7, .4, 1)" }).onfinish = () => spark.remove();
    }
  }

  let dragged = false;
  plug.addEventListener("pointerdown", (e) => {
    if (e.button || held) return;
    dragged = false;
    held = { id: e.pointerId, dx: e.clientX - pos.x, dy: e.clientY - pos.y, x: e.clientX, y: e.clientY };
    plug.setPointerCapture(e.pointerId);
  });
  plug.addEventListener("pointermove", (e) => {
    if (!held || e.pointerId !== held.id) return;
    if (!dragged && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 6) return;
    dragged = true;
    stop();
    plug.classList.add("is-held");
    const x = Math.max(-10, Math.min(stage.offsetWidth - plug.offsetWidth * 0.8, e.clientX - held.dx));
    const y = Math.max(-10, Math.min(stage.offsetHeight - 40, e.clientY - held.dy));
    const near = Math.hypot(x - seat.x, y - seat.y);
    if (on && near < 46) return;       // it holds on until it is really pulled
    if (on) power(false);
    pos.vx = x - pos.x;
    pos.x = x;
    pos.y = y;
    draw();
  });
  const release = (e) => {
    if (!held || e.pointerId !== held.id) return;
    held = null;
    plug.classList.remove("is-held");
    if (!dragged || on) return;
    setTimeout(() => { dragged = false; }, 60);
    pos.vx = pos.vy = 0;
    go(Math.hypot(pos.x - seat.x, pos.y - seat.y) < plug.offsetWidth * 0.95 ? seat : rest);
  };
  plug.addEventListener("pointerup", release);
  plug.addEventListener("pointercancel", release);
  plug.addEventListener("click", () => {
    if (dragged) return;
    if (on) { power(false); go(rest); } else go(seat);
  });

  // A small tug on the cable the first time it is seen, so it reads as something to grab
  let nudged = false;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || nudged || on || reducedMotion.matches) return;
    nudged = true;
    setTimeout(() => { if (!on && !held && !frame) { pos.vx = 9; pos.vy = -2; go(rest); } }, 1300);
  }, { threshold: 0.6 }).observe(stage);

  new ResizeObserver(layout).observe(stage);
  document.fonts?.ready.then(layout);
  lock(true);
  layout();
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

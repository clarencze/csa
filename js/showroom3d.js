/* =========================================================
   SELECTED WORK SHOWROOM  (ES module, loaded after main.js)
   Real screenshots on real devices, each on a lit stand in a dark studio: iPhones, iPads,
   MacBooks and a desktop monitor. The overview before them is a museum hall with all of them. Switching project walks the camera to the next stand; the
   MacBook opens as you arrive. A click on the device shows its next screenshot, dragging with
   a mouse turns it.

   main.js stays in charge of which project and which screenshot is open. It hands them over as
   window.projectStage and sends "projectchange" / "shotchange" on the section. The flat devices
   stay in the page and come back by themselves if 3D is not available.

   All light comes from one baked studio picture per theme (envMapIntensity is each stand's
   dimmer), so there are no live lights or shadows to pay for. Frames are only drawn while
   something moves.
   ========================================================= */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const api = window.projectStage;
const html = document.documentElement;
const reduce = html.classList.contains("reduce-motion");

let scrolledAt = 0, urgent = false;
if (api && "IntersectionObserver" in window && "ResizeObserver" in window) {
  addEventListener("scroll", () => { scrolledAt = performance.now(); }, { passive: true });
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    start().catch((error) => {
      console.warn("3D showroom unavailable, using the flat devices.", error);
      api.section.querySelector(".work-gl")?.remove();
      api.section.classList.remove("is-gl");
    });
  };
  const settled = () => { if (html.classList.contains("booting")) setTimeout(settled, 400); else setTimeout(begin, 250); };
  if (document.readyState === "complete") settled(); else addEventListener("load", settled);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { urgent = true; begin(); } }, { rootMargin: "100% 0px" }).observe(api.section);
}
// Between two steps of the work: wait until the page is still, so no scroll or animation stutters
async function breath() {
  const since = performance.now();
  const moving = () => performance.now() - scrolledAt < 300 || window.heroIntro?.busy || html.classList.contains("riding");
  do {
    await new Promise((done) => setTimeout(done, 30));
    if (!moving() && "requestIdleCallback" in window) await new Promise((done) => requestIdleCallback(done, { timeout: 300 }));
  } while (moving() && !(urgent && performance.now() - since > 200));
}

const { clamp, lerp, smoothstep: smooth } = THREE.MathUtils;
const ease = (rate, dt) => (reduce ? 1 : 1 - Math.exp(-dt * rate));
const PH = 0.26, PR = 1.86;     // stand: height, radius
const FIT_W = 3.5, FIT_H = 2.98; // world units kept inside the space the page gives the device

async function start() {
  await breath();
  const { section, projects, rows } = api;
  const container = section.querySelector(".container");
  const canvas = document.createElement("canvas");
  canvas.className = "work-gl";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.autoClear = false;
  const lite = html.classList.contains("lite");
  const sharp = Math.min(devicePixelRatio, lite ? 1.5 : 2);          // when nothing moves
  const least = Math.min(sharp, 1);                                  // never under one pixel per pixel: that is what looks blurred
  let ratio = Math.min(sharp, lite ? 1.25 : 1.5), used = 0;          // while something moves
  const scene = new THREE.Scene(), stage = new THREE.Group(), ground = new THREE.Group();
  scene.add(stage, ground);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  /* ---------- light ---------- */
  function studio(dark) {
    const s = new THREE.Scene();
    s.background = new THREE.Color(dark ? "#0d0e12" : "#8d9099");
    const panel = (c, k, w, h, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    panel("#ffffff", dark ? 8 : 7, 7, 4, 0, 7, 1);
    panel("#ffffff", dark ? 6 : 5, 1.4, 8, -7, 2, 3);
    panel("#e6ebff", dark ? 4.5 : 4, 1.2, 8, 7, 2, 1);
    panel("#d5dcf2", dark ? 1.3 : 1.6, 10, 3, 0, 3, -8);
    panel("#ffffff", dark ? 1 : 1.6, 8, 3, 0, 1, 9);
    return s;
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envs = {};
  for (const dark of [true, false]) { envs[dark] = pmrem.fromScene(studio(dark), 0.02).texture; await breath(); }

  /* ---------- helpers ---------- */
  let mats; // materials of the stand being built
  const std = (color, roughness = 0.5, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); mats.push(m); return m; };
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent?.add(o); return o; };
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  function painted(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }
  function roundShape(w, h, r) {
    const s = new THREE.Shape(), x = w / 2, y = h / 2;
    s.absarc(x - r, r - y, r, -Math.PI / 2, 0); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.absarc(r - x, y - r, r, Math.PI / 2, Math.PI); s.absarc(r - x, r - y, r, Math.PI, Math.PI * 1.5);
    return s;
  }
  function slab(w, h, d, r, bevel = 0.014) { // rounded plate, front face at z = d / 2
    const g = new THREE.ExtrudeGeometry(roundShape(w - bevel * 2, h - bevel * 2, r - bevel), { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -d / 2 + bevel); return g;
  }
  function face(w, h, r) { // flat rounded picture with 0-1 texture coordinates
    const g = new THREE.ShapeGeometry(roundShape(w, h, r), 10), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
  }
  const blank = new THREE.DataTexture(new Uint8Array([14, 15, 19, 255]), 1, 1); blank.needsUpdate = true;
  // A lit screen. `slide` pushes the old picture out to the left as the next one comes in.
  function screen(first) {
    const m = new THREE.ShaderMaterial({
      uniforms: { a: { value: first || blank }, b: { value: first || blank }, slide: { value: 0 }, power: { value: 1 } },
      vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform sampler2D a, b; uniform float slide, power; varying vec2 v;
        vec3 at(vec2 p) { p.x += slide; return p.x < 1. ? texture2D(a, p, -1.2).rgb : texture2D(b, p - vec2(1., 0.), -1.2).rgb; }
        void main() { // four sharper samples inside each pixel: small text stays readable at an angle
          vec2 dx = dFdx(v), dy = dFdy(v);
          vec3 c = (at(v + dx * .125 + dy * .375) + at(v - dx * .125 - dy * .375) + at(v + dx * .375 - dy * .125) + at(v - dx * .375 + dy * .125)) * .25;
          c = c * power + .012 * smoothstep(.1, 1., v.y);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    mats.push(m);
    return m;
  }
  async function picture(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
  // The screenshot fills the width; what is left above it becomes the menu bar and the browser
  const pictures = new Map(); // the overview and a project's own stand share one picture
  const once = (key, make) => { if (!pictures.has(key)) pictures.set(key, make().then((t) => { renderer.initTexture(t); return t; })); return pictures.get(key); };
  const browserShot = (image, title) => once(image.src, () => paintBrowser(image, title));
  const plainShot = (image, w, h) => once(image.src, () => paintPlain(image, w, h));
  async function paintBrowser(image, title) {
    const i = await picture(image.src), W = 1280, H = 800, h = Math.round(W * i.naturalHeight / i.naturalWidth), top = H - h, bar = 26, k = lite ? 1.25 : 1.5; // drawn in 1280 x 800 units, k times larger
    return painted(W * k, H * k, (g) => {
      g.scale(k, k); g.imageSmoothingQuality = "high";
      g.fillStyle = "#1b1c22"; g.fillRect(0, 0, W, bar);
      g.fillStyle = "#e9e9ee"; g.font = "600 13px Inter, system-ui, sans-serif"; g.textBaseline = "middle";
      g.fillText("Safari", 22, bar / 2 + 1); g.font = "500 13px Inter, system-ui, sans-serif";
      ["File", "Edit", "View", "Window"].forEach((t, k) => g.fillText(t, 84 + k * 50, bar / 2 + 1));
      g.fillStyle = "#2c2d35"; g.fillRect(0, bar, W, top - bar);
      const y = bar + (top - bar) / 2;
      ["#ff5f57", "#febc2e", "#28c840"].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(28 + k * 22, y, 6.5, 0, 7); g.fill(); });
      g.fillStyle = "#3b3c46"; g.beginPath(); g.roundRect(W / 2 - 230, y - 18, 460, 36, 10); g.fill();
      g.fillStyle = "#d8d9df"; g.font = "500 15px Inter, system-ui, sans-serif"; g.textAlign = "center"; g.fillText(title, W / 2, y + 1);
      g.drawImage(i, 0, top, W, h);
    });
  }
  async function paintPlain(image, W, H) { // whole picture, on its own edge colour
    const i = await picture(image.src), k = Math.min(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k;
    return painted(W, H, (g) => { g.drawImage(i, 0, 0, 1, 1, 0, 0, W, H); g.imageSmoothingQuality = "high"; g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); });
  }

  /* ---------- devices. Each returns { shots, show(front, turns), tick(dt, open) → still moving } ---------- */
  // One screen that swaps pictures: MacBook and monitor
  function swapper(material) {
    const u = material.uniforms; let now = 0, want = 0, t = 1, maps = [];
    return {
      fill(k, map) { maps[k] = map; if (k === now) { u.a.value = map; u.b.value = map; } },
      show(k) { want = k; },
      tick(dt) {
        if (t >= 1 && want !== now && maps[want]) { u.a.value = maps[now] || blank; u.b.value = maps[want]; now = want; t = 0; }
        if (t < 1) { t = reduce ? 1 : Math.min(1, t + dt / 0.6); u.slide.value = 1 - (1 - t) ** 3; if (t >= 1) { u.a.value = u.b.value; u.slide.value = 0; } return true; }
        return want !== now && !!maps[want];
      },
    };
  }
  let keysMap;
  const keyboardMap = () => (keysMap ||= painted(1024, 420, (g, W, H) => {
    g.fillStyle = "#0c0d10"; g.fillRect(0, 0, W, H);
    const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8], [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3], [1, 1, 1, 1.25, 5.2, 1.25, 1, 1, 1, 1]];
    const gap = 9, hs = [0.62, 1, 1, 1, 1, 1], unit = (H - gap * 7) / 5.62; let y = gap;
    rows.forEach((row, r) => { const u = (W - gap * (row.length + 1)) / row.reduce((a, b) => a + b, 0); let x = gap;
      row.forEach((w) => { g.fillStyle = "#24262c"; g.beginPath(); g.roundRect(x, y, w * u, hs[r] * unit, 9); g.fill(); x += w * u + gap; }); y += hs[r] * unit + gap; });
  }));
  function macbook(g, p, finish) {
    const W = 3.02, D = 2.1, LH = 1.98, shell = std(finish, 0.34, 1), edge = std("#07080a", 0.25, 0.1), deckY = 0.085;
    const base = slab(W, D, 0.075, 0.13); base.rotateX(-Math.PI / 2); mesh(base, shell, 0, 0.045, 0, g);
    const keys = std("#ffffff", 0.6); keys.map = keyboardMap();
    mesh(face(2.52, 1.02, 0.04).rotateX(-Math.PI / 2), keys, 0, deckY, -0.33, g);
    const pad = std(finish, 0.24, 1); pad.color.multiplyScalar(0.86);
    mesh(face(1.16, 0.7, 0.05).rotateX(-Math.PI / 2), pad, 0, deckY, 0.62, g);
    mesh(new THREE.CylinderGeometry(0.036, 0.036, W * 0.8, 16).rotateZ(Math.PI / 2), edge, 0, 0.082, -D / 2 + 0.035, g);
    const lid = new THREE.Group(); lid.position.set(0, 0.09, -D / 2 + 0.035); g.add(lid);
    mesh(slab(W, LH, 0.04, 0.12), shell, 0, LH / 2, -0.02, lid);
    mesh(face(W - 0.03, LH - 0.03, 0.105), edge, 0, LH / 2, 0.0015, lid);
    const glass = screen(), sw = W - 0.12, sh = sw / 1.6; mesh(face(sw, sh, 0.045), glass, 0, LH - 0.06 - sh / 2, 0.003, lid);
    mesh(face(0.26, 0.06, 0.02), edge, 0, LH - 0.085, 0.0045, lid); // notch
    const s = swapper(glass);
    return {
      pitch: 0.25, yaw: -0.3, lift: 1.02, foot: [3.7, 2.7],
      load: (k) => browserShot(p.images[k], p.live ? new URL(p.live).host : p.title).then((m) => s.fill(k, m)),
      show: s.show,
      tick(dt, open) { lid.rotation.x = lerp(Math.PI / 2 - 0.01, -0.3, open); glass.userData.power = smooth(open, 0.45, 0.95); return s.tick(dt); },
    };
  }
  function monitor(g, p) {
    const sw = 3.26, sh = sw * 9 / 16, W = sw + 0.14, H = sh + 0.14, shell = std("#b9bcc4", 0.34, 1), edge = std("#07080a", 0.25, 0.1), y = 0.52 + H / 2;
    const foot = slab(1.1, 0.78, 0.04, 0.05); foot.rotateX(-Math.PI / 2); mesh(foot, shell, 0, 0.02, -0.1, g);
    const neck = mesh(rbox(0.86, 1.2, 0.05, 0.02), shell, 0, 0.6, -0.33, g); neck.rotation.x = 0.12;
    const head = new THREE.Group(); head.position.set(0, y, 0); head.rotation.x = -0.04; g.add(head);
    mesh(slab(W, H, 0.1, 0.09), shell, 0, 0, -0.05, head);
    mesh(face(W - 0.03, H - 0.03, 0.075), edge, 0, 0, 0.0015, head);
    const glass = screen(); mesh(face(sw, sh, 0.02), glass, 0, 0, 0.003, head);
    const s = swapper(glass);
    return {
      pitch: 0.12, yaw: -0.24, lift: 1.28, foot: [2.3, 1.7],
      load: (k) => plainShot(p.images[k], 1920, 1080).then((m) => s.fill(k, m)), show: s.show,
      tick(dt, open) { glass.userData.power = open; return s.tick(dt); },
    };
  }
  // One device per picture, trading places: iPhones on a ring, iPads front and back
  function tablet(w, h, r, rim, depth, finish) {
    const shell = std(finish, 0.3, 1), edge = std("#050608", 0.2, 0.1), body = slab(w, h, depth, r), front = face(w - 0.03, h - 0.03, r - 0.015), glassShape = face(w - rim * 2, h - rim * 2, Math.max(0.03, r - rim));
    return (parent) => { const o = new THREE.Group(), m = screen(); parent.add(o); mesh(body, shell, 0, h / 2, 0, o); mesh(front, edge, 0, h / 2, depth / 2 + 0.0015, o); mesh(glassShape, m, 0, h / 2, depth / 2 + 0.003, o); return { o, m }; };
  }
  function phones(g, p) {
    const H = 2.3, W = H * 390 / 844 + 0.03, make = tablet(W, H, 0.17, 0.035, 0.09, "#8f939d"), n = p.images.length, all = p.images.map(() => make(g));
    let turn = 0, want = 0;
    const place = () => all.forEach(({ o, m }, i) => {
      const a = (i - turn) * Math.PI * 2 / n, near = (1 + Math.cos(a)) / 2;
      o.position.set(Math.sin(a) * 1.13, 0, Math.cos(a) * 0.62); o.rotation.set(-0.05, -Math.sin(a) * 0.42, 0); o.scale.setScalar(lerp(0.78, 1, near)); m.userData.near = lerp(0.35, 1, near);
    });
    place();
    return {
      pitch: 0.1, yaw: 0, lift: 1.16, foot: [3.5, 2.5],
      load: (k) => plainShot(p.images[k], 390, 844).then((m) => { all[k].m.uniforms.a.value = all[k].m.uniforms.b.value = m; }),
      show(front, turns) { want = turns; },
      tick(dt, open) { const d = want - turn; turn = Math.abs(d) < 0.001 ? want : turn + d * ease(6, dt); if (d) place(); all.forEach(({ m }) => { m.userData.power = open * m.userData.near; }); return turn !== want; },
    };
  }
  function tablets(g, p) {
    const H = 2.3, make = tablet(H * 0.75 + 0.03, H, 0.12, 0.075, 0.075, "#a4a8b1"), all = p.images.map(() => make(g)), n = all.length;
    let turn = 0, want = 0;
    const place = () => all.forEach(({ o, m }, i) => { // two spots: large in front, turned away behind
      const a = (i - turn) * Math.PI * 2 / n, near = (1 + Math.cos(a)) / 2, out = Math.sin(a);
      o.position.set(lerp(0.88, -0.42, near) + out * 0.75, 0, lerp(-0.62, 0.42, near)); o.rotation.set(-0.1, lerp(-0.42, 0.2, near), 0); o.scale.setScalar(lerp(0.94, 1, near)); m.userData.near = lerp(0.5, 1, near);
    });
    place();
    return {
      pitch: 0.12, yaw: 0, lift: 1.16, foot: [3.3, 2.5],
      load: (k) => plainShot(p.images[k], 900, 1200).then((m) => { all[k].m.uniforms.a.value = all[k].m.uniforms.b.value = m; }),
      show(front, turns) { want = turns; },
      tick(dt, open) { const d = want - turn; turn = Math.abs(d) < 0.001 ? want : turn + d * ease(6, dt); if (d) place(); all.forEach(({ m }) => { m.userData.power = open * m.userData.near; }); return turn !== want; },
    };
  }
  const device = { phone: phones, photo: tablets, monitor, laptop: (g, p) => macbook(g, p, "#c4c7ce"), "laptop-dark": (g, p) => macbook(g, p, "#43454d") };

  // The overview: a museum hall. Every project is an exhibit on its own plinth, under its own
  // spotlight, with a name plaque; a rope runs along the front.
  const plinths = { // device size, plinth width and depth, what centres the device on it
    phone: [0.62, 1.15, 1.0, 0, -0.62], photo: [0.66, 1.4, 1.1, 0.42, -0.42], laptop: [0.62, 2, 1.42, 0, 0], "laptop-dark": [0.62, 2, 1.42, 0, 0], monitor: [0.68, 1.5, 1.1, 0, 0.1],
  };
  const heights = { phone: 1.32, photo: 1.12, laptop: 0.94, "laptop-dark": 0.94, monitor: 0.78 };
  function hall(g) {
    const stone = std("#4a4e5a", 0.62, 0.1); stone.userData.stand = "#4a4e5a";
    const brass = std("#b9975b", 0.26, 1), velvet = std("#25346b", 0.85, 0);
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), glow = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, ...more });
    const wallMap = painted(256, 128, (c, w, h) => { // fades out at the top and at both ends
      const l = c.createLinearGradient(0, 0, 0, h); [[0, 0], [0.7, 0.75], [1, 1]].forEach(([o, a]) => l.addColorStop(o, `rgba(255,255,255,${a})`)); c.fillStyle = l; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "destination-in"; const e = c.createLinearGradient(0, 0, w, 0); [[0, 0], [0.2, 1], [0.8, 1], [1, 0]].forEach(([o, a]) => e.addColorStop(o, `rgba(0,0,0,${a})`)); c.fillStyle = e; c.fillRect(0, 0, w, h);
    });
    const wall = mesh(new THREE.PlaneGeometry(26, 7), glow(wallMap), 0, 3.5, -2.6, g); wall.renderOrder = -4;
    const subs = projects.map((p, i) => {
      if (p.overview) return null;
      const kind = p.stand || p.show || "laptop", [size, w, deep, dx, dz] = plinths[kind];
      const e = new THREE.Group(), o = new THREE.Group(), lift = new THREE.Group(); g.add(e); e.add(lift); lift.add(o);
      const block = mesh(box, stone, 0, 0, 0, e); block.userData.project = lift.userData.project = i;
      o.scale.setScalar(size); o.position.set(dx * size, 0.004, dz * size);
      const plate = screen(painted(512, 128, (c, W, H) => {
        const l = c.createLinearGradient(0, 0, W, H); l.addColorStop(0, "#e4e6ea"); l.addColorStop(0.5, "#c3c6cd"); l.addColorStop(1, "#dcdee3"); c.fillStyle = l; c.fillRect(0, 0, W, H);
        c.fillStyle = "#15161b"; c.font = '600 62px "Space Grotesk", Inter, system-ui, sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(p.short, W / 2, H / 2 + 4);
      }));
      const plaque = mesh(new THREE.PlaneGeometry(1, 0.25), plate, 0, 0, deep / 2 + 0.004, e);
      const beam = mesh(new THREE.CylinderGeometry(0.22, 1.25, 5.4, 40, 1, true), glow(beamMap, { side: THREE.BackSide }), 0, 0, 0, e);
      const spot = mesh(new THREE.PlaneGeometry(3.4, 4.6), glow(softDot), 0, 0, 0, g); spot.renderOrder = -3;
      const floor = mesh(flat, glow(softDot), 0, 0.004, 0.2, e); floor.scale.set(3.6, 1, 3);
      const shade = mesh(flat, new THREE.MeshBasicMaterial({ map: softDot, color: 0, transparent: true, opacity: 0.55, depthWrite: false }), 0, 0, 0, e); shade.scale.set(w * 1.02, 1, deep * 1.02);
      return { i, kind, w, deep, e, lift, block, plaque, plate, beam, spot, floor, shade, top: 1, up: 0, d: device[kind](o, { ...p, images: p.images.slice(0, 1) }) };
    }).filter(Boolean);
    const rope = new THREE.Group(); g.add(rope);
    const posts = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5], rz = 1.75;
    const pole = new THREE.CylinderGeometry(0.028, 0.028, 0.78, 16), foot = new THREE.CylinderGeometry(0.17, 0.19, 0.035, 32), knob = new THREE.SphereGeometry(0.055, 20, 14);
    posts.forEach((x, n) => {
      mesh(pole, brass, x, 0.39, rz, rope); mesh(foot, brass, x, 0.018, rz, rope); mesh(knob, brass, x, 0.8, rz, rope);
      if (n) { const a = posts[n - 1]; mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, 0.72, rz), new THREE.Vector3((a + x) / 2, 0.3, rz), new THREE.Vector3(x, 0.72, rz)), 28, 0.026, 10), velvet, 0, 0, 0, rope); }
    });
    let shape = "";
    const d = {
      pitch: 0.09, yaw: 0, lift: 1.2, foot: [1, 1], free: true, half: 7.4, over: -1, subs, count: subs.length,
      load: (k) => subs[k].d.load(0), show() {},
      arrange(wide) { // one long row, or two rows where the page is narrow
        if (shape === (shape = wide ? "row" : "rows")) return;
        const back = ["photo", "laptop", "monitor"]; let b = 0, f = 0;
        subs.forEach((s, n) => {
          const far = back.includes(s.kind), x = wide ? (n - (subs.length - 1) / 2) * 2.62 : far ? (b++ - 1) * 2.3 : (f++ - 0.5) * 2.5, z = wide ? Math.abs(x) * 0.1 - 0.2 : far ? -1.5 : 1.1;
          const w = wide ? s.w : Math.max(s.w, 1.75);
          s.top = wide ? heights[s.kind] : far ? 2.75 : 0.62;
          s.e.position.set(x, 0, z); s.e.rotation.y = -x * (wide ? 0.045 : 0.07); s.block.scale.set(w, s.top, s.deep);
          const k = wide ? 1 : 1.6; s.plaque.scale.setScalar(k); s.plaque.position.y = s.top - 0.13 * k - 0.1;
          s.shade.position.y = s.top + 0.002; const tall = wide ? 1 : 1.6; s.beam.scale.y = tall; s.beam.position.y = s.top + 2.7 * tall; s.spot.position.set(x * 1.1, s.top + 1.1, -2.5);
        });
        rope.visible = wide; d.fitW = wide ? 13.2 : 7; d.fitH = wide ? 3.35 : 6; d.lift = wide ? 1.22 : 2.15; d.pitch = wide ? 0.09 : 0.13;
      },
      lights(on, dark) {
        wall.material.color.set(dark ? "#8b93ad" : "#ffffff"); wall.material.opacity = on * (dark ? 0.13 : 0.55);
        subs.forEach((s) => { const k = on * (1 + s.up * 7); s.beam.visible = dark; s.beam.material.opacity = k * 0.2; s.spot.material.opacity = k * (dark ? 0.15 : 0.5); s.floor.material.opacity = k * (dark ? 0.1 : 0.4); });
      },
      tick(dt, open) {
        let busy = false;
        subs.forEach((s) => {
          if (s.d.tick(dt, open)) busy = true;
          s.plate.userData.power = 0.85;
          const want = d.over === s.i ? 0.12 : 0; // the one under the pointer rises and its light comes up
          if (Math.abs(want - s.up) > 0.001) { s.up += (want - s.up) * ease(10, dt); busy = true; } else s.up = want;
          s.lift.position.y = s.top + s.up;
        });
        return busy;
      },
    };
    d.arrange(true);
    return d;
  }

  /* ---------- stands ---------- */
  const softDot = painted(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [0.35, 0.55], [0.7, 0.14], [1, 0]].forEach(([o, a]) => r.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const beamMap = painted(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, 0.5], [0.55, 0.12], [1, 0]].forEach(([o, a]) => l.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const soft = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, ...more });
  const stands = [];
  for (const p of projects) {
    mats = [];
    const s = new THREE.Group(), turn = new THREE.Group(), base = std("#2a2c34", 0.34, 0.3); stage.add(s);
    turn.position.y = PH + 0.004; s.add(turn);
    const d = p.overview ? hall(turn) : device[p.stand || p.show || "laptop"](turn, p);
    base.userData.stand = "#2a2c34";
    if (d.free) turn.position.y = 0; // the hall stands on the floor
    else {
      mesh(new THREE.CylinderGeometry(PR, PR, PH - 0.04, 96), base, 0, (PH - 0.04) / 2, 0, s); mesh(new THREE.CylinderGeometry(PR - 0.03, PR, 0.04, 96), base, 0, PH - 0.02, 0, s);
      const shade = mesh(flat, new THREE.MeshBasicMaterial({ map: softDot, color: 0, transparent: true, opacity: 0.6, depthWrite: false }), 0, PH + 0.002, 0.04, s); shade.scale.set(d.foot[0], 1, d.foot[1]);
    }
    const halo = mesh(new THREE.PlaneGeometry(10, 7), soft(softDot), 0, 1.9, -3, s); halo.renderOrder = -2;
    const pool = mesh(flat, soft(softDot), 0, 0.003, 0, ground); pool.scale.set(8, 1, 6);
    const beam = mesh(new THREE.CylinderGeometry(0.5, 2, 6.2, 48, 1, true), soft(beamMap, { side: THREE.BackSide }), 0, PH + 3.1, 0, s);
    if (d.free) halo.visible = pool.visible = beam.visible = false;
    stands.push({ s, turn, d, mats, base, halo, pool, beam, on: 0, open: reduce ? 1 : 0, spin: 0, v: 0 });
    await breath();
  }
  stage.traverse((o) => { if (o.material?.isMeshBasicMaterial && !o.material.toneMapped) o.layers.set(1); });
  camera.layers.enable(1);
  // The floor mirrors the stands: they are drawn upside down first, then this pass fades that picture.
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { keep: { value: 0.2 } }, vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "uniform float keep; void main() { gl_FragColor = vec4(0., 0., 0., keep); }",
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
  }));
  fade.frustumCulled = false;
  const fadeScene = new THREE.Scene(); fadeScene.add(fade);

  let dark;
  function theme() {
    dark = html.classList.contains("dark");
    renderer.toneMappingExposure = dark ? 1.15 : 0.95; fade.material.uniforms.keep.value = dark ? 0.2 : 0.24;
    stands.forEach((d) => { d.mats.forEach((m) => { if (m.isMeshStandardMaterial) { m.envMap = envs[dark]; m.needsUpdate = true; } }); d.mats.forEach((m) => { if (m.userData.stand) { m.color.set(dark ? m.userData.stand : "#dcdee4"); m.metalness = dark ? 0.3 : 0.05; } }); d.beam.visible = dark && !d.d.free; });
  }

  /* ---------- where things are on the page ---------- */
  let W = 0, H = 0, at = api.current(), walk = at, seen = false, arrive = reduce ? 1 : 0, mx = 0, my = 0, cx = 0, cy = 0;
  const box = { x: 0, y: 0, k: 100 }, goal = { x: 0, y: 0, k: 100 }; // centre of the device's space in the canvas, pixels per world unit
  function measure(jump) {
    const shots = rows[at].querySelector(".spread-shots"), r = shots.getBoundingClientRect(), c = container.getBoundingClientRect();
    if (!r.width) return;
    if (section.classList.contains("is-pinned")) canvas.style.top = canvas.style.height = "";
    else { canvas.style.top = `${r.top - c.top - 48}px`; canvas.style.height = `${r.height + 110}px`; }
    const w = canvas.clientWidth, h = canvas.clientHeight, b = canvas.getBoundingClientRect();
    if (w !== W || h !== H) { W = w; H = h; used = 0; camera.aspect = W / H; jump = true; }
    goal.x = r.left - b.left + r.width / 2; goal.y = r.top - b.top + r.height / 2; const { d } = stands[at]; d.arrange?.(r.width > r.height * 2);
    goal.k = Math.min(r.width / (d.fitW || FIT_W), r.height / (d.fitH || (section.classList.contains("is-pinned") ? 2.76 : FIT_H)));
    if (jump) Object.assign(box, goal);
    wake();
  }
  function aim() {
    let x0 = 0; // far enough apart that only one stand is ever in view at rest
    stands.forEach((d, i) => { if (i) x0 += Math.max(box.x / box.k, stands[i - 1].d.half || 0) + PR + 1.4; d.s.position.x = d.pool.position.x = x0; });
    const i = clamp(Math.floor(walk), 0, stands.length - 1), j = Math.min(i + 1, stands.length - 1), f = walk - i, k = f * f * (3 - 2 * f);
    const pitch = lerp(stands[i].d.pitch, stands[j].d.pitch, k) + cy * 0.04, y = PH / 2 + lerp(stands[i].d.lift, stands[j].d.lift, k), yaw = cx * 0.07;
    const far = H / (0.5359 * box.k) + Math.sin(k * Math.PI) * 2.4 + (1 - arrive) ** 3 * 7, x = lerp(stands[i].s.position.x, stands[j].s.position.x, k);
    camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far); camera.lookAt(x, y, 0);
    camera.setViewOffset(W, H, W / 2 - box.x, H / 2 - box.y, W, H);
  }
  function draw(at_ = ratio) {
    if (!W) return;
    if (used !== at_) { used = at_; renderer.setPixelRatio(at_); renderer.setSize(W, H, false); }
    renderer.clear();
    stage.scale.y = -1; ground.visible = false; camera.layers.disable(1); renderer.render(scene, camera); camera.layers.enable(1); // the floor mirrors the things, not the light in the air
    renderer.render(fadeScene, camera);
    renderer.clearDepth(); stage.scale.y = 1; ground.visible = true; renderer.render(scene, camera);
  }

  /* ---------- movement ---------- */
  let raf = 0, last = 0, onScreen = false, ready = false, drag = null, frames = 0, spent = 0;
  function step(dt) {
    let busy = false;
    const near = (a, b, e = 0.0015) => { if (Math.abs(a - b) > e) { busy = true; return false; } return true; };
    const to = (a, b, rate, e) => (near(a, b, e) ? b : a + (b - a) * ease(rate, dt));
    walk = to(walk, at, 5.2); box.x = to(box.x, goal.x, 9, 0.3); box.y = to(box.y, goal.y, 9, 0.3); box.k = to(box.k, goal.k, 9, 0.05);
    if (!reduce) { cx = to(cx, mx, 4, 0.004); cy = to(cy, my, 4, 0.004); }
    if (seen && arrive < 1) { arrive = Math.min(1, arrive + dt / 1.5); busy = true; }
    stands.forEach((d, i) => {
      const away = Math.abs(walk - i); d.s.visible = away < 0.95; d.pool.visible = d.s.visible && !d.d.free;
      if (!d.s.visible) { if (!reduce) { d.open = 0; d.spin = d.v = 0; } d.on = 0; d.d.tick(9, d.open); return; }
      d.on = to(d.on, seen ? 1 - smooth(away, 0.35, 0.9) : 0, 6); d.open = to(d.open, seen && i === at && away < 0.45 ? 1 : i === at || away < 0.5 ? d.open : 0, 4, 0.004);
      if (d.d.tick(dt, d.open)) busy = true;
      if (!drag) { d.v *= Math.exp(-dt * 2.6); d.spin += d.v * dt; if (Math.abs(d.v) < 0.2) { d.v = 0; d.spin = to(d.spin, Math.round(d.spin / (Math.PI * 2)) * Math.PI * 2, 2.2); } else busy = true; }
      d.turn.rotation.y = d.d.yaw + d.spin;
      const glow = dark ? d.on : 0.15 + 0.85 * d.on;
      d.mats.forEach((m) => { if (m.isMeshStandardMaterial) m.envMapIntensity = glow; else m.uniforms.power.value = (m.userData.power ?? 1) * glow; });
      d.halo.material.opacity = d.on * (dark ? 0.1 : 0.7); d.pool.material.opacity = d.on * (dark ? 0.12 : 0.65); d.beam.material.opacity = d.on * 0.2;
      d.d.lights?.(d.on, dark);
    });
    aim();
    return busy;
  }
  function frame(now) {
    raf = 0;
    if (!onScreen) return;
    const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016); last = now;
    if (gap < 100) { frames++; spent += gap; if (frames === 60) { if (spent / 60 > 22) ratio = Math.max(least, ratio * 0.88); frames = spent = 0; } }
    const busy = step(dt) || drag;
    draw(busy ? ratio : sharp); // at rest: one last, sharper picture
    if (busy) raf = requestAnimationFrame(frame);
  }
  function wake() { if (raf || !onScreen || !ready) return; last = performance.now(); frames = spent = 0; raf = requestAnimationFrame(frame); }

  section.addEventListener("projectchange", () => { at = api.current(); if (ready) load(at, api.front(at)).then(wake, () => {}); requestAnimationFrame(() => measure(!section.classList.contains("is-pinned"))); wake(); });
  section.addEventListener("shotchange", (e) => { const { project, front, turns } = e.detail; stands[project].d.show(front, turns); wake(); });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    section.addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; wake(); }, { passive: true });
  }
  // Drag to turn; a drag is not a click, so it must not also switch the screenshot
  let dragged = false;
  api.list.addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType === "mouse" && !e.button && e.target.closest(".spread-shots") && !stands[at].d.free) drag = { d: stands[at], x: e.clientX, from: e.clientX, t: performance.now() }; });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!dragged && Math.abs(e.clientX - drag.from) < 5) return;
    dragged = true; section.classList.add("is-turning");
    const dx = (e.clientX - drag.x) * 0.009, now = performance.now(); drag.d.spin += dx; drag.d.v = clamp(dx / (Math.max(8, now - drag.t) / 1000), -8, 8); drag.x = e.clientX; drag.t = now; wake();
  });
  for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, () => { if (!drag) return; if (performance.now() - drag.t > 80) drag.d.v = 0; drag = null; section.classList.remove("is-turning"); wake(); });
  api.list.addEventListener("click", (e) => { if (dragged && e.target.closest(".spread-shots")) { e.stopPropagation(); e.preventDefault(); } dragged = false; }, true);
  api.list.addEventListener("dragstart", (e) => e.preventDefault());

  // In the overview an exhibit is a link to its project
  const ray = new THREE.Raycaster(), spotAt = new THREE.Vector2();
  function deviceAt(e) {
    const { subs } = stands[at].d;
    if (!subs || !ready) return -1;
    const b = canvas.getBoundingClientRect();
    spotAt.set((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - b.top) / H * 2); ray.setFromCamera(spotAt, camera);
    let o = ray.intersectObjects(subs.flatMap((s) => [s.lift, s.block]), true)[0]?.object;
    while (o && o.userData.project === undefined) o = o.parent;
    return o ? o.userData.project : -1;
  }
  api.list.addEventListener("click", (e) => { if (e.target.closest(".is-group")) { const i = deviceAt(e); if (i > -1) api.open(i); } });
  const group = api.list.querySelector(".is-group");
  function over(i) {
    const { d } = stands[projects.findIndex((p) => p.overview)];
    if (d.over === i) return;
    d.over = i; group.classList.toggle("is-over", i > -1); wake();
  }
  api.list.querySelectorAll(".overview-keys button").forEach((b) => { b.addEventListener("focus", () => over(+b.dataset.project)); b.addEventListener("blur", () => over(-1)); });
  if (group && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    group.addEventListener("pointermove", (e) => over(deviceAt(e)));
    group.addEventListener("pointerleave", () => over(-1));
  }

  /* ---------- hand over ---------- */
  theme();
  const loaded = new Set();
  const load = async (i, k) => { const id = `${i}-${k}`; if (loaded.has(id)) return; loaded.add(id); await stands[i].d.load(k); };
  const count = (i) => stands[i].d.count || projects[i].images.length;
  const opening = at; // the open project first; the other pictures follow once the scene is up
  await Promise.all(Array.from({ length: count(opening) }, (_, k) => load(opening, k)));
  stands.forEach((d, i) => { d.d.show(...api.shown(i)); });
  await renderer.compileAsync(scene, camera);
  await breath();
  const flat3 = rows[at].querySelector(".spread-shots"), spot = section.getBoundingClientRect(), watched = !reduce && spot.top < innerHeight && spot.bottom > 0;
  if (watched) await flat3.animate({ opacity: [1, 0] }, { duration: 220, fill: "forwards" }).finished.then((a) => { section.classList.add("is-gl"); a.cancel(); }); // already looking: one fades into the other
  container.prepend(canvas);
  section.classList.add("is-gl");
  if (watched) canvas.animate({ opacity: [0, 1] }, { duration: 500, easing: "ease-out" });
  ready = true;
  at = api.current(); walk = at;
  measure(true);
  step(0.001); draw(); // the first drawing is the slow one: do it now, not while scrolling in
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) { measure(); wake(); } }, { rootMargin: "40px" }).observe(canvas);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen = true; wake(); } }, { threshold: 0.35 }).observe(canvas);
  new ResizeObserver(() => measure()).observe(canvas);
  new ResizeObserver(() => measure()).observe(api.list);
  let was = dark;
  new MutationObserver(() => { const now = html.classList.contains("dark"); if (now === was) return; was = now; theme(); step(0.001); draw(); wake(); }).observe(html, { attributes: true, attributeFilter: ["class"] });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; canvas.remove(); section.classList.remove("is-gl"); });
  const rest = projects.flatMap((_, i) => Array.from({ length: count(i) }, (_, k) => [k === api.front(i) || stands[i].d.subs ? 0 : 1, i, k])).sort((a, b) => a[0] - b[0]);
  for (const [, i, k] of rest) { if (loaded.has(`${i}-${k}`)) continue; await breath(); await load(i, k).catch(() => {}); wake(); }
  window.workShowroom = { get ratio() { return ratio; }, get walk() { return walk; }, get drawing() { return !!raf; }, get used() { return used; }, stands };
}

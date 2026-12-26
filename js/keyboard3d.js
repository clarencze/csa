/* =========================================================
   TECH STACK KEYBOARD IN 3D  (ES module, loaded after main.js)
   Draws a glass keyboard with three.js, in the same material as the cards and the dock: a clear
   deck with a bright rim, low glass keys (smoked in the dark theme, white in the light one), a bar
   for the text and, on wide screens, a wide key that takes the keycaps off. Neutral on purpose:
   the only colour is in the logos and in the page's glow behind it.

   main.js (initKeyboard) stays in charge of the rules: which cap sits where, pressing,
   typing, picking, swapping. It hands them over as window.keyboardBoard; this file shows
   them and turns pointer moves on the 3D scene back into those same actions. The HTML
   keys stay in the page (hidden) for screen readers and Tab, and come back on screen by
   themselves if 3D is not available.

   Frames are only drawn while something moves.
   ========================================================= */
import * as THREE from "three";

const board = window.keyboardBoard;
const html = document.documentElement;
const reduce = html.classList.contains("reduce-motion");

let scrolledAt = 0;
let urgent = false; // the keyboard is about to be on screen
if (board && "IntersectionObserver" in window && "ResizeObserver" in window) {
  window.addEventListener("scroll", () => { scrolledAt = performance.now(); }, { passive: true });
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    start().catch((error) => {
      console.warn("3D keyboard unavailable, using the flat one.", error);
      board.stage.querySelector(".kbd-gl")?.remove();
      board.stage.classList.remove("is-gl");
      board.detach();
    });
  };
  // Built while the visitor is still looking at the top of the page, or sooner if they hurry
  const settled = () => { if (html.classList.contains("booting")) setTimeout(settled, 500); else setTimeout(begin, 2200); };
  if (document.readyState === "complete") settled();
  else window.addEventListener("load", settled);
  new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { urgent = true; begin(); } }, { rootMargin: "120% 0px" }).observe(board.stage);
}
// Between two steps of the work: wait until the page is still, so no scroll or animation stutters
async function breath() {
  const since = performance.now();
  const hurry = () => urgent && performance.now() - since > 200;
  const moving = () => performance.now() - scrolledAt < 300 || window.heroIntro?.busy || html.classList.contains("riding");
  do {
    await new Promise((done) => setTimeout(done, 40));
    if (!moving() && "requestIdleCallback" in window) await new Promise((done) => requestIdleCallback(done, { timeout: 400 }));
  } while (moving() && !hurry());
}

/* ---------- sizes, in world units (one unit = one key row) ---------- */
const CAP_H = 0.2;
const SEAT = 0.035;      // underside of a seated cap above the plate: the light escapes here
const TOP = SEAT + CAP_H;
const FLOOR = -0.3;
const RIM = 0.1;         // the deck around the keys

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const outCubic = (t) => 1 - (1 - t) ** 3;
const random = (amount) => (Math.random() - 0.5) * 2 * amount;

async function start() {
  await breath();
  const { stage, keys } = board;
  const removeBtn = document.getElementById("kbd-remove"), resetBtn = document.getElementById("kbd-reset");
  const canvas = document.createElement("canvas");
  canvas.className = "kbd-gl";
  canvas.setAttribute("aria-hidden", "true");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const lite = html.classList.contains("lite");
  renderer.setPixelRatio(lite ? 1.25 : clamp(window.devicePixelRatio, 1.5, 2)); // a little finer than the screen, so the names stay crisp
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  await breath();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(6, 1, 1, 400) /* a long lens: names near the edges stay straight */;

  /* ---------- light ---------- */
  // A tiny softbox studio, only there to be reflected in the caps and the metal
  const studio = new THREE.Scene();
  const panel = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  studio.background = new THREE.Color(0x1a1d26);
  panel(9, 3, 0, 7, -5, 7);
  panel(3, 7, -8, 3, 1, 4);
  panel(3, 7, 8, 2, 2, 2.5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  pmrem.dispose();
  await breath();

  const sky = new THREE.HemisphereLight(0xdfe6ff, 0x20222c, 0.7);
  const sun = new THREE.DirectionalLight(0xf6f8ff, 2.6);
  sun.position.set(-6, 12, -3.5); // from behind, so every cap throws its shadow toward you
  sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  scene.add(sky, sun, sun.target);

  /* ---------- shapes ---------- */
  // One ring of a rounded rectangle, seen from above
  function ring({ w, d, r, y, z = 0 }) {
    const out = [];
    const seg = 5;
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => {
      for (let i = 0; i <= seg; i++) {
        const a = (q + i / seg) * Math.PI / 2;
        out.push([sx * (w / 2 - r) + Math.cos(a) * r, y, z + sz * (d / 2 - r) + Math.sin(a) * r]);
      }
    });
    return out;
  }
  // Skin stretched over a stack of rings, closed at the last one
  function loft(rings, uv) {
    const pos = [], uvs = [], index = [];
    const n = ring(rings[0]).length;
    rings.forEach((r) => ring(r).forEach((p) => { pos.push(...p); uvs.push(...uv(p)); }));
    const last = rings.at(-1);
    const centre = [0, last.y - (last.sink || 0), last.z || 0];
    pos.push(...centre); uvs.push(...uv(centre));
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = k * n, b = a + n;
        index.push(a + i, b + i, a + j, b + i, b + j, a + j);
      }
    }
    const a = (rings.length - 1) * n, c = rings.length * n;
    for (let i = 0; i < n; i++) index.push(a + i, c, a + ((i + 1) % n));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  }
  // A keycap: a low tile with straight sides, soft edges and a barely hollow top
  function capShapes(w, d) {
    const H = CAP_H, R = 0.03, r = 0.12, dish = 0.01;
    const rings = [{ w: w - 0.02, d: d - 0.02, r, y: 0 }, { w, d, r, y: 0.015 }];
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * Math.PI / 2, inset = R * (1 - Math.cos(a));
      rings.push({ w: w - inset * 2, d: d - inset * 2, r: r - inset * 0.6, y: H - R + Math.sin(a) * R });
    }
    const iw = w - R * 2, id = d - R * 2;
    const bowl = (k, up) => ({ w: iw * k, d: id * k, r: Math.min(0.1, id * k * 0.4), y: H - dish * (1 - k * k) + up });
    [0.8, 0.4].forEach((k) => rings.push(bowl(k, 0)));
    const body = loft(rings, (p) => [0.5, p[1] / H]);
    const legend = loft([1, 0.8, 0.4].map((k) => bowl(k, 0.003)), (p) => [(p[0] + iw / 2) / iw, 1 - (p[2] + id / 2) / id]);
    return { body, legend, aspect: iw / id };
  }
  function roundedRect(w, h, r, target = new THREE.Shape()) {
    const x = -w / 2, y = -h / 2;
    target.moveTo(x + r, y);
    target.lineTo(x + w - r, y); target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
    target.lineTo(x + w, y + h - r); target.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    target.lineTo(x + r, y + h); target.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    target.lineTo(x, y + r); target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    return target;
  }
  const slab = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 10 }).rotateX(-Math.PI / 2);

  /* ---------- painted textures ---------- */
  const paint = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const dot = paint(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, "#fff"); fade.addColorStop(0.45, "rgb(255 255 255 / .55)"); fade.addColorStop(1, "rgb(255 255 255 / 0)");
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
  });
  const skirt = paint(4, 64, (g) => { // light catches the bottom of each cap's walls
    const run = g.createLinearGradient(0, 64, 0, 0);
    run.addColorStop(0, "#fff"); run.addColorStop(0.16, "#8a8a8a"); run.addColorStop(0.5, "#141414"); run.addColorStop(0.62, "#000");
    g.fillStyle = run; g.fillRect(0, 0, 4, 64);
  });

  /* ---------- materials that change with the theme ---------- */
  const deckMat = new THREE.MeshStandardMaterial({ roughness: 0.35, transparent: true, depthWrite: false });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false });
  const plateMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const shadowMat = new THREE.ShadowMaterial({ depthWrite: false });
  const glassMat = new THREE.MeshStandardMaterial({ roughness: 0.4, transparent: true });
  const wellMat = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.3, transparent: true, opacity: 0.55 });
  const hingeMat = new THREE.MeshStandardMaterial({ color: 0x3a3d45, roughness: 0.6 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xb4b8c1, roughness: 0.55 });
  const sensorMat = new THREE.MeshBasicMaterial({ color: 0x5c606b });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5f8dff, toneMapped: false, transparent: true, depthWrite: false });

  /* ---------- the Touch Bar ---------- */
  const screenCanvas = document.createElement("canvas");
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = sharp;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, transparent: true, depthWrite: false });
  let ink = "#F2F3F6", soft = "#A6ABB6"; // names and small text, set by theme()
  let said = ["", ""];
  let screenW = 7, screenH = 0.4;
  function drawScreen() {
    const w = S?.cols === 10 ? 2560 : 1536, h = Math.round((w * screenH) / screenW), narrow = screenW < 5;
    if (screenCanvas.width !== w || screenCanvas.height !== h) { screenCanvas.width = w; screenCanvas.height = h; screenTex.dispose(); }
    const g = screenCanvas.getContext("2d");
    g.clearRect(0, 0, w, h);
    const face = (weight, size) => `${weight} ${size}px Inter, system-ui, sans-serif`;
    if (!narrow) { // one line: name, then where it was used
      const size = Math.min(h * 0.42, w * 0.0165), pad = h * 0.4;
      g.textBaseline = "middle";
      g.font = face(600, size); g.fillStyle = ink;
      g.fillText(said[0], pad, h * 0.53);
      const x = pad + g.measureText(said[0]).width + size * 0.8;
      g.font = face(400, size); g.fillStyle = soft;
      g.fillText(said[1], x, h * 0.53, w - x - pad);
    } else {
      const pad = h * 0.14, small = h * 0.215;
      g.textBaseline = "top";
      g.font = face(600, h * 0.25); g.fillStyle = ink;
      g.fillText(said[0], pad, h * 0.15);
      g.font = face(400, small); g.fillStyle = soft;
      const lines = [];
      said[1].split(" ").forEach((word) => {
        const line = lines.length ? `${lines.at(-1)} ${word}` : word;
        if (lines.length && g.measureText(line).width <= w - pad * 2) lines[lines.length - 1] = line;
        else lines.push(word);
      });
      lines.slice(0, 2).forEach((line, i) => g.fillText(line, pad, h * 0.46 + i * small * 1.18, w - pad * 2));
    }
    screenTex.needsUpdate = true;
  }

  /* ---------- the wide key: what it does changes when the caps are off ---------- */
  const actionCanvas = document.createElement("canvas");
  const actionTex = new THREE.CanvasTexture(actionCanvas);
  actionTex.colorSpace = THREE.SRGBColorSpace;
  actionTex.anisotropy = sharp;
  const actionMat = new THREE.MeshBasicMaterial({ map: actionTex, toneMapped: false, transparent: true, depthWrite: false });
  function drawAction() {
    actionCanvas.width = 768; actionCanvas.height = 268;
    const g = actionCanvas.getContext("2d");
    g.font = "500 54px Inter, system-ui, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = ink;
    g.fillText(board.loose ? "Put them back" : "Remove keycaps", 384, 138);
    actionTex.needsUpdate = true;
  }

  /* ---------- names and logos on the caps: all 28 on one sheet ---------- */
  const TILE = 256;
  const sheet = document.createElement("canvas");
  const sheetTex = new THREE.CanvasTexture(sheet);
  sheetTex.colorSpace = THREE.SRGBColorSpace;
  sheetTex.anisotropy = sharp;
  const legendMat = new THREE.MeshBasicMaterial({ map: sheetTex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const logos = new Map();
  let capAspect = 1.5;
  const brandOf = (key) => getComputedStyle(key.slot).getPropertyValue("--brand").trim() || "#5B7BFF";
  function drawSheet() {
    const th = Math.round(TILE / capAspect);
    sheet.width = TILE * 7; sheet.height = th * 4;
    sheetTex.dispose();
    const g = sheet.getContext("2d");
    keys.forEach((key, i) => {
      const x = (i % 7) * TILE, y = Math.floor(i / 7) * th;
      const tall = capAspect < 1.25;
      const words = tall && key.name.includes(" ") ? key.name.split(" ") : [key.name];
      let size = tall ? 50 : 38;
      do { g.font = `500 ${size}px Inter, system-ui, sans-serif`; size -= 1; } while (size > 24 && words.some((word) => g.measureText(word).width > TILE - 20));
      g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillStyle = ink;
      const base = y + th - (tall ? 20 : 26) - (words.length - 1) * size;
      words.forEach((word, n) => g.fillText(word, x + TILE / 2, base + n * size));
      const logo = logos.get(key);
      if (!logo) return;
      const top = y + (tall ? 16 : 22), room = base - size - top;
      const s = Math.min(room, 100);
      const own = document.createElement("canvas");
      own.width = own.height = 256;
      const o = own.getContext("2d", { willReadFrequently: true });
      const fit = Math.min(256 / logo.img.width, 256 / logo.img.height);
      o.drawImage(logo.img, (256 - logo.img.width * fit) / 2, (256 - logo.img.height * fit) / 2, logo.img.width * fit, logo.img.height * fit);
      if (logo.flat) { o.globalCompositeOperation = "source-in"; o.fillStyle = brandOf(key); o.fillRect(0, 0, 256, 256); }
      // Smoked keys: a dark logo is lightened until it reads. White keys: a pale one is darkened a little
      const { data } = o.getImageData(0, 0, 256, 256);
      let light = 0, solid = 0;
      for (let n = 0; n < data.length; n += 64) if (data[n + 3] > 128) { light += (data[n] * 0.21 + data[n + 1] * 0.72 + data[n + 2] * 0.07) / 255; solid++; }
      const shade = light / (solid || 1), dim = 0.42 - shade;
      if (!html.classList.contains("dark")) {
        if (shade > 0.62) { o.globalCompositeOperation = "source-atop"; o.fillStyle = `rgb(20 30 60 / ${(shade - 0.62) * 0.7})`; o.fillRect(0, 0, 256, 256); }
      } else if (dim > 0) { o.globalCompositeOperation = "source-atop"; o.fillStyle = `rgb(255 255 255 / ${Math.min(0.92, dim * (logo.flat ? 2.3 : 1.3))})`; o.fillRect(0, 0, 256, 256); }
      g.drawImage(own, x + (TILE - s) / 2, top + (room - s) / 2, s, s);
    });
    sheetTex.needsUpdate = true;
  }
  async function loadLogos() {
    await Promise.allSettled(keys.map(async (key) => {
      const box = key.slot.querySelector(".key-logo");
      const img = box.querySelector("img"), mask = box.querySelector(".tech-mask"), svg = box.querySelector("svg");
      let source;
      if (svg) {
        source = svg.outerHTML.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"').replace(/ aria-hidden="true"/, "");
      } else {
        const url = img ? img.src : mask.style.getPropertyValue("--logo").match(/url\(["']?(.*?)["']?\)/)[1];
        const reply = await fetch(url);
        if (!reply.ok) throw new Error(url);
        source = await reply.text();
      }
      // Give the drawing a size of its own; some browsers refuse to paint an SVG without one
      const doc = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
      if (!doc.getAttribute("viewBox")) doc.setAttribute("viewBox", `0 0 ${parseFloat(doc.getAttribute("width")) || 24} ${parseFloat(doc.getAttribute("height")) || 24}`);
      const [, , vw, vh] = doc.getAttribute("viewBox").split(/[\s,]+/).map(Number);
      doc.setAttribute("width", 256); doc.setAttribute("height", (256 * vh) / vw);
      const picture = new Image();
      const link = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }));
      picture.src = link;
      await picture.decode();
      URL.revokeObjectURL(link);
      logos.set(key, { img: picture, flat: !img });
    }));
    drawSheet();
  }

  /* ---------- the board (rebuilt when the number of columns changes) ---------- */
  const caps = keys.map((key) => ({
    key, group: new THREE.Group(), glow: null, body: null, legend: null,
    x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0,      // where it is now
    press: 0, pressV: 0, lit: 0, lift: 0,
    flight: null, seen: undefined, order: 0,
  }));
  const capOf = new Map(caps.map((c) => [c.key, c]));
  const parts = new THREE.Group();
  scene.add(parts, ...caps.map((c) => c.group));
  let S = null;               // sizes of the current board
  let switches = null, sensor = null, target = null, halo = null;
  let orders = 0;

  function build(cols) {
    parts.traverse((o) => o.geometry?.dispose());
    parts.clear();
    const rows = Math.ceil(keys.length / cols);
    const wide = cols >= 7, full = cols === 10; // full: 28 keys and the wide one fill three rows exactly
    const px = wide ? 1.32 : 1.02;
    const barH = wide ? 0.5 : 0.78, pod = barH + 0.1; // the row behind the keys: Touch Bar and Touch ID
    const keysW = cols * px, keysD = rows, wellD = keysD + pod;
    const bw = keysW + 0.62, bd = wellD + 0.6;
    const oz = pod / 2;
    S = { cols, rows, px, keysW, keysD, bw, bd, oz, w: px - 0.1, d: 0.9 };
    S.spots = keys.map((_, i) => ({ x: ((i % cols) - (cols - 1) / 2) * px, z: (Math.floor(i / cols) - (rows - 1) / 2) + oz }));
    const add = (geometry, material, cast = false, receive = false, order = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
      parts.add(m);
      return m;
    };

    // deck: one sheet of glass, a darker well for the keys and a bright line round the edge
    const base = add(slab(roundedRect(bw, bd, 0.42), 0.2, 0.05), deckMat, true, false, -0.9);
    base.position.y = FLOOR + 0.05;
    const plate = add(new THREE.ShapeGeometry(roundedRect(keysW + 0.16, wellD + 0.16, 0.2), 8).rotateX(-Math.PI / 2), plateMat, false, false, -0.8);
    plate.position.y = 0.012;
    const line = (w, d, r, t) => {
      const shape = roundedRect(w, d, r);
      shape.holes.push(roundedRect(w - t * 2, d - t * 2, r - t, new THREE.Path()));
      return new THREE.ShapeGeometry(shape, 12).rotateX(-Math.PI / 2);
    };
    add(line(bw - 0.03, bd - 0.03, 0.4, 0.022), rimMat, false, false, -0.7).position.y = 0.014;

    // The bar for the text. Beside it, or as the wide key after the last tool, the key you can press
    const idW = full ? S.px * 2 - 0.1 : wide ? S.w : 0.72, barW = full ? keysW - 0.1 : keysW - 0.2 - idW, zBar = -wellD / 2 + 0.05 + barH / 2;
    const tile = (w, d = barH) => slab(roundedRect(w, d, 0.11), CAP_H - 0.04, 0.02);
    const bar = add(tile(barW), glassMat, true, true);
    bar.position.set(-keysW / 2 + 0.05 + barW / 2, SEAT + 0.02, zBar);
    screenW = barW - 0.12; screenH = barH - 0.08;
    const face = add(new THREE.PlaneGeometry(screenW, screenH).rotateX(-Math.PI / 2), screenMat, false, false, 2);
    face.position.set(bar.position.x, TOP + 0.004, zBar);
    sensor = new THREE.Group();
    const idKey = new THREE.Mesh(tile(idW, full ? S.d : barH), glassMat);
    idKey.castShadow = idKey.receiveShadow = true;
    const mark = full
      ? new THREE.Mesh(new THREE.PlaneGeometry(idW, idW * 268 / 768).rotateX(-Math.PI / 2), actionMat)
      : new THREE.Mesh(new THREE.RingGeometry(0.135, 0.155, 40).rotateX(-Math.PI / 2), sensorMat);
    mark.position.y = CAP_H - 0.014; mark.renderOrder = 2;
    sensor.add(idKey, mark);
    if (full) sensor.position.set(keysW / 2 - 0.05 - idW / 2, SEAT + 0.02, S.spots.at(-1).z);
    else sensor.position.set(keysW / 2 - 0.05 - idW / 2, SEAT + 0.02, zBar);
    parts.add(sensor);

    // hinges and rubber domes, seen when caps are off
    switches = new THREE.Group();
    const m4 = new THREE.Matrix4();
    const many = (geometry, material, y) => {
      const mesh = new THREE.InstancedMesh(geometry, material, keys.length);
      S.spots.forEach((s, i) => mesh.setMatrixAt(i, m4.makeTranslation(s.x, y, s.z)));
      mesh.castShadow = true;
      switches.add(mesh);
    };
    many(new THREE.BoxGeometry(S.w, 0.02, S.d), wellMat, 0.02);
    many(new THREE.BoxGeometry(0.52, 0.04, 0.46), hingeMat, 0.045);
    many(new THREE.CylinderGeometry(0.1, 0.14, 0.07, 20), domeMat, 0.095);
    parts.add(switches);

    // desk: only the shadow is drawn, the page stays the background
    const desk = add(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), shadowMat, false, true);
    desk.position.y = FLOOR; desk.renderOrder = -1;

    // outlines: the switch a cap would land on, and the cap in focus
    const outline = roundedRect(S.w + 0.1, S.d + 0.1, 0.17);
    outline.holes.push(roundedRect(S.w, S.d, 0.12, new THREE.Path()));
    const ringGeometry = new THREE.ShapeGeometry(outline, 8).rotateX(-Math.PI / 2);
    target = add(ringGeometry, ringMat); target.renderOrder = 5; target.visible = false;
    halo = add(ringGeometry, ringMat); halo.renderOrder = 5; halo.visible = false;

    // caps
    const { body, legend, aspect } = capShapes(S.w, S.d);
    capAspect = aspect;
    caps[0].body?.geometry.dispose();
    caps.forEach((c, i) => {
      c.legend?.geometry.dispose();
      c.group.clear();
      const material = c.body?.material || new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0, emissiveMap: skirt, transparent: true });
      c.body = new THREE.Mesh(body, material);
      c.body.castShadow = true; c.body.receiveShadow = true;
      c.body.userData.cap = c;
      const own = legend.clone(), uv = own.attributes.uv;
      for (let n = 0; n < uv.count; n++) uv.setXY(n, ((i % 7) + uv.getX(n)) / 7, 1 - (Math.floor(i / 7) + 1 - uv.getY(n)) / 4);
      c.legend = new THREE.Mesh(own, legendMat);
      c.legend.renderOrder = 2;
      c.glow = new THREE.Mesh(new THREE.PlaneGeometry(S.w * 1.7, S.d * 1.8).rotateX(-Math.PI / 2),
        c.glow?.material || new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false, toneMapped: false }));
      c.glow.renderOrder = 1;
      c.group.add(c.body, c.legend, c.glow);
      c.seen = undefined;
    });

    const reach = Math.max(bw, bd) * 1.15;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40 });
    sun.shadow.camera.updateProjectionMatrix();
    theme();
  }

  function theme() {
    const dark = html.classList.contains("dark");
    ink = dark ? "#F2F3F6" : "#1C1F28"; soft = dark ? "#A9AFBD" : "#4E5566";
    renderer.toneMappingExposure = dark ? 1.05 : 1.2;
    sky.intensity = dark ? 0.55 : 2.2;
    sun.intensity = dark ? 1.5 : 2.4;
    scene.environmentIntensity = dark ? 0.4 : 0.9;
    deckMat.color.set(dark ? 0x8d98b3 : 0xffffff); deckMat.opacity = dark ? 0.2 : 0.55;
    rimMat.opacity = dark ? 0.34 : 0.95;
    plateMat.color.set(dark ? 0x05070c : 0x8fa0c8); plateMat.opacity = dark ? 0.42 : 0.2;
    glassMat.color.set(dark ? 0x1b1f29 : 0xffffff); glassMat.opacity = dark ? 0.8 : 0.86;
    wellMat.color.set(dark ? 0x0a0c12 : 0xb9c3dc);
    sensorMat.color.set(dark ? 0x7d8494 : 0x6a7285);
    shadowMat.opacity = dark ? 0.34 : 0.12;
    caps.forEach((c) => {
      c.body.material.color.set(dark ? 0x1b1f29 : 0xffffff);
      c.body.material.opacity = dark ? 0.8 : 0.86;
      c.body.material.emissive.set(dark ? 0xdfe7ff : 0x5b7bff);
      c.glow.material.color.set(dark ? 0xe8eeff : 0x5b7bff);
      c.glow.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    });
    drawScreen(); drawAction();
    drawSheet();
  }

  /* ---------- where things may lie on the desk ---------- */
  // Wide screens: beside the board. Narrow ones: in front of it.
  let sides = true, field = null;
  function measureField() {
    const { bw, bd, w } = S;
    if (sides) field = { x: bw / 2 + 3 * (w + 0.2) + 0.25, z0: -bd / 2 - 0.05, z1: bd / 2 + (S.cols === 10 ? 0.9 : 0.3) };
    else {
      const across = Math.floor((bw + 0.1) / (w + 0.06)), rows = Math.ceil(keys.length / across);
      field = { x: bw / 2 + 0.05, z0: -bd / 2, z1: bd / 2 + 0.4 + rows * 1.06, across, rows };
    }
  }
  const spread = () => ({ x0: -field.x + S.w / 2, x1: field.x - S.w / 2, z0: field.z0 + S.d / 2, z1: field.z1 - S.d / 2 });
  const toWorld = (at) => { const s = spread(); return { x: lerp(s.x0, s.x1, at.x), z: lerp(s.z0, s.z1, at.y) }; };
  const toShare = (x, z, r) => { const s = spread(); return { x: clamp((x - s.x0) / (s.x1 - s.x0), 0, 1), y: clamp((z - s.z0) / (s.z1 - s.z0), 0, 1), r }; };
  function scatter() {
    const cells = [];
    if (sides) {
      const step = S.w + 0.2, rows = 5, down = (field.z1 - field.z0 - S.d - 0.1) / (rows - 1);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 3; col++) {
          const x = S.bw / 2 + 0.22 + S.w / 2 + col * step, z = field.z0 + S.d / 2 + 0.05 + row * down;
          cells.push([-x, z]);
          if (row || !col || S.cols === 10) cells.push([x, z]); // otherwise the button sits in the top right corner
        }
      }
    } else {
      for (let n = 0; n < keys.length; n++) {
        const col = n % field.across, row = Math.floor(n / field.across);
        cells.push([(col - (field.across - 1) / 2) * ((S.bw - 0.02) / field.across), S.bd / 2 + 0.4 + S.d / 2 + row * 1.06]);
      }
    }
    return cells.slice(0, keys.length).map(([x, z]) => toShare(x + random(0.06), z + random(0.04), random(sides ? 4 : 2)));
  }
  // Loose caps rest on the desk, on the board, or on each other
  function restAll() {
    const lying = caps.filter((c) => typeof c.key.at !== "number").sort((a, b) => a.order - b.order);
    const done = [];
    lying.forEach((c) => {
      const p = toWorld(c.key.at);
      let y = FLOOR + 0.005;
      if (Math.abs(p.x) < S.bw / 2 + S.w * 0.35 && Math.abs(p.z) < S.bd / 2 + S.d * 0.35) y = TOP + 0.03;
      done.forEach((o) => { if (Math.abs(o.x - p.x) < S.w * 0.72 && Math.abs(o.z - p.z) < S.d * 0.72) y = Math.max(y, o.y + CAP_H * 0.93); });
      const spot = { ...p, y, ry: -(c.key.at.r || 0) * Math.PI / 180 };
      done.push(spot);
      c.rest = spot;
    });
    caps.forEach((c) => { if (typeof c.key.at === "number") c.rest = { ...S.spots[c.key.at], y: SEAT, ry: 0, seat: true }; });
  }

  // Send every cap whose place changed to its new place
  let tossing = false;
  function sync(quiet = false) {
    caps.forEach((c) => { if (c.seen !== c.key.at && typeof c.key.at !== "number") c.order = ++orders; });
    restAll();
    const moved = caps.filter((c) => c.seen !== c.key.at || (!c.flight && !c.held && Math.abs(c.y - c.rest.y) > 0.01));
    moved.forEach((c, n) => {
      const first = c.seen === undefined;
      c.seen = c.key.at;
      if (quiet || reduce || first) { settleAt(c); return; }
      const far = Math.hypot(c.rest.x - c.x, c.rest.z - c.z), big = moved.length > 6;
      c.flight = {
        t: -n * (big ? 0.022 : 0), dur: big ? 0.6 + far * 0.02 : 0.22 + far * 0.035,
        from: { x: c.x, y: c.y, z: c.z, rx: c.rx, ry: c.ry, rz: c.rz },
        peak: big ? 0.9 + Math.random() * 0.4 : Math.min(1.6, far * 0.16),
        
      };
    });
    tossing = moved.length > 6;
    wake();
  }
  function settleAt(c) {
    Object.assign(c, { x: c.rest.x, y: c.rest.y, z: c.rest.z, rx: 0, ry: c.rest.ry, rz: 0, flight: null });
  }

  /* ---------- camera ---------- */
  const view = { loose: 0, enter: 0, x: 0, y: 0, toX: 0, toY: 0 };
  let homePose = null, loosePose = null;
  const v = new THREE.Vector3();
  function aim(pose, yaw, pitch, far = 1) {
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(pose.d * far).add(pose.look);
    camera.lookAt(pose.look);
    camera.updateMatrixWorld();
  }
  // Move in until the given points just fill the picture
  function frameUp(points, yaw, pitch, aspect, margin) {
    const pose = { look: new THREE.Vector3(), d: 60, yaw, pitch };
    camera.clearViewOffset();
    camera.aspect = aspect; camera.updateProjectionMatrix();
    let ratio = 1;
    for (let i = 0; i < 14; i++) {
      aim(pose, yaw, pitch);
      let l = 9, r = -9, b = 9, t = -9;
      points.forEach((p) => { v.set(...p).project(camera); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); });
      const half = Math.tan((camera.fov * Math.PI) / 360) * pose.d;
      pose.look.addScaledVector(v.setFromMatrixColumn(camera.matrixWorld, 0), ((l + r) / 2) * half * aspect);
      pose.look.addScaledVector(v.setFromMatrixColumn(camera.matrixWorld, 1), ((b + t) / 2) * half);
      pose.d *= lerp(1, Math.max((r - l) / 2, (t - b) / 2) / margin, 0.9);
      ratio = (t - b) / ((r - l) * aspect);
    }
    pose.ratio = ratio; // height over width of what has to fit
    return pose;
  }
  const corners = (x, z0, z1, top) => [[-x, FLOOR, z0], [x, FLOOR, z0], [-x, FLOOR, z1], [x, FLOOR, z1], [-x, top, z0], [x, top, z0], [-x, top, z1], [x, top, z1]];
  // The canvas reaches a little below and beside the area the board is fitted into, so its glow and
  // shadow fade out instead of being cut off
  let width = 0, height = 0, below = 0, beside = 0;
  function lens() {
    const w = width - beside * 2, h = height - below;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -beside, 0, width, height);
  }
  function poses(aspect) {
    const phone = S.cols === 4;
    homePose = frameUp(corners(S.bw / 2, -S.bd / 2, S.bd / 2, TOP), 0, phone ? 1.25 : 1.12, aspect, phone ? 0.97 : S.cols === 10 ? 1 : 0.93);
    loosePose = frameUp(corners(field.x, field.z0, field.z1, TOP), 0, 1.25, aspect, 0.97);
  }
  const columns = () => (window.innerWidth >= 1200 ? 10 : window.innerWidth > 700 ? 7 : 4);
  function layout() {
    const cols = columns();
    sides = window.innerWidth >= 1200;
    const rebuilt = !S || S.cols !== cols;
    if (rebuilt) build(cols);
    measureField();
    beside = Math.max(0, Math.floor(stage.getBoundingClientRect().left));
    stage.style.setProperty("--beside", `${beside}px`);
    const w = canvas.clientWidth;
    if (!w) return;
    below = parseFloat(getComputedStyle(canvas).getPropertyValue("--below")) || 0;
    // Narrow layouts have no height to fill, so the picture decides its own
    if (!sides) {
      poses(1.4);
      let h = (w - beside * 2) * (board.loose ? loosePose : homePose).ratio * 1.03;
      if (!board.loose && window.innerWidth >= 900) h = Math.min(h, Math.max(260, window.innerHeight * 0.56));
      stage.style.setProperty("--gl-h", `${Math.round(h)}px`);
    }
    const h = canvas.clientHeight;
    if (w !== width || h !== height) { width = w; height = h; renderer.setSize(w, h, false); }
    poses((w - beside * 2) / (h - below));
    lens();
    sync(true);
    draw();
  }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), hitPoint = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(ndc, camera);
  };
  const capUnder = (e) => { point(e); return ray.intersectObjects(caps.map((c) => c.body), false)[0]?.object.userData.cap || null; };
  const onPlane = (y) => { plane.constant = -y; return ray.ray.intersectPlane(plane, hitPoint); };
  const sensorUnder = () => ray.intersectObject(sensor, true).length > 0;
  function socketNear(x, z) {
    let best = -1, bestD = 1;
    S.spots.forEach((s, i) => {
      const d = Math.hypot((x - s.x) / (S.px * 0.62), (z - s.z) / 0.66);
      if (d < bestD) { best = i; bestD = d; }
    });
    return best;
  }

  let hovered = null, drag = null, skipClick = false;
  function hover(c) {
    if (hovered === c) return;
    if (hovered) board.hold(hovered.key, false);
    hovered = c;
    if (c && !board.loose) board.hold(c.key, true);
    else board.show(c ? c.key : board.picked);
    wake();
  }
  canvas.addEventListener("pointermove", (e) => {
    if (drag && e.pointerId === drag.id) {
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        drag.moved = true;
        board.pick(null);
        if (hovered) { board.hold(hovered.key, false); hovered = null; }
        if (!board.loose) board.setLoose(true);
        board.show(drag.cap.key);
        drag.cap.held = true; drag.cap.flight = null;
        canvas.classList.add("is-grabbing");
      }
      point(e);
      wake();
      return;
    }
    if (e.pointerType !== "mouse") return;
    const c = capUnder(e);
    hover(c);
    canvas.classList.toggle("is-over", !!c || sensorUnder());
    if (!reduce) {
      view.toX = ndc.x; view.toY = ndc.y;
      wake();
    }
  });
  canvas.addEventListener("pointerleave", () => { if (!drag) { hover(null); view.toX = view.toY = 0; wake(); } });
  canvas.addEventListener("pointerdown", (e) => {
    skipClick = false;
    if (e.button || drag) return;
    // A finger only drags once the caps are off, so swiping over the board still scrolls the page
    if (!board.loose && e.pointerType !== "mouse") return;
    const cap = capUnder(e);
    if (!cap) return;
    onPlane(cap.y + CAP_H * 0.6);
    drag = { cap, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, dx: cap.x - hitPoint.x, dz: cap.z - hitPoint.z, touch: e.pointerType !== "mouse", spot: -1 };
    canvas.setPointerCapture(e.pointerId);
  });
  // Grabbing a loose cap must not scroll the page underneath
  canvas.addEventListener("touchstart", (e) => { if (board.loose && e.touches.length === 1 && capUnder(e.touches[0])) e.preventDefault(); }, { passive: false });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { cap, moved, spot, touch } = drag;
    drag = null;
    canvas.classList.remove("is-grabbing");
    if (!moved) { if (touch && e.type === "pointerup") tapped(cap); return; }
    skipClick = true;
    cap.held = false;
    target.visible = false;
    cap.seen = null; // fly from the hand, even back to where it was
    if (spot >= 0) board.placeOn(cap.key, spot);
    else board.placeAt(cap.key, toShare(cap.x, cap.z, random(8)));
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  function tapped(cap) {
    if (!board.loose) { board.press(cap.key); return; }
    if (board.picked === cap.key) board.pick(null);
    else if (board.picked && typeof cap.key.at === "number") board.placeOn(board.picked, cap.key.at);
    else board.pick(cap.key);
    wake();
  }
  canvas.addEventListener("click", (e) => {
    if (skipClick) { skipClick = false; return; }
    const cap = capUnder(e);
    if (cap) { tapped(cap); return; }
    if (sensorUnder()) { 
      if (S.cols !== 10) { board.wave(); return; }
      (board.loose ? resetBtn : removeBtn).click();
      document.activeElement.blur(); // those buttons only show themselves to Tab
      return;
    }
    if (!board.picked) return;
    // With a cap picked up, a click on a switch or on the desk puts it down there
    let p = onPlane(0.2);
    const i = p ? socketNear(p.x, p.z) : -1;
    if (i >= 0) { board.placeOn(board.picked, i); return; }
    p = onPlane(FLOOR);
    if (p) board.placeAt(board.picked, toShare(p.x, p.z, random(8)));
  });
  stage.addEventListener("focusin", () => wake());
  stage.addEventListener("focusout", () => wake());

  /* ---------- animation ---------- */
  let raf = 0, last = 0, ready = false, onScreen = false;
  const kicks = [];
  function kick(c, delay, flash = true) { kicks.push({ c, at: performance.now() + delay, flash }); wake(); }
  function wave() {
    if (reduce) return;
    caps.forEach((c) => { if (typeof c.key.at === "number") kick(c, 60 + ((c.x + S.keysW / 2) / S.keysW) * 620 + (c.z - S.oz) * 22); });
  }
  let entering = null;
  // Arrival: the board tips up toward you while the keys drop in, left to right
  function enter() {
    if (reduce) { draw(); return; }
    view.enter = 1;
    entering = { t: 0 };
    caps.forEach((c) => {
      if (typeof c.key.at !== "number") return;
      const n = c.key.at % S.cols + Math.floor(c.key.at / S.cols) * 0.7;
      c.x = c.rest.x; c.z = c.rest.z; c.y = 1.5;
      c.flight = { t: -0.1 - n * 0.055, dur: 0.38, from: { x: c.x, y: c.y, z: c.z, rx: 0, ry: 0, rz: 0 }, peak: 0, fall: true };
      c.group.visible = false;
    });
    wake();
  }

  const quick = (rate, dt) => 1 - Math.exp(-rate * dt);
  // Returns true while anything still moves
  function advance(dt, now) {
    let busy = false;
    const near = (a, b, e = 0.002) => Math.abs(a - b) < e;

    if (entering) {
      entering.t += dt / 1.5;
      view.enter = 1 - outCubic(clamp(entering.t, 0, 1));
      busy = true;
      if (entering.t >= 1) { entering = null; view.enter = 0; }
    }
    const looseTo = board.loose ? 1 : 0;
    view.loose = reduce ? looseTo : lerp(view.loose, looseTo, quick(5.5, dt));
    if (near(view.loose, looseTo, 0.001)) view.loose = looseTo; else busy = true;
    const calm = drag?.moved ? 0 : 1;
    view.x = lerp(view.x, view.toX * calm, quick(5, dt));
    view.y = lerp(view.y, view.toY * calm, quick(5, dt));
    if (!near(view.x, view.toX * calm, 0.003) || !near(view.y, view.toY * calm, 0.003)) busy = true;

    for (let i = kicks.length - 1; i >= 0; i--) {
      if (kicks[i].at > now) { busy = true; continue; }
      const { c, flash } = kicks[i];
      kicks.splice(i, 1);
      c.pressV = -2.6;
      if (flash) c.lit = 1;
    }
    caps.forEach((c) => {
      const { key } = c;
      if (c.held) {
        // follow the pointer at hand height, leaning into the movement
        ray.setFromCamera(ndc, camera);
        if (onPlane(0.75 + CAP_H * 0.6)) {
          const s = spread();
          const tx = clamp(hitPoint.x + drag.dx, s.x0, s.x1), tz = clamp(hitPoint.z + drag.dz, s.z0, s.z1);
          const vx = tx - c.x, vz = tz - c.z, k = reduce ? 1 : quick(26, dt);
          c.x += vx * k; c.z += vz * k; c.y = lerp(c.y, 0.75, reduce ? 1 : quick(16, dt));
          c.rz = lerp(c.rz, clamp(-vx * 0.4, -0.28, 0.28), quick(12, dt));
          c.rx = lerp(c.rx, clamp(vz * 0.4, -0.28, 0.28), quick(12, dt));
          c.ry = lerp(c.ry, 0, quick(12, dt));
          if (Math.abs(vx) + Math.abs(vz) > 0.004 || !near(c.y, 0.75, 0.01) || Math.abs(c.rz) + Math.abs(c.rx) > 0.005) busy = true;
          drag.spot = socketNear(tx, tz);
          target.visible = drag.spot >= 0;
          if (target.visible) target.position.set(S.spots[drag.spot].x, 0.06, S.spots[drag.spot].z);
        }
      } else if (c.flight) {
        busy = true;
        const f = c.flight;
        f.t += dt / f.dur * (f.t < 0 ? f.dur : 1); // the wait before take-off is in seconds
        if (f.t >= 0) {
          c.group.visible = true;
          const t = Math.min(1, f.t), e = f.fall ? t * t : smooth(t), level = 1 - e;
          c.x = lerp(f.from.x, c.rest.x, e); c.z = lerp(f.from.z, c.rest.z, e);
          c.y = lerp(f.from.y, c.rest.y, e) + f.peak * 4 * t * (1 - t);
          c.rx = f.from.rx * level;
          c.rz = f.from.rz * level;
          c.ry = lerp(f.from.ry, c.rest.ry, e);
          if (t >= 1) {
            settleAt(c);
            if (c.rest.seat) { c.pressV = -2.4; if (f.fall || tossing) c.lit = 0.6; }
            else if (f.peak > 0.3) c.flight = { t: 0, dur: 0.16, from: { x: c.x, y: c.y, z: c.z, rx: 0, ry: c.ry, rz: 0 }, peak: 0.05 };
          }
        }
      }
      // travel of the switch: a stiff spring that clicks back with a small overshoot
      const down = key.down && c.rest.seat ? -0.07 : 0;
      if (reduce) c.press = down;
      else {
        const steps = Math.max(1, Math.ceil(dt / 0.008));
        for (let i = 0; i < steps; i++) {
          c.pressV += ((down - c.press) * 900 - c.pressV * 32) * (dt / steps);
          c.press = Math.max(-0.08, c.press + c.pressV * (dt / steps));
        }
      }
      if (near(c.press, down, 0.001) && Math.abs(c.pressV) < 0.02) { c.press = down; c.pressV = 0; } else busy = true;
      const lit = key.lit ? 1 : 0;
      c.lit = lerp(c.lit, lit, quick(lit > c.lit ? 28 : 4.5, dt));
      if (near(c.lit, lit, 0.004)) c.lit = lit; else busy = true;
      const lift = board.picked === key ? 0.3 : 0;
      c.lift = reduce ? lift : lerp(c.lift, lift, quick(14, dt));
      if (near(c.lift, lift)) c.lift = lift; else busy = true;
    });
    return busy;
  }

  const pose = { look: new THREE.Vector3(), d: 0 };
  function draw() {
    if (!homePose || !height) return;
    const m = smooth(view.loose), e = view.enter;
    pose.look.lerpVectors(homePose.look, loosePose.look, m);
    pose.d = lerp(homePose.d, loosePose.d, m);
    const turn = lerp(1, 0.3, m);
    aim(pose,
      lerp(homePose.yaw, loosePose.yaw, m) + view.x * (S.cols === 10 ? 0.03 : 0.1) * turn,
      lerp(homePose.pitch, loosePose.pitch, m) + view.y * 0.05 * turn - e * 0.5,
      1 + e * 0.12);

    let bare = false;
    const focus = document.activeElement?.matches?.(":focus-visible") ? document.activeElement : null;
    halo.visible = false;
    caps.forEach((c) => {
      const { group, key } = c;
      group.position.set(c.x, c.y + c.press + c.lift, c.z);
      group.rotation.set(c.rx, c.ry, c.rz);
      const seated = !!c.rest.seat && !c.held && !c.flight;
      if (!seated) bare = true;
      c.body.material.emissiveIntensity = (seated && html.classList.contains("dark") ? 0.16 : 0) + c.lit * 0.7;
      c.glow.visible = c.lit > 0.01;
      c.glow.material.opacity = c.lit * 0.6;
      c.glow.position.y = 0.02 - c.press;
      if (board.picked === key || focus === key.button) {
        halo.visible = true;
        halo.position.set(c.x, c.y + c.lift + CAP_H * 0.9, c.z);
        halo.rotation.y = c.ry;
      }
    });
    if (focus?.classList.contains("kbd-socket")) {
      const spot = S.spots[board.sockets.indexOf(focus)];
      target.visible = true; target.position.set(spot.x, TOP, spot.z);
    } else if (!drag?.moved) target.visible = false;
    switches.visible = bare;
    renderer.render(scene, camera);
  }

  function frame(now) {
    raf = 0;
    if (!onScreen) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const busy = advance(dt, now);
    draw();
    if (busy) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (raf || !onScreen || !ready) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) wake(); }, { rootMargin: "60px" }).observe(stage);

  /* ---------- hand over ---------- */
  await breath();
  build(columns());
  measureField();
  await breath();
  // Let the graphics chip prepare its programs in the background, then draw everything once
  poses(2);
  switches.visible = target.visible = halo.visible = true;
  restAll();
  caps.forEach(settleAt);
  await renderer.compileAsync(scene, camera);
  await breath();
  renderer.setSize(320, 160, false);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  await loadLogos();
  await breath();
  ready = true;
  stage.append(canvas);
  stage.classList.add("is-gl");
  board.attach({
    sync, wake, wave, enter, scatter,
    loosen: () => { drawAction(); layout2(); wake(); },
    screen: (title, info) => {
      said = [title, info];
      if (S) drawScreen();
      wake();
    },
  });
  // Narrow layouts grow when the caps come off, so there is desk to put them on
  function layout2() { if (!sides) layout(); }

  new ResizeObserver(() => { if (canvas.clientWidth !== width || canvas.clientHeight !== height) layout(); }).observe(canvas);
  window.addEventListener("resize", layout);
  let wasDark = html.classList.contains("dark");
  new MutationObserver(() => {
    const dark = html.classList.contains("dark");
    if (dark === wasDark) return;
    wasDark = dark;
    theme(); draw();
  }).observe(html, { attributes: true, attributeFilter: ["class"] });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    canvas.remove();
    stage.classList.remove("is-gl");
    board.detach();
  });

  layout();
  (document.fonts?.ready || Promise.resolve()).then(() => { drawScreen(); drawAction(); drawSheet(); draw(); });
}

/* =========================================================
   HERO 3D INTRO  (ES module, loaded after main.js)
   A 3D engineer's desk in canvas.hero-3d (wood top, white legs, a whiteboard of
   maths behind). An original masked hero (black suit, blue panels, red glowing
   lines, white lenses) sits behind the monitor, which faces him, not you. The desk lamp is on in dark mode, off in light mode.

   First scroll down from the top plays (time-based, not scroll-scrubbed):
     1. name + intro slide away; he peeks out from behind the monitor
     2. he shoots a web at YOUR screen (splat across the view)
     3. bang: the web snaps your view toward him; it drifts round to the monitor, then zooms in
     4. into the screen, which hands off to the Who I am section
   Scrolling back up to the top plays it in reverse.

   main.js's paged scrolling calls window.heroIntro.intercept(dir, from, target).
   Everything is built from primitives; no model files.
   ========================================================= */
import * as THREE from "three";

const hero = document.getElementById("hero");
const canvas = hero?.querySelector(".hero-3d");
const sceneBox = hero?.querySelector(".hero-scene");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

if (hero && canvas && sceneBox && webglOk()) init();

function init() {
  hero.classList.add("has-3d");
  // main.js's older name drift ran once before this loaded; clear what it set.
  hero.querySelectorAll(".hero-kicker, .hero-name-roll").forEach((n) => { n.style.opacity = ""; n.style.translate = ""; });

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Capped: a full 2x canvas plus soft shadows was enough to crash Safari's tab.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 60);

  scene.add(new THREE.HemisphereLight(0xe4e9ff, 0x2a2430, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1de, 2.3);
  sun.position.set(-2.2, 4.5, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(768, 768);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1.5 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xcfe3ff, 1.2);
  rim.position.set(2.5, 2, -3);
  scene.add(rim);

  const mat = (color, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const glow = (color, intensity = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  const mesh = (geo, material, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // Box with softly rounded edges (clay look). w along x, h along y, d along z.
  const rbox = (w, h, d, r = 0.012) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: r * 0.6, bevelThickness: r * 0.6, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -h / 2, 0);
    return g;
  };
  const tube = (points, radius, material, parent) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(curve, 24, radius, 6), material, parent);
  };
  const canvasTex = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /* ---------- floor shadow catcher ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  /* ---------- desk: light wood top on white legs, rotated for the 3/4 view ---------- */
  const desk = new THREE.Group();
  desk.rotation.y = -0.55;
  scene.add(desk);

  const wood = mat(0xd2b48c, 0.55);
  const white = mat(0xe9eaee, 0.45);
  const metal = mat(0xbfc3ca, 0.35, { metalness: 0.5 });
  mesh(rbox(1.76, 0.04, 0.86, 0.015), wood, desk, 0, 0.755, 0);
  for (const x of [-0.82, 0.82]) {
    mesh(rbox(0.045, 0.73, 0.045, 0.01), white, desk, x, 0.365, 0.36);
    mesh(rbox(0.045, 0.73, 0.045, 0.01), white, desk, x, 0.365, -0.36);
    mesh(rbox(0.045, 0.045, 0.72, 0.01), white, desk, x, 0.1, 0);
  }

  /* monitor: screen faces -z (toward him); you see its silver back */
  const silver = mat(0xd5d8de, 0.35, { metalness: 0.3 });
  const monX = 0.08, monZ = 0.1;
  mesh(rbox(0.3, 0.02, 0.2, 0.02), silver, desk, monX, 0.785, monZ);
  mesh(rbox(0.05, 0.28, 0.04, 0.01), silver, desk, monX, 0.93, monZ + 0.05);
  const monitor = new THREE.Group();
  monitor.position.set(monX, 1.12, monZ);
  desk.add(monitor);
  mesh(rbox(0.84, 0.5, 0.036, 0.02), silver, monitor);
  mesh(rbox(0.22, 0.13, 0.03, 0.02), silver, monitor, 0, -0.02, 0.03);
  const SCREEN_W = 0.78, SCREEN_H = 0.44;
  const screenTex = canvasTex(2048, Math.round((2048 * SCREEN_H) / SCREEN_W));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.rotation.y = Math.PI;
  screen.position.z = -0.032; // in front of the bevelled body
  monitor.add(screen);

  // keyboard + mouse (his side)
  mesh(rbox(0.46, 0.02, 0.15, 0.015), white, desk, 0.04, 0.785, -0.24);
  mesh(new THREE.SphereGeometry(0.03, 20, 14).scale(1, 0.5, 1.4), white, desk, 0.38, 0.79, -0.24);

  // oscilloscope, screen toward you
  const scope = new THREE.Group();
  scope.position.set(0.6, 0.775, 0.12);
  scope.rotation.y = 0.35;
  desk.add(scope);
  mesh(rbox(0.36, 0.2, 0.22, 0.015), mat(0x8e959f, 0.5), scope, 0, 0.1, 0);
  const scopeTex = canvasTex(320, 200);
  const scopeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.12), new THREE.MeshBasicMaterial({ map: scopeTex, toneMapped: false }));
  scopeScreen.position.set(-0.06, 0.11, 0.118);
  scope.add(scopeScreen);
  for (const [x, y, c] of [[0.08, 0.15, 0xf2f2f2], [0.13, 0.15, 0xf2f2f2], [0.08, 0.07, 0xff5d5d], [0.13, 0.07, 0xffd166]]) {
    const k = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 16), mat(c, 0.4), scope, x, y, 0.118);
    k.rotation.x = Math.PI / 2;
  }
  tube([[0.12, 0.03, 0.1], [0.05, 0.0, 0.2], [-0.3, 0.0, 0.22], [-0.55, 0.02, 0.12]], 0.006, mat(0x2f7dff, 0.5), scope);

  // breadboard with chips, blinking LEDs and jumper wires, dev board beside it
  const bb = new THREE.Group();
  bb.position.set(-0.4, 0.775, 0.22);
  bb.rotation.y = 0.1;
  desk.add(bb);
  mesh(rbox(0.32, 0.02, 0.11, 0.006), mat(0xf6f4ee, 0.7), bb, 0, 0.01, 0);
  mesh(rbox(0.08, 0.014, 0.03, 0.003), mat(0x202227, 0.5), bb, -0.06, 0.026, 0);
  mesh(rbox(0.06, 0.014, 0.03, 0.003), mat(0x202227, 0.5), bb, 0.06, 0.026, 0);
  const leds = [];
  [0xff4d4d, 0x41f08a, 0x2fd9ff, 0xffc94d].forEach((c, i) => {
    const m = glow(c, 2);
    leds.push(m);
    mesh(new THREE.SphereGeometry(0.009, 12, 10), m, bb, -0.12 + i * 0.03, 0.03, 0.035);
  });
  tube([[-0.13, 0.02, -0.03], [-0.1, 0.07, -0.04], [-0.02, 0.02, -0.03]], 0.004, mat(0xff4d4d), bb);
  tube([[0.0, 0.02, -0.03], [0.05, 0.06, -0.05], [0.12, 0.02, -0.03]], 0.004, mat(0xffd166), bb);
  tube([[0.13, 0.02, 0.03], [0.19, 0.06, 0.02], [0.24, 0.01, -0.05]], 0.004, mat(0x41f08a), bb);
  mesh(rbox(0.12, 0.01, 0.08, 0.004), mat(0x0f6b6b, 0.5), bb, 0.27, 0.006, -0.06);
  mesh(rbox(0.035, 0.008, 0.035, 0.003), mat(0x202227, 0.4), bb, 0.27, 0.016, -0.06);

  // notebook + pen, mug
  const book = mesh(rbox(0.2, 0.012, 0.26, 0.004), mat(0x3d5a80, 0.6), desk, -0.62, 0.782, -0.12);
  book.rotation.y = 0.25;
  const pen = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 8), mat(0x202227, 0.4), desk, -0.6, 0.792, -0.12);
  pen.rotation.set(Math.PI / 2, 0, 0.9);
  const mug = new THREE.Group();
  mug.position.set(-0.68, 0.775, 0.24);
  desk.add(mug);
  mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 24), mat(0xf4f1ea, 0.35), mug, 0, 0.048, 0);
  const handle = mesh(new THREE.TorusGeometry(0.026, 0.007, 10, 20), mat(0xf4f1ea, 0.35), mug, 0.047, 0.05, 0);
  handle.rotation.y = Math.PI / 2;

  // desk lamp (white). On in dark mode, off in light mode (see applyTheme).
  const lamp = new THREE.Group();
  lamp.position.set(-0.8, 0.775, -0.3);
  desk.add(lamp);
  mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 28), white, lamp, 0, 0.012, 0);
  const a1 = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 10), white, lamp, 0.05, 0.21, 0);
  a1.rotation.z = -0.25;
  const a2 = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 10), white, lamp, 0.19, 0.47, 0);
  a2.rotation.z = 1.05;
  const shade = mesh(new THREE.ConeGeometry(0.08, 0.13, 24, 1, true), mat(0xf2f2f2, 0.4, { side: THREE.DoubleSide }), lamp, 0.33, 0.49, 0);
  shade.rotation.z = 2.3;
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  mesh(new THREE.SphereGeometry(0.03, 16, 12), bulbMat, lamp, 0.31, 0.465, 0);
  const bulb = new THREE.PointLight(0xffc977, 1.8, 2.2, 1.6);
  bulb.position.set(0.31, 0.44, 0);
  lamp.add(bulb);

  // whiteboard on the wall behind him, covered in maths and a circuit sketch
  const board = new THREE.Group();
  board.position.set(0.05, 1.36, -1.45);
  desk.add(board);
  const BW = 1.25, BH = 0.68;
  mesh(rbox(BW + 0.04, BH + 0.04, 0.025, 0.008), metal, board);
  const boardTex = canvasTex(1500, 820);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 }));
  boardFace.position.z = 0.024; // in front of the bevelled frame
  board.add(boardFace);
  mesh(rbox(BW * 0.6, 0.015, 0.05, 0.004), metal, board, 0, -BH / 2 - 0.02, 0.03); // marker tray
  [0x1f5fd6, 0xd63a3a, 0x222222].forEach((c, i) => {
    const mk = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), mat(c, 0.4), board, -0.2 + i * 0.05, -BH / 2 - 0.005, 0.035);
    mk.rotation.z = Math.PI / 2;
  });
  (function drawBoard() {
    const c = boardTex.image, g = c.getContext("2d");
    g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, c.width, c.height);
    const hand = '"Marker Felt", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
    const ink = { blue: "#1f4fbf", red: "#c62f2f", black: "#24262b", green: "#1f7a43" };
    const text = (s, x, y, size, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px ${hand}`; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
    g.lineCap = g.lineJoin = "round";
    text("V = I·R", 60, 110, 64, ink.blue, -0.02);
    text("τ = RC", 60, 200, 56, ink.black);
    text("H(s) = 1 / (1 + sRC)", 60, 300, 52, ink.red, 0.01);
    text("X(ω) = ∫ x(t) e^(−jωt) dt", 60, 400, 48, ink.black, -0.01);
    text("y[n] = Σ h[k]·x[n−k]", 60, 490, 48, ink.blue);
    text("f_c = 1 / 2πRC", 60, 580, 50, ink.green, 0.02);
    text("O(n log n)", 1120, 110, 50, ink.red, 0.03);
    text("x(t) = A sin(2πft + φ)", 820, 470, 44, ink.black, -0.015);
    text("P = V² / R", 1120, 760, 46, ink.blue);
    // RC low-pass circuit sketch
    g.strokeStyle = ink.black; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(800, 200); g.lineTo(860, 200);
    for (let i = 0; i < 6; i++) g.lineTo(875 + i * 20, i % 2 ? 230 : 170);
    g.lineTo(1000, 200); g.lineTo(1080, 200); g.lineTo(1080, 240);
    g.moveTo(1050, 240); g.lineTo(1110, 240); g.moveTo(1050, 262); g.lineTo(1110, 262);
    g.moveTo(1080, 262); g.lineTo(1080, 320); g.lineTo(800, 320);
    g.stroke();
    text("R", 905, 150, 40, ink.black); text("C", 1125, 262, 40, ink.black);
    text("Vin", 760, 190, 36, ink.blue); text("Vout", 1100, 190, 36, ink.blue);
    // sine wave plot with axes
    g.strokeStyle = ink.black; g.lineWidth = 4;
    g.beginPath(); g.moveTo(820, 560); g.lineTo(820, 760); g.lineTo(1080, 760); g.stroke();
    g.strokeStyle = ink.red; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= 250; x += 4) { const y = 660 - Math.sin(x / 25) * 60 * Math.exp(-x / 300); x ? g.lineTo(830 + x, y) : g.moveTo(830, y); }
    g.stroke();
    // block diagram
    g.strokeStyle = ink.green; g.lineWidth = 5;
    g.strokeRect(60, 640, 150, 80); g.strokeRect(330, 640, 150, 80);
    g.beginPath(); g.moveTo(210, 680); g.lineTo(320, 680); g.lineTo(300, 666); g.moveTo(320, 680); g.lineTo(300, 694); g.stroke();
    text("ADC", 95, 695, 40, ink.green); text("MCU", 362, 695, 40, ink.green);
    boardTex.needsUpdate = true;
  })();

  // office chair (dark grey fabric)
  const chair = new THREE.Group();
  const CHAIR = new THREE.Vector3(0.06, 0, -0.78);
  chair.position.copy(CHAIR);
  desk.add(chair);
  const chairMat = mat(0x3a3d45, 0.8);
  mesh(rbox(0.46, 0.07, 0.44, 0.03), chairMat, chair, 0, 0.45, 0);
  mesh(rbox(0.44, 0.62, 0.06, 0.04), chairMat, chair, 0, 0.82, -0.24);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), metal, chair, 0, 0.23, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = mesh(rbox(0.26, 0.025, 0.04, 0.01), metal, chair, Math.cos(a) * 0.12, 0.04, Math.sin(a) * 0.12);
    leg.rotation.y = -a;
  }

  /* ---------- the hero: original masked design, seated, facing the monitor (+z) ----------
     Black woven suit (fabric normal map + cloth sheen), blue rubber panels, red glowing
     lines, white lenses and chip emblem. Gloves with fingers, wrist web-shooters. */
  const SUIT = 0x15161b;    // black
  const PANEL = 0x1d3f9e;   // blue
  const LINE = 0xff2f45;    // red glow
  function fabricNormalMap() {
    // Height field of tiny raised hexagons with grooves, turned into a normal map.
    const N = 256, hgt = new Float32Array(N * N);
    const s = 16, hx = s * Math.sqrt(3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const row = Math.round(y / (s * 1.5));
      const cx = Math.round((x - (row % 2) * hx / 2) / hx) * hx + (row % 2) * hx / 2;
      const cy = row * s * 1.5;
      const d = Math.hypot(x - cx, y - cy) / s;
      hgt[y * N + x] = Math.max(0, 1 - Math.max(0, d - 0.55) * 4);
    }
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d"), img = g.createImageData(N, N);
    const at = (x, y) => hgt[((y + N) % N) * N + ((x + N) % N)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 1.6, dy = (at(x, y + 1) - at(x, y - 1)) * 1.6;
      const len = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      img.data[i] = (-dx / len * 0.5 + 0.5) * 255;
      img.data[i + 1] = (-dy / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(12, 12);
    return t;
  }
  const weave = fabricNormalMap();
  const suit = new THREE.MeshPhysicalMaterial({
    color: SUIT, roughness: 0.62, metalness: 0,
    normalMap: weave, normalScale: new THREE.Vector2(0.4, 0.4),
    sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0x3a4f78),
  });
  const rubber = new THREE.MeshPhysicalMaterial({ color: PANEL, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const accent = glow(LINE, 1.5);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f9ff, roughness: 0.15, clearcoat: 1, emissive: 0xeef4ff, emissiveIntensity: 0.45 });
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1c22, roughness: 0.3, metalness: 0.6, clearcoat: 0.6 });
  const taper = (r1, r2, len, mat_, parent, x, y, z) => mesh(new THREE.CylinderGeometry(r1, r2, len, 20, 1), mat_, parent, x, y, z);
  const blob = (r, sx, sy, sz, mat_, parent, x, y, z) => mesh(new THREE.SphereGeometry(r, 22, 16).scale(sx, sy, sz), mat_, parent, x, y, z);
  const line = (pts, parent, r = 0.0035) => tube(pts, r, accent, parent);

  const hero3 = new THREE.Group();
  hero3.position.set(CHAIR.x, 0, CHAIR.z + 0.04);
  desk.add(hero3);
  const hips = new THREE.Group();
  hips.position.y = 0.53;
  hero3.add(hips);
  blob(0.1, 1.2, 0.72, 0.95, suit, hips, 0, 0, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.072;
    const thigh = taper(0.048, 0.064, 0.34, suit, hips, x, 0.0, 0.17);
    thigh.rotation.x = Math.PI / 2;
    blob(0.05, 0.95, 0.75, 1.9, suit, hips, x, 0.018, 0.16);
    blob(0.047, 1, 1, 1, rubber, hips, x, -0.005, 0.345); // knee pad
    taper(0.046, 0.034, 0.38, suit, hips, x, -0.21, 0.36);
    blob(0.045, 0.9, 1.6, 1, suit, hips, x, -0.13, 0.338);
    line([[x + s * 0.06, 0.0, 0.04], [x + s * 0.064, 0.0, 0.2], [x + s * 0.05, -0.02, 0.34], [x + s * 0.04, -0.2, 0.37], [x + s * 0.03, -0.36, 0.37]], hips);
    blob(0.042, 0.95, 0.55, 1.75, suit, hips, x, -0.42, 0.395);
    mesh(rbox(0.07, 0.012, 0.15, 0.006), rubber, hips, x, -0.445, 0.4);
  }

  const spine = new THREE.Group();
  spine.position.y = 0.04;
  hips.add(spine);
  taper(0.105, 0.09, 0.16, suit, spine, 0, 0.1, 0).scale.z = 0.82;
  blob(0.13, 1.15, 0.95, 0.78, suit, spine, 0, 0.27, 0);
  for (const s of [-1, 1]) {
    blob(0.06, 1, 0.75, 0.5, suit, spine, s * 0.055, 0.29, 0.07);       // pec
    blob(0.06, 0.7, 1.4, 0.8, rubber, spine, s * 0.12, 0.2, -0.005);    // side panel
    blob(0.055, 1.2, 0.7, 0.9, suit, spine, s * 0.085, 0.38, -0.01);    // trapezius
    line([[s * 0.135, 0.36, 0.02], [s * 0.15, 0.27, 0.04], [s * 0.12, 0.14, 0.05], [s * 0.095, 0.04, 0.06]], spine);
  }
  mesh(new THREE.TorusGeometry(0.098, 0.012, 10, 32).rotateX(Math.PI / 2).scale(1, 0.82, 1), rubber, spine, 0, 0.03, 0); // belt
  taper(0.045, 0.055, 0.1, suit, spine, 0, 0.47, 0.012); // neck

  // chest emblem: a white chip with pins
  const emblemTex = canvasTex(128, 128);
  {
    const g = emblemTex.image.getContext("2d");
    g.strokeStyle = g.fillStyle = "#ffffff";
    g.lineWidth = 7;
    g.strokeRect(38, 38, 52, 52);
    g.fillRect(54, 54, 20, 20);
    g.lineWidth = 5;
    for (const p of [48, 64, 80]) {
      g.beginPath(); g.moveTo(p, 38); g.lineTo(p, 18); g.moveTo(p, 90); g.lineTo(p, 110);
      g.moveTo(38, p); g.lineTo(18, p); g.moveTo(90, p); g.lineTo(110, p); g.stroke();
    }
    emblemTex.needsUpdate = true;
  }
  const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({ map: emblemTex, transparent: true, emissive: 0xffffff, emissiveMap: emblemTex, emissiveIntensity: 0.9 }));
  emblem.position.set(0, 0.3, 0.107);
  emblem.rotation.x = -0.12;
  spine.add(emblem);

  const DOWN = new THREE.Vector3(0, -1, 0);
  const makeArm = (x) => {
    const s = Math.sign(x);
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.38, 0);
    spine.add(pivot);
    blob(0.052, 1.05, 1.1, 1, suit, pivot, 0, -0.01, 0);           // deltoid
    blob(0.034, 1, 1, 1, rubber, pivot, s * 0.02, 0.015, 0);        // shoulder panel
    taper(0.04, 0.034, 0.15, suit, pivot, 0, -0.08, 0);              // upper arm
    blob(0.036, 1, 1.5, 1, suit, pivot, 0, -0.075, 0.012);           // bicep
    taper(0.034, 0.026, 0.14, suit, pivot, 0, -0.21, 0);             // forearm
    blob(0.032, 1, 1.4, 1, suit, pivot, 0, -0.18, 0.004);
    taper(0.03, 0.03, 0.03, rubber, pivot, 0, -0.27, 0);             // web-shooter
    mesh(rbox(0.024, 0.026, 0.016, 0.004), frameMat, pivot, 0, -0.27, 0.028);
    mesh(new THREE.TorusGeometry(0.0305, 0.004, 8, 20).rotateX(Math.PI / 2), accent, pivot, 0, -0.262, 0);
    line([[0, -0.03, 0.045], [0.0, -0.12, 0.04], [0, -0.2, 0.033], [0, -0.255, 0.03]], pivot, 0.0025);
    mesh(rbox(0.05, 0.06, 0.022, 0.009), suit, pivot, 0, -0.315, 0);  // glove
    for (let f = 0; f < 4; f++) {
      const finger = mesh(new THREE.CapsuleGeometry(0.0055, 0.034 - Math.abs(f - 1.5) * 0.004, 4, 8), suit, pivot, -0.018 + f * 0.012, -0.36, 0.006);
      finger.rotation.x = 0.35;
    }
    const thumb = mesh(new THREE.CapsuleGeometry(0.0065, 0.026, 4, 8), suit, pivot, -s * 0.03, -0.318, 0.012);
    thumb.rotation.z = s * 0.7;
    const hand = new THREE.Object3D();
    hand.position.set(0, -0.33, 0);
    pivot.add(hand);
    const rest = new THREE.Quaternion().setFromUnitVectors(DOWN, new THREE.Vector3(-x * 0.8, -0.55, 1).normalize());
    pivot.quaternion.copy(rest);
    return { pivot, hand, rest };
  };
  const armL = makeArm(-0.165);
  const armR = makeArm(0.165);

  // head: cranium + jaw, blue glowing seam, big white lenses in dark frames with red rims
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.012);
  spine.add(head);
  blob(0.1, 1, 1.1, 1.02, suit, head, 0, 0.01, 0);
  blob(0.075, 1, 0.85, 1, suit, head, 0, -0.055, 0.018); // jaw
  mesh(new THREE.TorusGeometry(0.101, 0.0035, 8, 48).rotateY(Math.PI / 2).scale(1, 1.1, 1.02), glow(0x3d7bff, 1.6), head, 0, 0.01, 0);
  const lensShape = new THREE.Shape();
  lensShape.moveTo(-0.05, 0.026); lensShape.lineTo(0.034, 0.004); lensShape.quadraticCurveTo(0.036, -0.042, -0.008, -0.05);
  lensShape.quadraticCurveTo(-0.05, -0.034, -0.05, 0.026);
  const lensGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 });
  const rimGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.008, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.004, bevelSegments: 3 });
  const glowRimGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.002, bevelEnabled: true, bevelSize: 0.0065, bevelThickness: 0.001, bevelSegments: 1 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.04, 0.012, 0.09);
    eye.rotation.set(-0.05, s * 0.5, s * -0.12);
    eye.scale.set(-s * 0.78, 0.78, 1); // wide at the outer brow, tapering down to the nose
    head.add(eye);
    mesh(rimGeo, frameMat, eye, 0, 0, -0.006);
    mesh(glowRimGeo, accent, eye, 0, 0, 0.004);
    mesh(lensGeo, lensMat, eye, 0, 0, 0.003);
  }
  const headRest = head.quaternion.clone();

  // the web line (hand → your screen)
  const webLine = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0045, 1, 6), new THREE.MeshBasicMaterial({ color: 0xf4f7ff })); // thin at the lens end
  webLine.visible = false;
  scene.add(webLine);

  /* ---------- 2D web splat over the whole view ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  const splatSvg = document.createElementNS(SVGNS, "svg");
  splatSvg.setAttribute("class", "hero-websplat");
  splatSvg.setAttribute("aria-hidden", "true");
  hero.append(splatSvg);
  let splatAt = null; // [x, y] px in the hero, set when the web hits

  function buildSplat([cx, cy]) {
    splatSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const reach = Math.hypot(W, H) * 1.1;
    const n = 16;
    const angles = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * 0.12);
    const pt = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    let d = "";
    for (const a of angles) { const [x, y] = pt(a, reach); d += `M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}`; }
    for (let k = 1; k <= 9; k++) {
      const r = 22 * k ** 1.55;
      angles.forEach((a, i) => {
        const b = angles[(i + 1) % n];
        const [x1, y1] = pt(a, r), [x2, y2] = pt(b, r);
        const [mx, my] = pt((a + (b < a ? b + Math.PI * 2 : b)) / 2, r * 0.86); // sag inward
        d += `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      });
    }
    splatSvg.innerHTML = `<path d="${d}"/><circle cx="${cx}" cy="${cy}" r="10"/>`;
    splatSvg.style.transformOrigin = `${cx}px ${cy}px`;
  }

  /* ---------- screen textures ---------- */
  /* The monitor shows the whole Who I am section exactly as it will sit on the page
     once the intro hands off (heading + the finished terminal), so the zoom into the
     screen ends on the real section and the hand-off is just a short crossfade.
     It is drawn from the live page: each box's background/border and each word of
     text, at its real position, mapped through the camera's final framing. */
  const tp = new THREE.Vector3();
  // Viewport position (with the page scrolled to the top) of a point of the screen texture
  function texToView(x, y) {
    const tex = screenTex.image;
    tp.set(-SCREEN_W / 2 + (x / tex.width) * SCREEN_W, SCREEN_H / 2 - (y / tex.height) * SCREEN_H, 0);
    screen.updateMatrixWorld();
    tp.applyMatrix4(screen.matrixWorld).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((tp.x + 1) / 2) * r.width, y: r.top + window.scrollY + ((1 - tp.y) / 2) * r.height };
  }
  const metricsCache = new Map();
  function baselineIn(g, font, size, rect) {
    let m = metricsCache.get(font);
    if (!m) {
      g.font = font;
      const t = g.measureText("Hg");
      m = { a: (t.fontBoundingBoxAscent ?? t.actualBoundingBoxAscent) / size, d: (t.fontBoundingBoxDescent ?? t.actualBoundingBoxDescent) / size };
      metricsCache.set(font, m);
    }
    return rect.top + (rect.height - (m.a + m.d) * size) / 2 + m.a * size;
  }
  const clear = (col) => !col || col === "transparent" || /rgba\([^)]*,\s*0\)$/.test(col);
  function drawSection(g) {
    const section = document.getElementById("about");
    if (!section) return;
    const term = section.querySelector(".term");
    const kept = term ? term.className : "";
    // Lay it out in its finished state: no reveal offsets, no animations, terminal printed
    section.classList.add("is-snapshot");
    if (term) term.className = "term is-on is-instant";
    // labels the page types in later ("~/whoami") are drawn complete
    const typedLabels = [...section.querySelectorAll(".typed[data-text]")].map((t) => [t, t.textContent]);
    typedLabels.forEach(([t]) => { t.textContent = t.dataset.text; });
    const bar = document.querySelector(".topbar")?.offsetHeight || 48;
    const top = section.getBoundingClientRect().top - bar;   // the section's top lands under the topbar
    const box = (r) => ({ left: r.left, top: r.top - top, width: r.width, height: r.height });
    const css = getComputedStyle(document.documentElement);
    g.fillStyle = css.getPropertyValue("--bg").trim() || "#0d0f14";
    g.fillRect(-1e4, -1e4, 3e4, 3e4);
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walker.currentNode; n; n = walker.nextNode()) {
      if (n.nodeType === 1) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = n.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const b = box(r);
        const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, b.width / 2, b.height / 2);
        if (!clear(cs.backgroundColor) && n !== section) {
          g.fillStyle = cs.backgroundColor;
          g.beginPath(); g.roundRect(b.left, b.top, b.width, b.height, rad); g.fill();
        }
        const bw = parseFloat(cs.borderTopWidth) || 0;
        if (bw > 0 && !clear(cs.borderTopColor) && cs.borderTopStyle !== "none") {
          g.strokeStyle = cs.borderTopColor; g.lineWidth = bw;
          if (cs.borderTopStyle === "dashed") g.setLineDash([4, 3]); else g.setLineDash([]);
          if (parseFloat(cs.borderLeftWidth) > 0) {
            g.beginPath(); g.roundRect(b.left + bw / 2, b.top + bw / 2, b.width - bw, b.height - bw, rad); g.stroke();
          } else {
            g.beginPath(); g.moveTo(b.left, b.top + bw / 2); g.lineTo(b.left + b.width, b.top + bw / 2); g.stroke();
          }
        }
        const bb = parseFloat(cs.borderBottomWidth) || 0;
        if (bb > 0 && !(parseFloat(cs.borderTopWidth) > 0) && !clear(cs.borderBottomColor) && cs.borderBottomStyle !== "none") {
          g.strokeStyle = cs.borderBottomColor; g.lineWidth = bb;
          g.setLineDash(cs.borderBottomStyle === "dashed" ? [4, 3] : []);
          g.beginPath(); g.moveTo(b.left, b.top + b.height - bb / 2); g.lineTo(b.left + b.width, b.top + b.height - bb / 2); g.stroke();
        }
        g.setLineDash([]);
        // "Role:" — the colon is a ::after on the label
        const after = getComputedStyle(n, "::after").content;
        if (n.tagName === "DT" && after && after.startsWith('"')) {
          const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          range.selectNodeContents(n);
          const tr = range.getBoundingClientRect();
          g.font = font; g.fillStyle = getComputedStyle(n, "::after").color;
          g.fillText(after.slice(1, -1), tr.right, baselineIn(g, font, parseFloat(cs.fontSize), box(tr)));
        }
        continue;
      }
      // text
      const el = n.parentElement;
      if (!el || !n.textContent.trim()) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || el.closest(".sr-only")) continue;
      const size = parseFloat(cs.fontSize);
      const font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      g.font = font;
      if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      let fill = cs.color;
      const clip = cs.webkitBackgroundClip || cs.backgroundClip;
      const grad = el.closest(".nf-logo");
      if (grad) {
        const gr = box(grad.getBoundingClientRect());
        const lg = g.createLinearGradient(0, gr.top, 0, gr.top + gr.height);
        lg.addColorStop(0, "#2fd9ff");
        lg.addColorStop(1, css.getPropertyValue("--accent").trim() || "#6d8bff");
        fill = lg;
      } else if (clip === "text" || clear(fill)) continue;
      g.fillStyle = fill;
      const text = n.textContent;
      const pre = cs.whiteSpace.startsWith("pre");
      // pre: one run per line; otherwise one run per word
      const re = pre ? /[^\n]+/g : /\S+/g;
      let m;
      while ((m = re.exec(text))) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const rects = range.getClientRects();
        if (!rects.length) continue;
        const r = rects[0];
        if (r.width < 0.5) continue;
        const b = box(r);
        g.fillText(pre ? m[0] : m[0], b.left, baselineIn(g, font, size, b));
      }
    }
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    section.classList.remove("is-snapshot");
    if (term) term.className = kept;
    typedLabels.forEach(([t, text]) => { t.textContent = text; });
  }
  function drawScreen() {
    const c = screenTex.image;
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    // The camera's last frame decides which part of the page each texel shows
    const keep = state.t;
    render(END);
    const p0 = texToView(0, 0), p1 = texToView(c.width, c.height);
    render(keep);
    const sx = c.width / (p1.x - p0.x), sy = c.height / (p1.y - p0.y);
    g.setTransform(sx, 0, 0, sy, -p0.x * sx, -p0.y * sy);
    drawSection(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    screenTex.needsUpdate = true;
  }
  // Lamp: on in dark mode, off in light mode.
  function applyTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    bulb.intensity = isDark ? 1.8 : 0;
    bulbMat.color.set(isDark ? 0xfff3c4 : 0xd9d9d4);
  }
  applyTheme();
  new MutationObserver(() => { drawScreen(); applyTheme(); render(state.t); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

  function drawScope(phase) {
    const c = scopeTex.image, g = c.getContext("2d");
    g.fillStyle = "#061a17"; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "rgba(120,255,220,.15)"; g.lineWidth = 1;
    for (let x = 0; x <= c.width; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke(); }
    for (let y = 0; y <= c.height; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(c.width, y); g.stroke(); }
    g.strokeStyle = "#5cffd8"; g.lineWidth = 4; g.beginPath();
    for (let x = 0; x <= c.width; x += 4) {
      const y = c.height / 2 + Math.sin(x * 0.045 + phase) * 52 + Math.sin(x * 0.13 + phase * 2) * 10;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    scopeTex.needsUpdate = true;
  }

  /* ---------- framing ---------- */
  const LOOK = new THREE.Vector3(0, 0.9, -0.1);
  const RADIUS = 0.9;
  const VIEW_DIR = new THREE.Vector3(0, 0.34, 1).normalize();
  let W = 1, H = 1;
  const base = { pos: new THREE.Vector3(), offX: 0, offY: 0 };

  const FOV = camera.fov;
  function layout() {
    const hr = hero.getBoundingClientRect();
    W = Math.max(1, hr.width); H = Math.max(1, hr.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const sr = sceneBox.getBoundingClientRect();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const fitPx = Math.max(80, Math.min(sr.height, sr.width));
    base.pos.copy(LOOK).addScaledVector(VIEW_DIR, (H * RADIUS) / (tanHalf * fitPx));
    base.offX = W / 2 - (sr.left - hr.left + sr.width / 2);
    base.offY = H / 2 - (sr.top - hr.top + sr.height / 2);
    splatAt = null;
    render(state.t);
  }

  /* ---------- timeline (seconds) ---------- */
  const T = {
    out: [0, 0.45],
    peek: [0.1, 0.7],
    aim: [0.65, 0.9],
    shoot: [0.9, 1.12],
    tug: [1.12, 1.38],
    snap: [1.36, 1.62],  // bang: straight and fast toward him, stopping on a mid shot
    glide: [1.7, 2.95],  // slow drift round behind him to a wide shot of the monitor and room
    zoom: [2.95, 3.7],   // then push in until the screen fills the view
    fade: [1.6, 1.9],
  };
  const END = 3.8;       // a beat on the screen before the hand-off
  const ramp = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = (x) => x * x * (3 - 2 * x);
  const popOut = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const q1 = new THREE.Quaternion();
  const handPos = new THREE.Vector3(), webEnd = new THREE.Vector3(), lookNow = new THREE.Vector3();
  const sc = new THREE.Vector3(), sn = new THREE.Vector3();
  const state = { t: 0, clock: 0 };

  function aimArm(arm, worldTarget, k, from = arm.rest) {
    if (k <= 0) { arm.pivot.quaternion.copy(from); return; }
    arm.pivot.parent.updateMatrixWorld(true);
    const local = arm.pivot.parent.worldToLocal(v1.copy(worldTarget));
    q1.setFromUnitVectors(DOWN, local.sub(arm.pivot.position).normalize());
    arm.pivot.quaternion.copy(from).slerp(q1, k);
  }

  function placeLine(a, b) {
    webLine.position.copy(a).add(b).multiplyScalar(0.5);
    webLine.scale.set(1, Math.max(0.0001, a.distanceTo(b)), 1);
    webLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3.copy(b).sub(a).normalize());
  }

  // Where the glide ends: square-on in
  // front of the screen, close enough to fill the view. No arc, no orbit.
  const pullEnd = new THREE.Vector3();
  function pullTarget() {
    screen.getWorldPosition(sc);
    screen.getWorldQuaternion(q1);
    sn.set(0, 0, 1).applyQuaternion(q1);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const dFill = Math.min(SCREEN_H / 2 / tanHalf, SCREEN_W / 2 / (tanHalf * camera.aspect)) * 0.95;
    pullEnd.copy(sc).addScaledVector(sn, dFill);
    return pullEnd;
  }
  // Where the snap stops: in his face, a little off-axis, back toward where we came from.
  const nearHim = new THREE.Vector3(), headPos = new THREE.Vector3(), qLook = new THREE.Quaternion();
  // Key points for the move: the bang stops a way back from him (him + the monitor in
  // frame, not his face); the wide shot sits square-on to the screen, back and up, over
  // his chair, with the monitor and desk in frame; the zoom ends where the screen fills the view.
  const focus = new THREE.Vector3(), wide = new THREE.Vector3();
  function snapPoint() {
    head.getWorldPosition(headPos);
    pullTarget(); // sets sc, sn, pullEnd
    focus.lerpVectors(headPos, sc, 0.5);
    wide.copy(sc).addScaledVector(sn, 1.25).add(v3.set(0, 0.38, 0));
    nearHim.copy(base.pos).sub(headPos).setY(0).normalize().multiplyScalar(1.25).add(headPos);
    nearHim.y = headPos.y + 0.22; // about eye level, a little above him
    return nearHim;
  }
  // Yanked: gets going fast (cubic in), rips across, then stops hard (quint out).
  const snap = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 5 / 2);
  // The monitor shell (not the screen) can sit on the glide line; hide it for those frames.
  const monitorShell = monitor.children.filter((m) => m !== screen);

  let scopeTick = 0;
  function render(t) {
    const clock = state.clock;
    hero.style.setProperty("--out", smooth(ramp(t, T.out)).toFixed(3));

    // idle life
    leds.forEach((m, i) => { m.emissiveIntensity = Math.sin(clock * (2 + i) + i * 1.7) > 0 ? 2.4 : 0.15; });
    if (++scopeTick % 6 === 0) drawScope(clock * 3);

    // peek: slide over on the chair and lean out from behind the monitor
    const peek = smooth(ramp(t, T.peek));
    hero3.position.x = CHAIR.x + 0.42 * peek;
    hero3.position.z = CHAIR.z + 0.04 + 0.08 * peek;
    hips.rotation.y = 0.45 * peek;
    spine.rotation.z = -0.62 * peek;
    spine.rotation.x = 0.12 - 0.12 * peek + Math.sin(clock * 1.3) * 0.01;
    hero3.updateMatrixWorld(true);
    // head: idle glance at the screen, then turn to you
    head.quaternion.copy(headRest);
    head.rotateX(Math.sin(clock * 0.9) * 0.04);
    if (peek > 0) {
      const restQ = head.quaternion.clone();
      head.lookAt(camera.position);
      q1.copy(head.quaternion);
      head.quaternion.copy(restQ).slerp(q1, peek * 0.9);
    }

    // camera: framed → tug → snapped to him → glide to the screen
    const tug = ramp(t, T.tug);
    armR.hand.getWorldPosition(handPos);
    let fov = FOV;
    const snapT = ramp(t, T.snap);
    const glide = ramp(t, T.glide);
    const zoom = ramp(t, T.zoom);
    let turned = false;
    if (snapT > 0) {
      snapPoint();
      if (glide === 0) {
        // bang: straight yank toward him, a little punch past the mark that settles back
        const e = snap(snapT) + 0.05 * Math.sin(Math.PI * ramp(snapT, [0.7, 1]));
        camera.position.lerpVectors(base.pos, nearHim, e);
        lookNow.lerpVectors(LOOK, focus, smooth(Math.min(1, snapT * 1.6)));
        fov = FOV + 10 * Math.sin(Math.PI * snapT) ** 2; // speed stretch
      } else if (zoom === 0) {
        // slow drift to the wide shot of the monitor. The turn is a rotation (slerp) so
        // it spreads evenly instead of whipping across.
        const e = smooth(glide);
        camera.position.lerpVectors(nearHim, wide, e);
        camera.up.set(0, 1, 0);
        camera.lookAt(focus);
        qLook.copy(camera.quaternion);
        camera.lookAt(sc);
        qLook.slerp(camera.quaternion, e);
        turned = true;
      } else {
        // zoom: push straight in to the screen
        const e = smooth(zoom);
        camera.position.lerpVectors(wide, pullEnd, e);
        lookNow.copy(sc);
      }
    } else {
      camera.position.copy(base.pos);
      // the tug: a small jolt toward him
      camera.position.lerp(handPos, Math.sin(tug * Math.PI) * 0.06);
      lookNow.copy(LOOK);
    }
    camera.fov = fov;
    camera.up.set(0, 1, 0);
    if (turned) camera.quaternion.copy(qLook);
    else camera.lookAt(lookNow);
    const off = 1 - smooth(snapT);
    camera.setViewOffset(W, H, base.offX * off, base.offY * off, W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    // where the web sticks: just in front of the lens, a little left of centre
    webEnd.set(-0.04, -0.02, -0.22).applyMatrix4(camera.matrixWorld);

    // arms: typing → right arm aims at you → both haul on the line
    const typing = 1 - peek;
    for (const [arm, ph] of [[armL, 0], [armR, 1.3]]) {
      arm.pivot.quaternion.copy(arm.rest);
      arm.pivot.rotateX(Math.sin(clock * 9 + ph) * 0.05 * typing);
    }
    const aim = smooth(ramp(t, T.aim));
    const haul = smooth(ramp(t, T.tug));
    aimArm(armR, webEnd, aim, armR.pivot.quaternion.clone());
    if (haul > 0) aimArm(armL, v2.lerpVectors(handPos, webEnd, 0.35), haul, armL.pivot.quaternion.clone());

    // web line
    const shoot = ramp(t, T.shoot);
    armR.hand.getWorldPosition(handPos);
    const fade = ramp(t, T.fade);
    webLine.visible = shoot > 0 && fade < 1;
    if (webLine.visible) placeLine(handPos, v2.lerpVectors(handPos, webEnd, smooth(shoot)));

    // splat on your screen
    if (shoot >= 1) {
      if (!splatAt) {
        v2.copy(webEnd).project(camera);
        splatAt = [((v2.x + 1) / 2) * W, ((1 - v2.y) / 2) * H];
        buildSplat(splatAt);
      }
      const pop = popOut(ramp(t, [T.shoot[1], T.shoot[1] + 0.2]));
      splatSvg.style.opacity = String(1 - fade);
      splatSvg.style.transform = `scale(${(0.15 + 0.85 * pop).toFixed(3)})`;
    } else {
      splatAt = null;
      splatSvg.style.opacity = "0";
    }

    // once the camera reaches the monitor, hide him so it never clips through
    screen.getWorldPosition(sc);
    const side = v1.copy(camera.position).sub(sc).dot(sn.set(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(q1)));
    const shellHidden = glide > 0 && zoom === 0 && Math.abs(side) < 0.06; // only if the camera is passing through it
    monitorShell.forEach((m) => { m.visible = !shellHidden; });
    // hide him only if the camera would be inside him
    spine.getWorldPosition(v1);
    hero3.visible = camera.position.distanceTo(v1) > 0.32 && camera.position.distanceTo(headPos.setFromMatrixPosition(head.matrixWorld)) > 0.16;

    renderer.render(scene, camera);
  }

  /* ---------- playback ---------- */
  let playing = null;
  let idleSkip = false;
  let visible = true;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.clock += dt;
    if (playing) {
      const dir = Math.sign(playing.to - state.t) || 1;
      state.t += dir * dt * playing.speed;
      if ((dir > 0 && state.t >= playing.to) || (dir < 0 && state.t <= playing.to)) {
        state.t = playing.to;
        const done = playing.done;
        playing = null;
        done?.();
      }
    }
    // Idle: ~30 fps is plenty for the sway and blinking LEDs. Playing: every frame.
    idleSkip = !idleSkip;
    if (playing || (visible && !idleSkip)) render(state.t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  const play = (to, speed) => new Promise((done) => { playing = { to, speed, done }; });

  const cover = document.createElement("div");
  cover.className = "hero-handoff";
  document.body.append(cover);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const jump = (y) => window.scrollTo({ top: y, behavior: "instant" });
  let busy = false;

  // The last frame is the real section (drawn on the monitor), so the hand-off only
  // holds that frame over the page, jumps, and fades it out.
  async function forward(target) {
    busy = true;
    await play(END, 1);
    const still = document.createElement("canvas");
    const r = canvas.getBoundingClientRect();
    still.className = "hero-still";
    still.width = canvas.width; still.height = canvas.height;
    Object.assign(still.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    render(state.t);
    still.getContext("2d").drawImage(canvas, 0, 0);
    document.body.append(still);
    document.querySelector("#about .section-head")?.classList.add("is-visible");
    window.whoamiTerm?.show();
    jump(target);
    await new Promise(requestAnimationFrame);
    still.classList.add("is-gone");
    await wait(450);
    still.remove();
    busy = false;
  }

  async function backward() {
    busy = true;
    cover.classList.add("is-on");
    await wait(300);
    jump(0);
    window.whoamiTerm?.reset();
    state.t = END;
    render(state.t);
    cover.classList.remove("is-on");
    await wait(250);
    await play(0, 1.6);
    busy = false;
  }

  const atTop = () => window.scrollY < 4;
  const processTarget = () => {
    const p = document.getElementById("about");
    const bar = document.querySelector(".topbar")?.offsetHeight || 48;
    return p ? Math.max(0, p.getBoundingClientRect().top + window.scrollY - bar) : window.innerHeight;
  };

  window.addEventListener("resize", layout);
  document.fonts?.ready.then(layout);
  layout();
  // The monitor's copy of Who I am follows the page's layout (after the terminal re-fits)
  let redraw = 0;
  const redrawSoon = () => { clearTimeout(redraw); redraw = setTimeout(() => { drawScreen(); render(state.t); }, 300); };
  redrawSoon();
  window.addEventListener("resize", redrawSoon);
  document.fonts?.ready.then(redrawSoon);
  if (reduce) return; // static scene, normal scrolling

  // Hook for main.js paged scrolling (desktop wheel + keys)
  window.heroIntro = {
    intercept(dir, from, target) {
      if (busy) return true;
      if (dir > 0 && from < 4 && state.t === 0) { forward(target); return true; }
      if (dir < 0 && target < 4 && state.t >= END) { backward(); return true; }
      return false;
    },
  };

  // Touch (phones): a swipe up at the top plays it.
  let touchY = null;
  window.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (touchY === null) return;
    if (busy) { e.preventDefault(); return; }
    const dy = touchY - e.touches[0].clientY;
    if (atTop() && state.t === 0 && dy > 0) {
      e.preventDefault();
      if (dy > 24) { touchY = null; forward(processTarget()); }
    }
  }, { passive: false });
  // Coming back up by plain scrolling: rewind once the hero is mostly on screen.
  window.addEventListener("scroll", () => {
    if (!busy && !playing && state.t >= END && window.scrollY < window.innerHeight * 0.5) {
      busy = true;
      play(0, 1.6).then(() => { busy = false; });
    }
  }, { passive: true });
  // Non-paged wheel at the top (narrow windows) also plays it.
  window.addEventListener("wheel", (e) => {
    if (document.documentElement.classList.contains("paged")) return;
    if (busy) { e.preventDefault(); return; }
    if (atTop() && state.t === 0 && e.deltaY > 0) { e.preventDefault(); forward(processTarget()); }
  }, { passive: false });

}

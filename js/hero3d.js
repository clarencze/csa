/* =========================================================
   HERO 3D INTRO  (ES module, loaded after main.js)
   A 3D engineer's desk in canvas.hero-3d (wood top, white legs, a whiteboard of
   maths behind). A developer (dark hoodie, headphones, messy hair, black glasses) types
   behind the monitor, which faces him, not you. Dark mode is a night setup (screen glow,
   LEDs, lamp); light mode is plain daylight. The desk turns slightly with the mouse. When
   the cursor comes close to him (or you tap him) he leans out, looks at you and nods.

   First scroll down from the top plays (time-based, not scroll-scrubbed):
     1. name + intro slide away; he peeks out from behind the monitor
     2. he shoots a web at YOUR screen (splat across the view)
     3. bang: the web snaps your view toward him; it drifts round to the monitor, then zooms in
     4. into the screen, which hands off to the Who I am section
   Scrolling back up to the top plays it in reverse. The View projects button plays the same
   move, but his code gives way to a window of the projects and you land on that section.

   main.js's paged scrolling calls window.heroIntro.intercept(dir, from, target).
   Everything is built from primitives; no model files.
   ========================================================= */
import * as THREE from "three";

const hero = document.getElementById("hero");
const canvas = hero?.querySelector(".hero-3d");
const sceneBox = hero?.querySelector(".hero-scene");
const reduce = document.documentElement.classList.contains("reduce-motion"); // set in <head>

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

// Intel HD / UHD chips and software rendering (Iris, Arc, AMD, NVIDIA and Apple are fine).
function isSlowGpu(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /Intel.*\bU?HD Graphics|SwiftShader|Basic Render|llvmpipe/i.test(name);
}
// css/style.css drops the heaviest glass effects under html.lite.
function goLite() {
  document.documentElement.classList.add("lite");
  try { localStorage.gfx = "lite"; } catch { /* private mode */ }
}

if (hero && canvas && sceneBox && webglOk()) init();

function init() {
  hero.classList.add("has-3d");
  // main.js's older name drift ran once before this loaded; clear what it set.
  hero.querySelectorAll(".hero-kicker, .hero-name-roll").forEach((n) => { n.style.opacity = ""; n.style.translate = ""; });

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Capped: a full 2x canvas plus soft shadows was enough to crash Safari's tab.
  // Integrated graphics get the light mode: same scene and moves, fewer pixels and shadow updates.
  const lite = isSlowGpu(renderer.getContext()) || document.documentElement.classList.contains("lite");
  if (lite) goLite();
  let pixelRatio = Math.min(window.devicePixelRatio, lite ? 1 : 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (lite) renderer.shadowMap.autoUpdate = false; // render() refreshes it every few frames

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 60);

  const sky = new THREE.HemisphereLight(0xe4e9ff, 0x2a2430, 1.6);
  scene.add(sky);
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

  /* ---------- soft floor reflection (smaller and refreshed less often in light graphics mode) ----------
     The scene is drawn once more from under the floor at low resolution; the floor
     shows that picture blurred, fading out away from the desk. */
  const mirror = makeMirror();
  function makeMirror() {
    const target = new THREE.WebGLRenderTarget(lite ? 400 : 640, lite ? 225 : 360, { type: THREE.HalfFloatType });
    const cam = new THREE.PerspectiveCamera();
    const toTex = new THREE.Matrix4();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: target.texture }, toTex: { value: toTex }, strength: { value: 0.3 } },
      vertexShader: `uniform mat4 toTex; varying vec4 vUv4; varying vec2 vPos;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xz; vUv4 = toTex * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D map; uniform float strength; varying vec4 vUv4; varying vec2 vPos;
        void main() {
          vec2 uv = vUv4.xy / vUv4.w;
          vec4 sum = vec4(0.0);
          for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) sum += texture2D(map, uv + vec2(float(x) * 0.0016, float(y) * 0.0034));
          sum /= 25.0;
          float fade = 1.0 - smoothstep(0.5, 1.75, length(vPos * vec2(0.85, 1.0)));
          gl_FragColor = vec4(sum.a > 0.001 ? sum.rgb / sum.a : vec3(0.0), sum.a * fade * strength);
          #include <colorspace_fragment>
        }`,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), material);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.004;
    scene.add(plane);
    let tick = 0;
    const seen = new THREE.Vector3();
    const flip = new THREE.Vector3(1, -1, 1), dir = new THREE.Vector3(), up = new THREE.Vector3();
    return {
      setStrength(v) { material.uniforms.strength.value = v; },
      update(on) {
        plane.visible = false;
        if (!on) return;
        // Light mode: redraw when the view moves, otherwise only now and then
        if (lite && tick++ % 8 && seen.distanceToSquared(camera.position) < 1e-5) { plane.visible = true; return; }
        seen.copy(camera.position);
        // the camera, mirrored through the floor
        cam.position.copy(camera.position).multiply(flip);
        camera.getWorldDirection(dir).multiply(flip);
        up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiply(flip);
        cam.up.copy(up);
        cam.lookAt(dir.add(cam.position));
        cam.updateMatrixWorld(true);
        cam.projectionMatrix.copy(camera.projectionMatrix);
        cam.projectionMatrix.elements[8] *= -1; // mirrored left-right, so the off-centre framing flips too
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        toTex.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
          .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        const auto = renderer.shadowMap.autoUpdate, wasFloor = floor.visible, wasPool = pool.visible;
        renderer.shadowMap.autoUpdate = false;
        floor.visible = pool.visible = false;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        renderer.shadowMap.autoUpdate = auto;
        floor.visible = wasFloor; pool.visible = wasPool;
        plane.visible = true;
      },
    };
  }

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

  /* monitor: screen faces -z (toward him); you see its back (silver by day, graphite at night) */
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
  // a "</>" badge on the back that lights up at night
  const badgeTex = canvasTex(256, 128);
  {
    const g = badgeTex.image.getContext("2d");
    g.strokeStyle = "#fff"; g.lineWidth = 15; g.lineCap = g.lineJoin = "round";
    g.beginPath();
    g.moveTo(78, 28); g.lineTo(36, 64); g.lineTo(78, 100);
    g.moveTo(178, 28); g.lineTo(220, 64); g.lineTo(178, 100);
    g.moveTo(146, 20); g.lineTo(110, 108);
    g.stroke();
  }
  const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, toneMapped: false });
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), badgeMat);
  badge.position.set(0, 0.135, 0.032);
  monitor.add(badge);

  /* night setup: screen light on him, an LED strip under the desk's back edge, a halo behind
     the whiteboard and a pool of light on the floor. applyTheme turns them on in dark mode. */
  const screenLight = new THREE.PointLight(0x5f8dff, 0, 3.2, 1.5);
  screenLight.position.set(monX, 1.14, monZ - 0.34);
  desk.add(screenLight);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x8f7bff, toneMapped: false });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.012, 0.012), stripMat);
  strip.position.set(0, 0.725, -0.41);
  desk.add(strip);
  const stripLight = new THREE.PointLight(0x7a5cff, 0, 2.6, 1.4);
  stripLight.position.set(0, 0.55, -0.55);
  desk.add(stripLight);
  const softGlow = (inner, outer) => {
    const t = canvasTex(256, 256), g = t.image.getContext("2d");
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, inner); grad.addColorStop(0.45, outer); grad.addColorStop(1, "rgba(40,50,160,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.9), softGlow("rgba(112,104,255,.55)", "rgba(74,82,230,.2)"));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.002, -0.25);
  desk.add(pool);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.9), softGlow("rgba(96,130,255,.85)", "rgba(96,92,255,.34)"));
  halo.position.set(0.05, 1.36, -1.5);
  desk.add(halo);
  const nightParts = [strip, pool, halo];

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

  /* ---------- the developer: dark hoodie, headphones, messy hair, black glasses.
     Seated, facing the monitor (+z). Skin and cloth are plain colours; the hoodie has a
     soft cloth edge (sheen) and a fine knit. ---------- */
  function knitNormalMap() {
    // Rows of tiny stitches as a normal map
    const N = 64, c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d"), img = g.createImageData(N, N);
    const hgt = (x, y) => Math.abs(Math.sin((x / N) * Math.PI * 8)) * 0.7 + Math.abs(Math.sin(((y + Math.abs(((x / N) * 8) % 1 - 0.5) * 8) / N) * Math.PI * 8)) * 0.5;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
      const len = Math.hypot(dx, dy, 1);
      img.data.set([(-dx / len * 0.5 + 0.5) * 255, (-dy / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255, 255], (y * N + x) * 4);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    return t;
  }
  const hoodie = new THREE.MeshPhysicalMaterial({
    color: 0x2a2d35, roughness: 0.88, side: THREE.DoubleSide,
    normalMap: knitNormalMap(), normalScale: new THREE.Vector2(0.35, 0.35),
    sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x4a5468),
  });
  const ribbing = mat(0x1f2127, 0.9);
  const denim = mat(0x262f42, 0.85);
  const skin = mat(0xd69c74, 0.62);
  const hairMat = mat(0x16120f, 0.55);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const graphite = mat(0x3b3e46, 0.4, { metalness: 0.4 });
  const cushion = mat(0x17181c, 0.8);
  const cord = mat(0xd9dce3, 0.7);
  const taper = (r1, r2, len, mat_, parent, x, y, z) => mesh(new THREE.CylinderGeometry(r1, r2, len, 20, 1), mat_, parent, x, y, z);
  const blob = (r, sx, sy, sz, mat_, parent, x, y, z) => mesh(new THREE.SphereGeometry(r, 24, 18).scale(sx, sy, sz), mat_, parent, x, y, z);
  // Turned shape from a list of [radius, height]
  const lathe = (profile, mat_, parent, x = 0, y = 0, z = 0) =>
    mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(26), 28), mat_, parent, x, y, z);

  const hero3 = new THREE.Group();
  hero3.position.set(CHAIR.x, 0, CHAIR.z + 0.04);
  desk.add(hero3);
  const hips = new THREE.Group();
  hips.position.y = 0.53;
  hero3.add(hips);
  blob(0.105, 1.2, 0.72, 0.98, denim, hips, 0, 0, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.074;
    const thigh = taper(0.055, 0.068, 0.34, denim, hips, x, 0, 0.17);
    thigh.rotation.x = Math.PI / 2;
    blob(0.055, 1, 1, 1, denim, hips, x, -0.002, 0.345);
    taper(0.053, 0.044, 0.36, denim, hips, x, -0.2, 0.355);
    taper(0.046, 0.046, 0.03, denim, hips, x, -0.375, 0.355);      // turned-up hem
    taper(0.03, 0.03, 0.05, cord, hips, x, -0.4, 0.355);            // sock
    blob(0.044, 0.95, 0.72, 1.7, white, hips, x, -0.428, 0.39);     // sneaker
    mesh(rbox(0.078, 0.018, 0.155, 0.008), cord, hips, x, -0.45, 0.392);
  }

  const spine = new THREE.Group();
  spine.position.y = 0.04;
  hips.add(spine);
  // Body of the hoodie: ribbed hem, loose middle, shoulders sloping into the neck
  lathe([[0.112, -0.03], [0.118, -0.01], [0.114, 0.02]], ribbing, spine).scale.z = 0.84;
  lathe([[0.112, 0.012], [0.136, 0.05], [0.14, 0.13], [0.142, 0.24], [0.146, 0.32], [0.128, 0.385], [0.082, 0.43], [0.05, 0.455]], hoodie, spine).scale.set(1.06, 1, 0.82);
  mesh(rbox(0.15, 0.085, 0.02, 0.018), hoodie, spine, 0, 0.115, 0.108).rotation.x = 0.03; // front pocket
  taper(0.043, 0.05, 0.1, skin, spine, 0, 0.475, 0.006); // neck
  // The hood, down: a thick collar that opens at the front, and the bag of it on his back
  const collar = mesh(new THREE.TorusGeometry(0.072, 0.026, 12, 36, Math.PI * 1.62), hoodie, spine, 0, 0.455, 0.004);
  collar.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI / 2 + Math.PI * 0.19);
  collar.scale.set(1.08, 1, 1.1);
  blob(0.085, 1.12, 0.8, 0.55, hoodie, spine, 0, 0.42, -0.085);
  for (const s of [-1, 1]) {
    tube([[s * 0.03, 0.435, 0.077], [s * 0.034, 0.39, 0.107], [s * 0.032, 0.33, 0.123], [s * 0.034, 0.275 + s * 0.01, 0.127]], 0.0034, cord, spine);
    taper(0.0048, 0.0048, 0.016, graphite, spine, s * 0.034, 0.268 + s * 0.01, 0.127);
  }

  const DOWN = new THREE.Vector3(0, -1, 0);
  const NO_TURN = new THREE.Quaternion();
  const makeArm = (x) => {
    const s = Math.sign(x);
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.37, 0);
    spine.add(pivot);
    blob(0.056, 1.02, 1.05, 1, hoodie, pivot, 0, -0.004, 0);
    lathe([[0.043, -0.18], [0.05, -0.13], [0.053, -0.06], [0.05, 0]], hoodie, pivot);
    blob(0.044, 1, 1, 1, hoodie, pivot, 0, -0.18, 0);              // elbow
    const fore = new THREE.Group();
    fore.position.y = -0.18;
    pivot.add(fore);
    lathe([[0.03, -0.155], [0.043, -0.14], [0.041, -0.1], [0.044, 0]], hoodie, fore); // gathers above the cuff
    taper(0.03, 0.028, 0.032, ribbing, fore, 0, -0.166, 0);
    const hand = new THREE.Group();
    hand.position.y = -0.18;
    fore.add(hand);
    blob(0.026, 1, 1.25, 0.55, skin, hand, 0, -0.022, 0);
    for (let f = 0; f < 4; f++) {
      const finger = mesh(new THREE.CapsuleGeometry(0.0064, 0.034 - Math.abs(f - 1.5) * 0.004, 4, 8), skin, hand, -0.0195 + f * 0.013, -0.064, -0.006);
      finger.rotation.x = 0.42;
    }
    const thumb = mesh(new THREE.CapsuleGeometry(0.0072, 0.024, 4, 8), skin, hand, -s * 0.028, -0.03, -0.004);
    thumb.rotation.z = -s * 0.6;
    // Typing: upper arm hangs a little out and forward, forearm bends up to the keys
    const rest = new THREE.Quaternion().setFromUnitVectors(DOWN, new THREE.Vector3(s * 0.2, -1, 0.42).normalize());
    const bend = new THREE.Quaternion().setFromUnitVectors(DOWN, new THREE.Vector3(-s * 0.42, -0.3, 1).normalize());
    pivot.quaternion.copy(rest);
    fore.quaternion.copy(bend);
    return { pivot, fore, hand, rest, bend };
  };
  const armL = makeArm(-0.158);
  const armR = makeArm(0.158);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.575, 0.016);
  head.scale.setScalar(1.12);
  spine.add(head);
  {
    // One smooth shape: a skull that narrows into a soft jaw
    const g = new THREE.SphereGeometry(1, 32, 26), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = Math.max(0, -y), full = 1 + 0.5 * k * k * (1 - k);
      p.setXYZ(i, p.getX(i) * 0.092 * full, y * 0.12, p.getZ(i) * 0.098 * full + 0.012 * k * k);
    }
    g.computeVertexNormals();
    mesh(g, skin, head, 0, -0.002, 0);
  }
  blob(0.0125, 0.95, 1.25, 1.1, skin, head, 0, -0.012, 0.099);     // nose
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    eyes.push(blob(0.0088, 1, 1.35, 0.5, black, head, s * 0.034, 0.008, 0.0915));
    const brow = mesh(new THREE.CapsuleGeometry(0.0042, 0.024, 4, 8), hairMat, head, s * 0.035, 0.043, 0.0915);
    brow.rotation.z = Math.PI / 2 - s * 0.1;
    brows.push(brow);
  }
  // a small, slightly lopsided smile
  tube([[-0.018, -0.057, 0.0925], [0, -0.0615, 0.0955], [0.021, -0.055, 0.092]], 0.0021, mat(0x7c4a35, 0.7), head);

  // Black glasses: two rounded frames, a bridge and arms running back under the headphones
  const roundRect = (path, w, h, r) => {
    path.moveTo(-w + r, -h); path.lineTo(w - r, -h); path.quadraticCurveTo(w, -h, w, -h + r);
    path.lineTo(w, h - r); path.quadraticCurveTo(w, h, w - r, h); path.lineTo(-w + r, h);
    path.quadraticCurveTo(-w, h, -w, h - r); path.lineTo(-w, -h + r); path.quadraticCurveTo(-w, -h, -w + r, -h);
    return path;
  };
  const rim3 = roundRect(new THREE.Shape(), 0.0315, 0.0245, 0.013);
  rim3.holes.push(roundRect(new THREE.Path(), 0.0255, 0.0188, 0.01));
  const rimGeo = new THREE.ExtrudeGeometry(rim3, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 8 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbcd2ff, transparent: true, opacity: 0.13, roughness: 0.05, clearcoat: 1, depthWrite: false });
  const glassGeo = new THREE.ShapeGeometry(roundRect(new THREE.Shape(), 0.026, 0.0195, 0.01));
  for (const s of [-1, 1]) {
    const lens = new THREE.Group();
    lens.position.set(s * 0.0365, 0.006, 0.103);
    lens.rotation.y = s * 0.16;
    head.add(lens);
    mesh(rimGeo, black, lens);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.z = 0.002;
    lens.add(glass);
    tube([[s * 0.067, 0.014, 0.098], [s * 0.088, 0.013, 0.06], [s * 0.096, 0.008, 0]], 0.0032, black, head);
  }
  tube([[-0.0085, 0.01, 0.107], [0, 0.0135, 0.1095], [0.0085, 0.01, 0.107]], 0.0032, black, head);

  // Messy hair: a cap over the skull plus locks that fall forward and sideways from the crown
  const cap = mesh(new THREE.SphereGeometry(0.1, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1.0, 1.08, 1.06), hairMat, head, 0, 0.026, -0.008);
  cap.rotation.x = -0.52; // hairline up at the forehead
  const nape = mesh(new THREE.SphereGeometry(0.0985, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(0.98, 1.04, 1.12), hairMat, head, 0, 0.012, -0.006);
  nape.rotation.x = -1.5; // the back of the head, down to the neck
  const lockGeo = new THREE.ConeGeometry(0.0205, 0.082, 7, 5);
  {
    const p = lockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = (p.getY(i) + 0.041) / 0.082;
      p.setZ(i, p.getZ(i) * 0.62 - k * k * 0.03); // flat, and curling back in at the tip
      p.setY(i, p.getY(i) + 0.03);
    }
    lockGeo.computeVertexNormals();
  }
  {
    const rand = ((n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646)(41);
    const spots = [];
    // rows from the crown down; the front row is the fringe
    for (const [tilt, count, size] of [[0.16, 5, 0.9], [0.5, 11, 1], [0.86, 15, 1], [1.2, 17, 0.9], [1.65, 15, 0.8]]) {
      for (let i = 0; i < count; i++) {
        const around = ((i + rand() * 0.7) / count) * Math.PI * 2, front = Math.cos(around);
        if (tilt > 0.8 && front > 0.5 || tilt > 1 && front > 0.15 || tilt > 1.5 && front > -0.35) continue; // face and ears stay clear
        spots.push([tilt + (rand() - 0.5) * 0.16 - Math.max(0, front) * 0.1, around, size * (0.85 + rand() * 0.4)]);
      }
    }
    const fringeFrom = spots.length;
    for (let i = 0; i < 11; i++) spots.push([0.6 + rand() * 0.12, -0.95 + i * 0.19 + rand() * 0.08, 0.8 + rand() * 0.28]);
    const locks = new THREE.InstancedMesh(lockGeo, hairMat, spots.length);
    const n = new THREE.Vector3(), down = new THREE.Vector3(), side = new THREE.Vector3(), along = new THREE.Vector3(), m = new THREE.Matrix4(), big = new THREE.Vector3();
    spots.forEach(([tilt, around, size], i) => {
      n.set(Math.sin(tilt) * Math.sin(around), Math.cos(tilt), Math.sin(tilt) * Math.cos(around));
      down.set(n.x * 0.5 + 0.35, -0.35, n.z + 0.45).addScaledVector(n, -(n.x * (n.x * 0.5 + 0.35) - n.y * 0.35 + n.z * (n.z + 0.45))).normalize(); // sweeps down and to one side
      along.copy(down).addScaledVector(n, i >= fringeFrom ? 0.02 + rand() * 0.14 : 0.16 + rand() * 0.34);
      along.x += (rand() - 0.5) * 0.5; along.z += (rand() - 0.5) * 0.4;
      along.normalize();
      side.crossVectors(along, n).normalize();
      const out = new THREE.Vector3().crossVectors(side, along).normalize();
      m.makeBasis(side, along, out).scale(big.setScalar(size));
      m.setPosition(n.x * 0.096, 0.03 + n.y * 0.1, -0.01 + n.z * 0.098);
      locks.setMatrixAt(i, m);
    });
    locks.castShadow = locks.receiveShadow = true;
    head.add(locks);
  }

  // Ears and over-ear headphones
  for (const s of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(s * 0.101, 0.002, -0.006);
    cup.rotation.z = Math.PI / 2;
    head.add(cup);
    taper(0.039, 0.039, 0.02, cushion, cup, 0, s * 0.002, 0);
    taper(0.036, 0.036, 0.018, graphite, cup, 0, -s * 0.016, 0);
    const ring = mesh(new THREE.TorusGeometry(0.027, 0.0022, 8, 28), cord, cup, 0, -s * 0.0255, 0);
    ring.rotation.x = Math.PI / 2;
  }
  const band = mesh(new THREE.TorusGeometry(0.115, 0.0095, 10, 40, Math.PI), graphite, head, 0, 0.012, -0.006);
  band.scale.set(1, 1.14, 1.5);
  const headRest = head.quaternion.clone();

  // The projects window that opens over his code when you press View projects
  const galleryTex = canvasTex(1792, Math.round((1792 * SCREEN_H) / SCREEN_W));
  const gallery = new THREE.Mesh(screen.geometry, new THREE.MeshBasicMaterial({ map: galleryTex, toneMapped: false, transparent: true }));
  gallery.rotation.y = Math.PI;
  gallery.position.z = screen.position.z - 0.002;
  gallery.visible = false;
  monitor.add(gallery);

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
  function texToView(x, y, tex) {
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
  // Sets a screen picture up so it can be drawn in page pixels, as the camera's last frame shows it
  function inPagePixels(c) {
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    // The camera's last frame decides which part of the page each texel shows
    const keep = state.t;
    render(END);
    const p0 = texToView(0, 0, c), p1 = texToView(c.width, c.height, c);
    render(keep);
    const sx = c.width / (p1.x - p0.x), sy = c.height / (p1.y - p0.y);
    g.setTransform(sx, 0, 0, sy, -p0.x * sx, -p0.y * sy);
    return g;
  }
  function drawScreen() {
    const g = inPagePixels(screenTex.image);
    drawSection(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    screenTex.needsUpdate = true;
  }

  // What he is typing (shown on the way to the projects)
  let codeTex = null;
  function drawCode() {
    if (codeTex) { codeTex.needsUpdate = true; return; }
    codeTex = canvasTex(1200, Math.round((1200 * SCREEN_H) / SCREEN_W));
    const c = codeTex.image, g = c.getContext("2d");
    const [key, str, name, plain, faint] = ["#8fb0ff", "#8fd6b4", "#e6e9f2", "#a9b0c2", "#565d70"];
    g.fillStyle = "#14161d"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#1b1e27"; g.fillRect(0, 0, c.width, 46);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(28 + i * 26, 23, 7.5, 0, 7); g.fill(); });
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace";
    g.font = `500 20px ${mono}`; g.fillStyle = plain; g.fillText("portfolio.js", 126, 30);
    g.font = `500 27px ${mono}`;
    const lines = [
      [[key, "import"], [name, " { projects } "], [key, "from"], [str, ' "./work"']],
      [],
      [[key, "const"], [name, " clarence = {"]],
      [[plain, "  role:  "], [str, '"full-stack developer"'], [plain, ","]],
      [[plain, "  stack: ["], [str, '"Django"'], [plain, ", "], [str, '"React"'], [plain, ", "], [str, '"Vue"'], [plain, "],"]],
      [[name, "}"]],
      [],
      [[key, "for"], [name, " (const project "], [key, "of"], [name, " projects) {"]],
      [[name, "  build(project)"]],
      [[name, "  test(project)"]],
      [[name, "}"]],
      [],
      [[key, "open"], [name, "("], [str, '"~/projects"'], [name, ")"]],
    ];
    lines.forEach((runs, i) => {
      const y = 98 + i * 44;
      let x = 96;
      g.fillStyle = faint; g.fillText(String(i + 1).padStart(2), 30, y);
      for (const [col, text] of runs) { g.fillStyle = col; g.fillText(text, x, y); x += g.measureText(text).width; }
      if (i === lines.length - 1) { g.fillStyle = "#6d8bff"; g.fillRect(x + 5, y - 24, 14, 30); }
    });
    codeTex.needsUpdate = true;
  }

  // The projects as a tidy grid, taken from the page's own project list
  function drawGallery() {
    const css = getComputedStyle(document.documentElement);
    const v = (n, or) => css.getPropertyValue(n).trim() || or;
    const g = inPagePixels(galleryTex.image);
    const top = document.querySelector(".topbar")?.offsetHeight || 48, vw = window.innerWidth, vh = window.innerHeight;
    g.fillStyle = v("--bg", "#1f1f24"); g.fillRect(-1e4, -1e4, 3e4, 3e4);
    const names = document.querySelectorAll(".project-tab-name");
    const items = [...document.querySelectorAll(".project-spread")].map((n, i) => ({
      img: n.querySelector(".shot img"),
      name: names[i]?.textContent || "",
    })).filter((item) => item.img); // the overview has no picture of its own
    const cols = vw < 700 ? 1 : items.length > 4 && vw > vh ? 3 : 2, rows = Math.ceil(items.length / cols);
    const pad = Math.max(20, Math.min(vw, vh) * 0.06), gap = pad * 0.5, size = Math.max(15, Math.min(24, vh * 0.028)), text = size * 2;
    const wide = Math.min(vw - pad * 2, (vh - top) * 2.2), left = (vw - wide) / 2;
    const cw = (wide - gap * (cols - 1)) / cols, ch = (vh - top - pad * 1.5 - gap * (rows - 1)) / rows;
    items.forEach(({ img, name }, i) => {
      const row = Math.floor(i / cols), short = cols - Math.min(cols, items.length - row * cols); // a short last row sits in the middle
      const x = left + (i % cols + short / 2) * (cw + gap), y = top + pad * 0.75 + row * (ch + gap), ih = ch - text;
      g.save();
      g.beginPath(); g.roundRect(x, y, cw, ih, 14); g.clip();
      g.fillStyle = v("--surface", "#2a2b33"); g.fillRect(x, y, cw, ih);
      if (img?.complete && img.naturalWidth) {
        const k = Math.max(cw / img.naturalWidth, ih / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
        const focus = parseFloat((img.style.objectPosition || "50% 0%").split(" ")[1]) / 100 || 0;
        g.drawImage(img, x + (cw - w) / 2, y + (ih - h) * focus, w, h);
      }
      g.restore();
      g.font = `600 ${size}px ${v("--font-display", v("--font-sans", "sans-serif"))}`;
      g.fillStyle = v("--text", "#eee");
      g.fillText(name, x + 2, y + ih + size * 1.4);
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    galleryTex.needsUpdate = true;
    renderer.initTexture(galleryTex); // upload now, not in the middle of the move
  }
  // Both pictures are drawn when the button is hovered, focused or touched, so the click itself starts at once
  let drawnFor = "";
  function prepareProjects() {
    const loaded = [...document.querySelectorAll(".project-spread .shot:first-child img")].filter((img) => img.complete).length;
    const now = [W, H, document.documentElement.classList.contains("dark"), loaded].join();
    if (now === drawnFor) return;
    drawnFor = now;
    drawCode();
    renderer.initTexture(codeTex);
    drawGallery();
  }

  // Lamp: on in dark mode, off in light mode.
  function applyTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    bulb.intensity = isDark ? 1.5 : 0;
    // day: bright and even. night: the room goes dim and the screen, LEDs and lamp do the work
    sky.intensity = isDark ? 0.62 : 1.6;
    sky.color.set(isDark ? 0x9fb2ff : 0xe4e9ff);
    sun.intensity = isDark ? 0.85 : 2.3;
    sun.color.set(isDark ? 0xc3cfff : 0xfff1de);
    rim.intensity = isDark ? 1.7 : 1.2;
    rim.color.set(isDark ? 0x7a8cff : 0xcfe3ff);
    screenLight.intensity = isDark ? 3.4 : 0;
    stripLight.intensity = isDark ? 2.4 : 0;
    nightParts.forEach((m) => { m.visible = isDark; });
    silver.color.set(isDark ? 0x4a4f60 : 0xd5d8de);
    badgeMat.color.set(isDark ? 0x9db8ff : 0x9aa0ac);
    floor.material.opacity = isDark ? 0.42 : 0.3;
    mirror.setStrength(isDark ? 0.5 : 0.2);
    bulbMat.color.set(isDark ? 0xfff3c4 : 0xd9d9d4);
  }
  applyTheme();
  let lookBefore = document.documentElement.className;
  new MutationObserver(() => {
    const look = document.documentElement.className.replace(/\s*\briding\b/, "").trim(); // "riding" changes nothing here
    if (look === lookBefore) return;
    lookBefore = look;
    drawScreen(); applyTheme(); render(state.t);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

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
  let W = 1, H = 1, fitPx = 1;
  const base = { pos: new THREE.Vector3(), offX: 0, offY: 0 };
  // The desk turns a little as the mouse moves (eased toward the target every frame)
  const turn = { x: 0, y: 0, toX: 0, toY: 0 };
  const viewPos = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  const FOV = camera.fov;
  function layout() {
    const hr = hero.getBoundingClientRect();
    W = Math.max(1, hr.width); H = Math.max(1, hr.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const sr = sceneBox.getBoundingClientRect();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    fitPx = Math.max(80, Math.min(sr.height, sr.width));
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
    open: [2.5, 2.85],   // View projects only: the projects window opens over his code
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
  let playing = null, busy = false;

  function aimArm(arm, worldTarget, k, from = arm.rest) {
    arm.fore.quaternion.copy(arm.bend).slerp(NO_TURN, Math.max(0, k)); // the elbow straightens as he reaches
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
    focus.lerpVectors(headPos, sc, camera.aspect < 1 ? 0.08 : 0.5); // a tall phone view only has room for him
    wide.copy(sc).addScaledVector(sn, 1.25).add(v3.set(0, 0.38, 0));
    nearHim.copy(base.pos).sub(headPos).setY(0).normalize().multiplyScalar(1.25).add(headPos);
    nearHim.y = headPos.y + 0.22; // about eye level, a little above him
    return nearHim;
  }
  // Yanked: gets going fast (cubic in), rips across, then stops hard (quint out).
  const snap = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 5 / 2);
  // The monitor shell (not the screen) can sit on the glide line; hide it for those frames.
  const monitorShell = monitor.children.filter((m) => m !== screen && m !== gallery);

  /* He notices the cursor only when it comes close: k eases to 1, he leans out and nods once. */
  const notice = { k: 0, to: 0, at: -9, nodded: -9 };
  const pointer = { x: 0, y: 0, on: false };
  const HIM = new THREE.Vector3(CHAIR.x + 0.08, 1.14, CHAIR.z + 0.1); // his head, at rest, on the desk
  const NOD = 0.95;
  function watchPointer(dt) {
    let near = false;
    if (pointer.on && !playing && !busy && state.t === 0) {
      v1.copy(HIM);
      desk.localToWorld(v1).project(camera);
      const reach = Math.min(190, Math.max(64, fitPx * 0.23)) * (notice.to ? 1.3 : 1); // a little slack, so he doesn't flicker at the edge
      near = Math.hypot(((v1.x + 1) / 2) * W - pointer.x, ((1 - v1.y) / 2) * H - pointer.y) < reach;
    }
    if (near && !notice.to) notice.at = state.clock;
    notice.to = near ? 1 : 0;
    notice.k += (notice.to - notice.k) * (1 - Math.exp(-dt * (near ? 7 : 4)));
    if (Math.abs(notice.to - notice.k) < 0.002) notice.k = notice.to;
    // one nod, once he has turned to you; not again for a few seconds
    if (near && state.clock - notice.at > 0.4 && state.clock - notice.nodded > 5 && notice.nodded < notice.at) notice.nodded = state.clock;
    return notice.k !== notice.to || state.clock - notice.nodded < NOD;
  }

  let ride = ""; // "projects" while the View projects button's move plays
  let scopeTick = 0;
  let shadowTick = 0;
  function render(t) {
    const clock = state.clock;
    hero.style.setProperty("--out", smooth(ramp(t, T.out)).toFixed(3));

    // idle life
    leds.forEach((m, i) => { m.emissiveIntensity = Math.sin(clock * (2 + i) + i * 1.7) > 0 ? 2.4 : 0.15; });
    if (++scopeTick % 6 === 0) drawScope(clock * 3);

    // peek: slide over on the chair and lean out from behind the monitor
    const peek = smooth(ramp(t, T.peek));
    const seen = smooth(notice.k);
    const lean = 0.17 + 0.27 * Math.max(peek, seen); // at rest he sits a little to the side; the web shot leans out exactly as far as noticing you does
    hero3.position.x = CHAIR.x + 0.42 * lean;
    hero3.position.z = CHAIR.z + 0.04 + 0.08 * lean;
    hips.rotation.y = 0.45 * lean;
    spine.rotation.z = -0.62 * lean;
    spine.rotation.x = 0.12 - 0.12 * lean + Math.sin(clock * 1.3) * 0.01;
    hero3.updateMatrixWorld(true);
    // head: nodding along to the music, then turn to you
    const typing = (1 - peek) * (1 - seen);
    head.quaternion.copy(headRest);
    head.rotateX(Math.sin(clock * 0.9) * 0.03 + Math.max(0, Math.sin(clock * 8.8)) ** 2 * 0.075 * typing);
    head.rotateZ(Math.sin(clock * 0.55) * 0.035 * typing);
    const facing = Math.max(peek * 0.9, seen * 0.95);
    if (facing > 0) {
      const restQ = head.quaternion.clone();
      head.lookAt(camera.position);
      q1.copy(head.quaternion);
      head.quaternion.copy(restQ).slerp(q1, facing);
    }
    const nod = (clock - notice.nodded) / NOD;
    if (nod > 0 && nod < 1) head.rotateX(Math.sin(nod * Math.PI * 2) ** 2 * (nod < 0.5 ? 0.26 : 0.15) * seen);
    const blink = clock % 3.9 < 0.13 || (clock + 1.1) % 9.7 < 0.13 ? 0.12 : 1;
    eyes.forEach((m) => { m.scale.y = blink; });
    brows.forEach((m) => { m.position.y = 0.043 + 0.007 * seen; });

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
      const k = 1 - smooth(ramp(t, [0, 0.6])); // straightens out before the intro moves
      viewPos.copy(base.pos).sub(LOOK).applyAxisAngle(UP, -turn.x * 0.2 * k);
      viewPos.y += turn.y * 0.32 * k;
      camera.position.copy(viewPos.add(LOOK));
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
    for (const [arm, ph] of [[armL, 0], [armR, 1.3]]) {
      arm.pivot.quaternion.copy(arm.rest);
      arm.pivot.rotateX(Math.sin(clock * 9 + ph) * 0.05 * typing);
    }
    const aim = smooth(ramp(t, T.aim));
    const haul = smooth(ramp(t, T.tug));
    aimArm(armR, webEnd, aim, armR.pivot.quaternion.clone());
    aimArm(armL, v2.lerpVectors(handPos, webEnd, 0.35), haul, armL.pivot.quaternion.clone());

    [armL, armR].forEach((arm, i) => arm.fore.rotateX(Math.max(0, Math.sin(clock * 11 + i * 2.1)) * 0.07 * typing)); // keystrokes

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

    // View projects: the projects window opens over his code
    const open = ride ? ramp(t, T.open) : 0;
    gallery.visible = open > 0;
    if (gallery.visible) {
      gallery.scale.setScalar(0.8 + 0.2 * (1 - (1 - open) ** 3));
      gallery.material.opacity = Math.min(1, open * 4);
    }

    // once the camera reaches the monitor, hide him so it never clips through
    screen.getWorldPosition(sc);
    const side = v1.copy(camera.position).sub(sc).dot(sn.set(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(q1)));
    const shellHidden = glide > 0 && zoom === 0 && Math.abs(side) < 0.06; // only if the camera is passing through it
    monitorShell.forEach((m) => { m.visible = !shellHidden; });
    // hide him only if the camera would be inside him
    spine.getWorldPosition(v1);
    hero3.visible = camera.position.distanceTo(v1) > 0.32 && camera.position.distanceTo(headPos.setFromMatrixPosition(head.matrixWorld)) > 0.16;

    if (lite && shadowTick++ % 4 === 0) renderer.shadowMap.needsUpdate = true;
    mirror.update(t < T.snap[0]); // the camera flies past the floor after that
    renderer.render(scene, camera);
  }

  /* ---------- playback ---------- */
  let idleTick = 0;
  let slowFrames = 0;
  let visible = true;
  let last = performance.now();
  function frame(now) {
    const raw = now - last;
    // Capped so a hiccup doesn't skip the action, but loose enough to keep real time on slow machines.
    const dt = Math.min(0.1, raw / 1000);
    last = now;
    // Dropping frames during the intro? Draw fewer pixels (a covered tab's 1s gaps don't count).
    if (playing && raw > 26 && raw < 250) {
      if (++slowFrames >= 10 && pixelRatio > 0.6) {
        slowFrames = 0;
        pixelRatio = Math.max(0.6, pixelRatio * 0.8);
        renderer.setPixelRatio(pixelRatio);
        if (!document.documentElement.classList.contains("lite")) goLite();
      }
    } else if (slowFrames > 0) slowFrames -= 0.5;
    state.clock += dt;
    const ease = 1 - Math.exp(-dt * 5);
    turn.x += (turn.toX - turn.x) * ease;
    turn.y += (turn.toY - turn.y) * ease;
    const turning = Math.abs(turn.toX - turn.x) + Math.abs(turn.toY - turn.y) > 0.01;
    const reacting = watchPointer(dt);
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
    // Idle: ~30 fps (20 in light mode) is plenty for the sway and blinking LEDs. Playing: every frame.
    idleTick = (idleTick + 1) % (lite ? 3 : 2);
    if (playing || (visible && (idleTick === 0 || ((turning || reacting) && !lite)))) render(state.t);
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

  // The last frame is the real section (drawn on the monitor), so the hand-off only
  // holds that frame over the page, jumps, and fades it out.
  async function forward(target, speed = 1, to = "") {
    busy = true;
    if (to) {
      ride = to;
      prepareProjects();
      screen.material.map = codeTex;
      // pictures the page hasn't loaded yet are added as they arrive
      document.querySelectorAll(".project-spread .shot:first-child img").forEach((img) => {
        if (img.complete) return;
        img.loading = "eager";
        img.addEventListener("load", () => { if (ride) prepareProjects(); }, { once: true });
      });
    }
    await play(END, speed);
    const still = document.createElement("canvas");
    const r = canvas.getBoundingClientRect();
    still.className = to ? "hero-still is-opening" : "hero-still";
    still.width = canvas.width; still.height = canvas.height;
    Object.assign(still.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    render(state.t);
    still.getContext("2d").drawImage(canvas, 0, 0);
    document.body.append(still);
    if (to) {
      ride = ""; // back to Who I am on his screen for the way up
      screen.material.map = screenTex;
      codeTex.dispose();
      galleryTex.dispose();
      drawnFor = "";
    } else {
      document.querySelector("#about .section-head")?.classList.add("is-visible");
      window.whoamiTerm?.show();
    }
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
  // Re-frame whenever the space for the scene changes, not only when the window does.
  new ResizeObserver(() => { if (!playing) layout(); }).observe(sceneBox);
  document.fonts?.ready.then(layout);
  layout();
  // The monitor's copy of Who I am follows the page's layout (after the terminal re-fits)
  let redraw = 0;
  const redrawSoon = () => { clearTimeout(redraw); redraw = setTimeout(() => { drawScreen(); render(state.t); }, 300); };
  redrawSoon();
  window.addEventListener("resize", redrawSoon);
  document.fonts?.ready.then(redrawSoon);
  if (reduce) return; // static scene, normal scrolling

  const aimPointer = (e) => {
    const r = hero.getBoundingClientRect();
    Object.assign(pointer, { x: e.clientX - r.left, y: e.clientY - r.top, on: true });
  };
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      turn.toX = (e.clientX / window.innerWidth) * 2 - 1;
      turn.toY = (e.clientY / window.innerHeight) * 2 - 1;
      aimPointer(e);
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { turn.toX = turn.toY = 0; pointer.on = false; });
  } else {
    // No cursor on touch: a tap on him does it
    let away = 0;
    hero.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      aimPointer(e);
      clearTimeout(away);
      away = setTimeout(() => { pointer.on = false; }, 2600);
    });
  }

  // Hook for main.js paged scrolling (desktop wheel + keys)
  window.heroIntro = {
    get busy() { return busy; },
    // The "View projects" button: the same move into a screen of projects, landing at `target`.
    // Answers false when it can't play from here (not at the top, or already moving).
    prepare() { if (!busy && state.t === 0) prepareProjects(); },
    async play(speed, target) {
      if (!atTop() || state.t !== 0 || busy) return false;
      await forward(target, speed, "projects");
      return true;
    },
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

/* One transparent WebGL canvas over the whole page, used for two effects:
   1. A few 3D sakura petals drift across each chapter opening (stronger in the middle of the opening).
   2. The hero word KASANE turns into ~1,100 petals: the word is drawn on a hidden 2D canvas, sampled
      every 7 px, and each sample becomes a petal that the wind peels off as you scroll.
   It renders only while one of those moments is on screen. */
import { $, clamp, ease } from "../core/utils.js";
import { state, motionOn } from "../core/state.js";
import { schedule } from "../core/scroll-motion.js";
import { createPetalMaterial } from "./petal-material.js";
import { petalShape } from "./petal-shape.js";

const canvas = $(".landing-petals");
const TITLE_WEIGHT = 800; // the hero word's font (css/sections/hero.css)
const TITLE_FAMILY = '"Shippori Mincho B1"';
const hero = $(".hero");
const heroTitle = $(".hero-title");
const petalCount = innerWidth <= 760 ? 22 : 42;
let renderer = null;
let scene, camera, mesh, dummy;
let raf = 0;
let last = 0;
let time = 0;
let failed = false;

function petalGeometry(zOffset) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(petalShape.position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(petalShape.uv, 2));
  geometry.setIndex(petalShape.index);
  geometry.translate(0, -0.6, zOffset); // pivot at the petal's base
  geometry.computeVertexNormals();
  return geometry;
}
function petalTexture() {
  const map = new THREE.Texture(window.kasaneLoading.images.PETAL);
  map.encoding = THREE.sRGBEncoding;
  map.needsUpdate = true;
  return map;
}

function setup() {
  if (renderer || failed || !window.kasaneLoading.images.PETAL?.naturalWidth) return;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    renderer.setClearColor(0, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.z = 12;
    mesh = new THREE.InstancedMesh(petalGeometry(-0.09), createPetalMaterial(petalTexture()), petalCount);
    mesh.frustumCulled = false;
    scene.add(mesh);
    scene.add(new THREE.HemisphereLight(0xffeedb, 0x71805c, 1.2));
    const sun = new THREE.DirectionalLight(0xffddd0, 2);
    sun.position.set(3, 6, 8);
    scene.add(sun);
    dummy = new THREE.Object3D();
    resize();
  } catch (error) {
    failed = true;
    canvas.hidden = true;
    console.warn("Landing petals unavailable; scroll story remains fully usable.", error);
  }
}

function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, state.metrics.mobile ? 1 : 1.25));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

function hide() {
  canvas.style.opacity = 0;
  last = 0;
}

function paint(now) {
  raf = 0;
  if (
    !motionOn() ||
    document.hidden ||
    document.body.classList.contains("modal-open") ||
    document.documentElement.classList.contains("threshold-active")
  ) {
    return hide();
  }
  const { vh, mobile } = state.metrics;
  const y = scrollY;
  const titleProgress = clamp((y - state.metrics.top.top) / state.metrics.top.travel);
  const titleActive = titleProgress > 0.015 && titleProgress < 0.9 && y >= state.metrics.top.top - vh * 0.1;

  // Which chapter opening are we closest to? weight peaks halfway through it.
  let closest = null;
  let weight = 0;
  for (const id of ["world", "revenants", "arts", "districts", "begin"]) {
    const t = (y - state.metrics[id].top + vh * 0.25) / (vh * 1.45);
    if (t > 0 && t < 1 && Math.sin(t * Math.PI) > weight) {
      weight = Math.sin(t * Math.PI);
      closest = { id, t };
    }
  }
  if (!closest && !titleActive) return hide();
  setup();
  if (!renderer) return;

  canvas.style.opacity = (titleActive ? 1 : weight * (mobile ? 0.45 : 0.7)).toFixed(3);
  time += last ? Math.min((now - last) / 1000, 0.04) : 0.016;
  last = now;
  mesh.visible = !!closest;
  const chapterT = closest ? closest.t : 0;
  const span = (11 * innerWidth) / innerHeight;
  for (let i = 0; i < petalCount; i++) {
    const seed = (i * 0.61803398875) % 1; // golden-ratio spacing: even, never in rows
    const q = (i * 0.381966) % 1;
    dummy.position.set(
      (seed - 0.5) * span + Math.sin(time * 0.24 + i) * 0.35 + (chapterT - 0.5) * 5,
      (q - 0.5) * 10 + Math.sin(i * 3.7 + time * 0.4) * 0.3 - (chapterT - 0.5) * 8,
      -4 + (i % 7) * 1.1,
    );
    dummy.rotation.set(i + time * (0.3 + q * 0.4), i * 2 + time * 0.5, seed * 6 + chapterT * 2);
    dummy.scale.setScalar(0.055 + (i % 5) * 0.022);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  renderer.render(scene, camera);
  if (titleActive) titlePetals.render(titleProgress);
  raf = requestAnimationFrame(paint);
}

export function wakePetals() {
  if (!raf) raf = requestAnimationFrame(paint);
}

/* ---------- The KASANE word as petals ---------- */
const hash = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const titlePetals = {
  box: null, // where the h1 sits inside the hero frame
  mesh: null,
  scene: null,
  camera: null,
  material: null,
  seeds: [],
  builtForMobile: null,

  // Where the word's letters really are. The h1's box is a line box, so the letters' top and height
  // come from the font's own metrics (the same numbers the browser used to lay out the line).
  measure(metrics) {
    if (state.titlePetals && this.builtForMobile !== metrics.mobile) this.dispose();
    const h = $(".hero-title h1");
    const font = parseFloat(getComputedStyle(h).fontSize);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${TITLE_WEIGHT} ${font}px ${TITLE_FAMILY}`;
    const m = ctx.measureText("KASANE");
    const baseline = (h.offsetHeight - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    this.box = {
      x: heroTitle.offsetLeft + h.offsetLeft,
      y: heroTitle.offsetTop + h.offsetTop + baseline - m.actualBoundingBoxAscent,
      w: h.offsetWidth,
      h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
      left: heroTitle.offsetLeft, // the title scales around its left centre
      middle: heroTitle.offsetTop + heroTitle.offsetHeight / 2,
    };
  },
  dispose() {
    this.mesh.geometry.dispose();
    this.material.map.dispose();
    this.material.dispose();
    state.titlePetals = false;
    this.mesh = null;
    this.scene = null;
  },

  // Sample the word's pixels: every opaque 7 px cell becomes one petal's home position (0 to 1).
  sampleWord() {
    const c = document.createElement("canvas");
    c.width = 1100;
    c.height = 270;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.font = `${TITLE_WEIGHT} 260px ${TITLE_FAMILY}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff";
    const text = "KASANE";
    const spacing = -260 * 0.01; // the h1's letter-spacing
    const metrics = ctx.measureText(text);
    const asc = metrics.actualBoundingBoxAscent;
    const des = metrics.actualBoundingBoxDescent;
    let width = -spacing;
    for (const ch of text) width += ctx.measureText(ch).width + spacing;
    let x = 8;
    for (const ch of text) {
      ctx.fillText(ch, x, asc + 8);
      x += ctx.measureText(ch).width + spacing;
    }
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
    const samples = [];
    for (let py = 9; py < asc + des + 8; py += 7)
      for (let px = 9; px < width + 8; px += 7)
        if (pixels[(py * c.width + px) * 4 + 3] > 170)
          samples.push([
            (px - 8 + (hash(px * 13 + py) - 0.5) * 6) / width,
            (py - 8 + (hash(py * 19 + px) - 0.5) * 6) / (asc + des),
          ]);
    return samples;
  },

  build() {
    if (
      state.titlePetals ||
      !this.box ||
      !document.fonts.check(`${TITLE_WEIGHT} 160px ${TITLE_FAMILY}`) ||
      !window.kasaneLoading.images.PETAL?.naturalWidth
    )
      return;
    const samples = this.sampleWord();
    const cap = state.metrics.mobile ? 370 : 1100;
    const step = Math.max(1, Math.ceil(samples.length / cap));
    this.seeds = [];
    for (let i = 0; i < samples.length; i += step)
      this.seeds.push({ x: samples[i][0], y: samples[i][1], a: hash(i + 1), b: hash(i + 7), c: hash(i + 19) });
    this.material = new THREE.MeshStandardMaterial({
      map: petalTexture(),
      color: new THREE.Color("#fff0e7").convertSRGBToLinear(),
      roughness: 0.67,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      opacity: 0,
    });
    this.scene = new THREE.Scene();
    // An orthographic camera in CSS pixels, so petal positions can come straight from the h1's layout box.
    this.camera = new THREE.OrthographicCamera(0, innerWidth, 0, innerHeight, 0.1, 2000);
    this.camera.position.z = 1000;
    this.mesh = new THREE.InstancedMesh(petalGeometry(-0.12), this.material, this.seeds.length);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    this.scene.add(new THREE.HemisphereLight("#fff8ef", "#aaa29f", 0.8));
    const light = new THREE.DirectionalLight("#fff7ed", 1.0);
    light.position.set(-300, -300, 800);
    this.scene.add(light);
    state.titlePetals = true;
    this.builtForMobile = state.metrics.mobile;
    hero.classList.add("kinetic-ready");
    schedule();
  },

  render(p) {
    this.build();
    if (!state.titlePetals) return;
    const b = this.box;
    const depart = ease(0.32, 0.9, p);
    const scale = 1 + depart * 0.14; // follows the h1's own scroll scale (js/sections/hero.js)
    const h = b.h * scale;
    const w = b.w * scale;
    const top = b.middle + (b.y - b.middle) * scale - p * 95;
    const left = b.left + (b.x - b.left) * scale - p * 35;
    this.camera.right = innerWidth;
    this.camera.bottom = innerHeight;
    this.camera.updateProjectionMatrix();
    this.material.opacity = ease(0.025, 0.16, p) * (1 - ease(0.73, 0.9, p));
    this.seeds.forEach((s, i) => {
      const release = ease(0.16 + s.a * 0.13, 0.72 + s.b * 0.13, p); // each petal lets go at its own moment
      const angle = s.a * 6.28 + time * (0.6 + s.c * 0.7) * release;
      const depth = release * (s.c - 0.25) * 190;
      const perspective = 900 / (900 - depth);
      const wind = release * (55 + s.b * 210 + Math.sin(time * 0.45 + s.a * 9) * 22);
      const slip = -Math.cos(angle) * release * (10 + s.c * 18);
      dummy.position.set(
        left + s.x * w + wind + slip,
        top + s.y * h + release * (30 + s.c * innerHeight * 0.42) + Math.sin(angle * 0.6) * release * 18,
        depth,
      );
      dummy.rotation.set(
        (s.b - 0.5) * 0.55 + angle * release,
        (s.c - 0.5) * 0.4 + Math.sin(angle) * release * 1.5,
        s.a * 6.28 + release * time * (0.2 + s.b * 0.25),
      );
      dummy.scale.setScalar((8 + s.b * 8) * (state.metrics.mobile ? 0.65 : 1) * perspective);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    renderer.autoClear = false; // draw on top of the chapter petals in the same canvas
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = true;
  },
};

export function initPagePetals(onMeasure) {
  onMeasure((metrics) => titlePetals.measure(metrics));
  window.addEventListener("scroll", wakePetals, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      resize();
      wakePetals();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", wakePetals);
  document.addEventListener("kasane:motion", wakePetals);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    failed = true;
    canvas.hidden = true;
    state.titlePetals = false;
    hero.classList.remove("kinetic-ready");
    schedule();
    cancelAnimationFrame(raf);
    raf = 0;
  });
  window.kasaneLoading.assetsReady.then(wakePetals);
}

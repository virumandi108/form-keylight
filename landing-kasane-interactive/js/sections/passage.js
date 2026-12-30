/* 門 Prologue · The passage. A real 3D forest (Three.js r128) that you walk through with the scroll bar:
   the section is 540svh tall, its frame is sticky, and scroll progress 0 → 1 is the camera's position
   on an authored path (up the stairs, through the torii gate, past the pine, toward the city).
   At the end, a copy of the hero fades in over the canvas, so the forest hands over to the page
   without a cut. Until then the page underneath is inert.
   Sound follows the walk: a low sting as you pass under the torii, and the forest drone fading as
   you leave the forest. */
import { $, $$, clamp, ease } from "../core/utils.js";
import { splitText } from "../core/split-text.js";
import { state, coarsePointer } from "../core/state.js";
import { measure } from "../core/scroll-motion.js";
import { scrollToY } from "../core/smooth-scroll.js";
import { closeMenu } from "../ui/chapter-rail.js";
import { gateSting, setDroneLevel } from "../ui/sound.js";
import { createForest } from "../three/forest.js";

const whisperWords = splitText($(".passage-whisper")); // "Even silence has a heartbeat.", one span per word
const GATE = 0.5; // where the camera passes under the torii (js/three/forest.js: the 0.46 → 0.68 segment)

const passage = $("#passage");
const frame = $("#passage-frame");
const canvas = $("#forest-canvas");
let forest = null;
let forestReady = false;
let target = 0; // where the scroll bar says the camera should be, 0 to 1
let journey = 0; // where the camera is drawn (only differs from target until the next frame)
let start = 0;
let length = 1;
let raf = 0;
let time = 8; // the forest's clock (wind, petals, flames); 8 s in so the wind is already moving
let lastFrame = 0;
let frameSamples = [];
let slowWindows = 0;
let lastStage = -1;
let crossed = false; // already under the gate, so the sting doesn't repeat until you walk back

// The arrival layer: a clone of the hero frame, shown over the canvas at the end of the walk.
function buildArrival() {
  const replica = $(".hero-frame").cloneNode(true);
  replica.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  replica.querySelectorAll("[aria-controls],[aria-labelledby],[aria-describedby]").forEach((el) => {
    el.removeAttribute("aria-controls");
    el.removeAttribute("aria-labelledby");
    el.removeAttribute("aria-describedby");
  });
  replica.querySelectorAll("a,button,input").forEach((el) => (el.tabIndex = -1));
  $(".arrival-scene").appendChild(replica);
}

function measurePassage() {
  start = passage.getBoundingClientRect().top + scrollY;
  length = Math.max(1, passage.offsetHeight - innerHeight);
  target = clamp((scrollY - start) / length);
  forest?.resize();
  wakeForest();
}

// Everything on the passage's overlay is a CSS variable derived from `journey`.
function paintJourney() {
  const p = journey;
  const arrive = ease(state.reduced ? 0.55 : 0.87, 1, p);
  frame.style.setProperty("--journey", p);
  frame.style.setProperty("--welcome", 1 - ease(0.025, 0.2, p)); // "Some doors remember you." fades first
  // The mid-walk line: its words surface one after another, then it grows and dissolves as you pass.
  whisperWords.forEach((word, i) => word.style.setProperty("--w", ease(0.3 + i * 0.024, 0.38 + i * 0.024, p)));
  frame.style.setProperty("--whisper-out", 1 - ease(0.56, 0.67, p));
  frame.style.setProperty("--whisper-scale", 1 + ease(0.52, 0.67, p) * 0.22);
  frame.style.setProperty("--ui", 1 - ease(0.8, 0.96, p));
  frame.style.setProperty("--arrival", arrive); // the hero copy fades in
  frame.style.setProperty("--scene", 1 - arrive); // while the 3D canvas fades out

  // The hero's entrance (css/sections/hero.css) plays each time you arrive in the city.
  document.documentElement.classList.toggle("hero-entered", arrive > 0.02);

  setDroneLevel(1 - 0.75 * ease(0.8, 1, p)); // the drone fades to a quiet bed as the forest ends
  if (p >= GATE && !crossed) {
    crossed = true;
    gateSting();
  } else if (p < GATE - 0.06) crossed = false;

  const end = start + length;
  const completed = target >= 1 && p > 0.999;
  passage.classList.toggle("passage-detached", !completed && scrollY > end);
  passage.classList.toggle("passage-finished", completed);
  document.documentElement.classList.toggle("threshold-active", !completed && scrollY < end + innerHeight * 0.5);
  const walking = !completed && scrollY < end;
  $$(".chrome, .rail, main").forEach((el) => (el.inert = walking));

  const stage = Math.round(p * 100);
  if (stage === lastStage) return;
  lastStage = stage;
  $(".passage-progress").setAttribute("aria-valuenow", stage);
  $("#passage-stage").textContent =
    p < 0.46 ? "The approach" : p < 0.68 ? "The threshold" : p < 0.79 ? "The ancient pine" : "The city wakes";
  $("#passage-instruction span:last-child").textContent =
    p < 0.06 ? "Scroll to walk through the gate" : "Keep walking";
}

function tick(now) {
  raf = 0;
  const raw = lastFrame ? now - lastFrame : 16.7;
  lastFrame = now;
  time += state.reduced ? 0 : Math.min(raw / 1000, 0.05);
  journey = target;
  paintJourney();
  const end = start + length;
  if (forestReady && target <= 1 && scrollY < end + innerHeight * 0.5) {
    forest.update(journey, time, state.reduced);
    forest.render();
    // If the machine can't hold 50 fps for two windows of 45 frames, render at a lower resolution.
    frameSamples.push(raw);
    if (frameSamples.length >= 45) {
      const fps = 1000 / (frameSamples.reduce((a, b) => a + b, 0) / frameSamples.length);
      slowWindows = !state.reduced && fps < 50 ? slowWindows + 1 : 0;
      if (slowWindows >= 2) {
        forest.lowerResolution();
        slowWindows = 0;
      }
      frameSamples = [];
    }
  }
  // Keep the wind moving while you are inside the passage, sleep once you leave it.
  if (!document.hidden && scrollY < end && !state.reduced) raf = requestAnimationFrame(tick);
}

function wakeForest() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
}

function skipPassage() {
  forest?.resetLook();
  closeMenu();
  journey = target = 1;
  scrollToY(start + length, { instant: true });
  paintJourney();
  measure();
  const h1 = $("main .hero-title h1");
  h1.tabIndex = -1;
  h1.focus({ preventScroll: true });
  wakeForest();
}

function replayPassage() {
  forest?.resetLook();
  closeMenu();
  journey = target = 0;
  scrollToY(start, { instant: true });
  measurePassage();
  paintJourney();
  $(".passage-top .brand").focus({ preventScroll: true });
}

function showLoading() {
  const { settled, total } = window.kasaneLoading;
  const p = settled / total;
  frame.style.setProperty("--asset", p);
  $("#intro-meter").setAttribute("aria-valuenow", Math.round(p * 100));
  $("#intro-status").textContent = settled === total ? "The forest is ready" : "The forest is waking";
}

export function initPassage() {
  buildArrival();
  $$("[data-replay-intro]").forEach((button) => button.addEventListener("click", replayPassage));
  // There's no skip button on screen (the walk is the way in), but Escape still jumps to the city.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.documentElement.classList.contains("threshold-active")) skipPassage();
  });
  window.addEventListener(
    "scroll",
    () => {
      target = clamp((scrollY - start) / length);
      wakeForest();
    },
    { passive: true },
  );
  window.addEventListener("resize", measurePassage, { passive: true });
  document.addEventListener("kasane:motion", measurePassage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    } else wakeForest();
  });

  window.addEventListener("kasane:asset-progress", showLoading);
  showLoading();
  window.kasaneLoading.assetsReady.then(() => {
    try {
      forest = createForest(canvas, window.kasaneLoading.images, window.kasaneLoading.geometry);
      forestReady = true;
      frame.classList.add("ready");
      window.kasaneLoading.finishScene();
    } catch (error) {
      console.warn("3D passage unavailable; showing accessible forest still.", error);
      frame.classList.add("passage-fallback-mode");
      window.kasaneLoading.finishScene(error);
    }
    // the loader fades out, then leaves the page
    const loader = $("#passage-loading");
    loader.classList.add("done");
    setTimeout(() => (loader.hidden = true), 900);
    measurePassage();
    wakeForest();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    forestReady = false;
    frame.classList.remove("ready");
    frame.classList.add("passage-fallback-mode");
  });

  if (location.hash && location.hash !== "#top") journey = 1; // deep links skip the walk
  measurePassage();
  paintJourney();

  // Mouse look: a small, bounded turn of the head layered on top of the scroll-driven camera path.
  frame.addEventListener(
    "pointermove",
    (e) => {
      if (state.reduced || coarsePointer.matches || innerWidth <= 760 || e.pointerType === "touch") return;
      forest?.setLook(clamp((e.clientX / innerWidth) * 2 - 1, -1, 1), clamp((e.clientY / innerHeight) * 2 - 1, -1, 1));
      wakeForest();
    },
    { passive: true },
  );
  const lookAhead = () => {
    forest?.setLook(0, 0);
    wakeForest();
  };
  frame.addEventListener("pointerleave", lookAhead);
  window.addEventListener("blur", lookAhead);
}

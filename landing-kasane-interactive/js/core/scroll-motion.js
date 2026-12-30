/* The scroll engine. No animation library: on every scroll it reads one number (scrollY), turns it
   into a progress value per chapter, and each section writes CSS variables from that. Scroll back and
   everything plays in reverse. Lenis (core/smooth-scroll.js) only smooths how scrollY moves. */
import { $, $$, clamp, ease } from "./utils.js";
import { state, motionOn } from "./state.js";

const sections = $$("main > section");
const parts = []; // section modules, updated in the order they were registered
const measureHooks = [];
let scheduled = false;
let lastY = scrollY;
let lastTime = performance.now();
let velocity = 0; // smoothed scroll speed, used for the hero title's skew

export function register(part) {
  parts.push(part);
}
export function onMeasure(hook) {
  measureHooks.push(hook);
}

function layoutTop(el) {
  let top = 0;
  for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

// Section positions in px. Each section's CSS says how it is stacked:
//   --scene-entry: 1  the chapter opens over the previous one (it starts with an aperture)
//   --scene-tail: 1   the chapter keeps one extra screen at its end for the next one to open over
export function measure() {
  const y = scrollY;
  const metrics = {
    vh: innerHeight,
    max: Math.max(1, document.documentElement.scrollHeight - innerHeight),
    mobile: innerWidth <= 760,
  };
  for (const el of sections) {
    const css = getComputedStyle(el);
    const tail = (parseFloat(css.getPropertyValue("--scene-tail")) || 0) * innerHeight;
    const entry = parseFloat(css.getPropertyValue("--scene-entry")) || 0;
    metrics[el.id] = {
      top: el.getBoundingClientRect().top + y,
      height: el.offsetHeight,
      tail,
      entry,
      // how far you scroll while the section's sticky frame is pinned
      travel: Math.max(1, el.offsetHeight - el.firstElementChild.offsetHeight - tail),
    };
  }
  metrics.sections = sections.map((el) => ({ id: el.id, top: metrics[el.id].top }));
  metrics.cards = $$(".district-card").map((el) => ({ top: layoutTop(el), height: el.offsetHeight }));
  const combatVisual = $(".combat-visual");
  metrics.combatVisual = { top: layoutTop(combatVisual), height: combatVisual.offsetHeight };
  state.metrics = metrics;
  measureHooks.forEach((hook) => hook(metrics));
  schedule();
}

export function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(update);
}

function update(now = performance.now()) {
  scheduled = false;
  const metrics = state.metrics;
  const y = scrollY;
  const vh = metrics.vh;
  const dt = Math.max(16, now - lastTime);
  velocity = velocity * 0.72 + clamp((y - lastY) / dt, -2, 2) * 0.28;
  lastY = y;
  lastTime = now;

  const frame = {
    y,
    vh,
    velocity,
    metrics,
    mobile: metrics.mobile,
    motion: motionOn(),
    // 0 to 1 while a section's sticky frame is pinned
    progress: (id) => clamp((y - metrics[id].top) / metrics[id].travel),
    // How far a chapter has arrived, as one eased number. Stacked chapters start when their aperture
    // opens (`stacked`, in screens after the section top); flowing chapters (phone, short windows)
    // start as they scroll into view (`flowing`).
    arrive: (id, stacked, flowing) => {
      const m = metrics[id];
      const [a, b] = m.entry ? stacked : flowing;
      return ease(vh * a, vh * b, y - m.top);
    },
  };

  for (const part of parts) {
    if (frame.motion || part.always) part.update(frame);
  }
  // Keep animating while the title's skew settles after a fast scroll.
  if (Math.abs(velocity) > 0.02 && motionOn()) schedule();
}

// Reduced motion and very short windows switch the page to its plain stacked layout.
export function applyMotion() {
  state.compact = innerHeight < 620;
  document.documentElement.classList.toggle("compact-layout", state.compact);
  document.documentElement.classList.toggle("reduced", state.reduced);
  for (const part of parts) {
    if (motionOn()) part.resume?.();
    else part.reset?.();
  }
  measure();
}

export function initScrollMotion() {
  document.documentElement.classList.add("landing-motion");
  // Measure again whenever a chapter changes height (fonts, images, viewport).
  const resize = new ResizeObserver(() => {
    if (!document.body.classList.contains("modal-open")) measure();
  });
  ["#arts", "#districts", "#begin", ".beat"].forEach((s) => resize.observe($(s)));
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", applyMotion, { passive: true });
}

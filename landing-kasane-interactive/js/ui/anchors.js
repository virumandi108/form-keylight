// In-page links. Every jump goes through scrollToY (Lenis when it's on), and stacked chapters land
// where their iris is open rather than where their section starts.
import { $$ } from "../core/utils.js";
import { state, motionOn } from "../core/state.js";
import { measure } from "../core/scroll-motion.js";
import { scrollToY } from "../core/smooth-scroll.js";
import { closeMenu } from "./chapter-rail.js";

const stacked = ["world", "arts", "districts", "begin"];

// A stacked chapter starts while still closed, so its link scrolls almost one screen further.
const openPoint = (id) => state.metrics[id].top + state.metrics.vh * 0.98;

function target(id) {
  if (stacked.includes(id) && state.metrics[id]?.entry && motionOn()) return openPoint(id);
  const el = document.getElementById(id) || document.getElementsByName(id)[0];
  return el ? el.getBoundingClientRect().top + scrollY : null;
}

export function initAnchors() {
  document.addEventListener("click", (event) => {
    const href = event.target.closest?.("a[href]")?.getAttribute("href");
    if (event.defaultPrevented || !href?.startsWith("#")) return;
    event.preventDefault();
    closeMenu(); // the phone sheet closes first, so the page can scroll again
    if (href === "#" || href === "#passage") return scrollToY(0);
    try {
      const id = decodeURIComponent(href.slice(1));
      const top = target(id);
      if (top === null) return;
      history.replaceState(null, "", href);
      scrollToY(top);
    } catch {
      /* ignore malformed fragments */
    }
  });

  // Arriving with #world (or another stacked chapter) in the URL lands at its open point too,
  // unless the visitor starts scrolling first.
  const initial = location.hash.slice(1);
  let pending = stacked.includes(initial);
  const cancel = () => (pending = false);
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach((type) =>
    window.addEventListener(type, cancel, { once: true, passive: true }),
  );
  window.addEventListener(
    "load",
    () => {
      Promise.all([document.fonts.ready, window.kasaneLoading.assetsReady]).then(() => {
        if (!pending || location.hash.slice(1) !== initial) return;
        pending = false;
        measure();
        if (state.metrics[initial]?.entry && motionOn()) scrollToY(openPoint(initial), { instant: true });
      });
    },
    { once: true },
  );
}

/* Weighted smooth scrolling with Lenis (1.3.27, self-hosted in js/vendor). Lenis eases the wheel, then
   scrolls the window itself, so the scroll engine still reads plain scrollY and nothing else had to
   change: the forest camera and the chapter irises simply glide. Touch keeps the phone's own scroll.
   Lenis is off with reduced motion and paused while a dialog is open. */
import { clamp } from "./utils.js";
import { state } from "./state.js";

let lenis = null;

function sync() {
  const wanted = !state.reduced && typeof window.Lenis === "function";
  if (wanted && !lenis) {
    lenis = new window.Lenis({
      lerp: 0.075, // lower is heavier: each frame moves 7.5% of the way to the target
      wheelMultiplier: 0.9,
      autoRaf: true,
      respectReducedMotion: false, // the page decides (state.reduced follows the OS and the Motion button)
    });
  } else if (!wanted && lenis) {
    lenis.destroy();
    lenis = null;
  }
}

// Every scripted scroll on the page goes through here, so Lenis always knows where the page is.
export function scrollToY(top, { instant = false } = {}) {
  if (lenis) {
    const distance = Math.abs(top - scrollY);
    lenis.scrollTo(top, { immediate: instant, force: true, duration: clamp(distance / 2600, 0.9, 2.4) });
  } else {
    window.scrollTo({ top, behavior: instant || state.reduced ? "instant" : "smooth" });
  }
}

export const pauseScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

export function initSmoothScroll() {
  sync();
  document.addEventListener("kasane:motion", sync);
}

// "Motion: full / reduced" in the colophon and the chapter sheet. It follows the OS setting until the
// visitor presses it.
import { $, $$ } from "../core/utils.js";
import { state, reducedMotionQuery } from "../core/state.js";
import { applyMotion } from "../core/scroll-motion.js";
import { scrollToY } from "../core/smooth-scroll.js";
import { toast } from "./toast.js";

const buttons = $$("[data-motion-toggle]");

function sync() {
  for (const button of buttons) {
    $("[data-motion-label]", button).textContent = "Motion: " + (state.reduced ? "reduced" : "full");
    button.setAttribute("aria-pressed", String(state.reduced));
  }
}
const announce = () => document.dispatchEvent(new CustomEvent("kasane:motion"));

export function initMotionToggle() {
  sync();
  for (const button of buttons) {
    button.addEventListener("click", () => {
      state.manualMotion = true;
      // Switching layouts changes the page height, so keep the button where it was on screen.
      const before = button.getBoundingClientRect().top;
      state.reduced = !state.reduced;
      sync();
      applyMotion();
      announce();
      scrollToY(scrollY + button.getBoundingClientRect().top - before, { instant: true });
      toast(state.reduced ? "Motion reduced. The chapters now simply follow each other." : "The full journey is back.");
    });
  }
  reducedMotionQuery.addEventListener("change", () => {
    if (!state.manualMotion) {
      state.reduced = reducedMotionQuery.matches;
      sync();
      applyMotion();
    }
    announce();
  });
}

/* 魂 The revenants. One pinned stage, three characters. The section is 3 "slots" of scroll long
   (u goes 0 → 3): inside each slot a portrait slides in from the right, its name's letters flip up,
   then it slides out left as the next one arrives. The tabs at the bottom fill up with your progress. */
import { $, $$, clamp, ease, setVar } from "../core/utils.js";
import { state, motionOn, coarsePointer } from "../core/state.js";
import { splitText } from "../core/split-text.js";
import { scrollToY } from "../core/smooth-scroll.js";

const panels = $$(".character-panel");
const tabs = $$("[data-tab]");
const nameLetters = panels.map((panel) => splitText($("h3", panel), true));
let active = -1;

export function setCharacter(i) {
  if (i === active) return;
  active = i;
  panels.forEach((panel, n) => {
    panel.classList.toggle("active", n === i);
    panel.inert = motionOn() && n !== i;
  });
  tabs.forEach((tab, n) => {
    tab.setAttribute("aria-selected", String(n === i));
    tab.tabIndex = n === i ? 0 : -1;
  });
}

export const revenantsSection = {
  update({ mobile, progress }) {
    const u = progress("revenants") * 3;
    setCharacter(Math.min(2, Math.floor(u + 0.02)));
    panels.forEach((panel, i) => {
      const first = i === 0;
      const last = i === 2;
      const enter = first ? 1 : ease(i - 0.18, i + 0.1, u);
      const leave = last ? 0 : ease(i + 0.8, i + 1.07, u);
      const drift = clamp(u - i, 0, 1);
      setVar(panel, "--portrait-alpha", (enter * (1 - leave)).toFixed(4));
      setVar(panel, "--portrait-z", i);
      setVar(panel, "--portrait-x", `${(1 - enter) * (mobile ? 90 : 200) - leave * (mobile ? 75 : 165)}px`);
      setVar(panel, "--portrait-y", `${(1 - enter) * 25 - drift * 18}px`);
      setVar(panel, "--portrait-scale", 1 + (1 - enter) * 0.14 - leave * 0.07);
      setVar(panel, "--portrait-turn", `${(1 - enter) * 5 - leave * 5}deg`);
      setVar(panel, "--info-x", `${(1 - enter) * 38 - leave * 45}px`);
      setVar(
        panel,
        "--info-alpha",
        (first ? 1 : ease(i - 0.01, i + 0.15, u)) * (last ? 1 : 1 - ease(i + 0.72, i + 0.93, u)),
      );
      setVar(
        panel,
        "--name-alpha",
        (first ? 1 : ease(i + 0.02, i + 0.18, u)) * (last ? 1 : 1 - ease(i + 0.7, i + 0.89, u)),
      );
      setVar(panel, "--number-x", `${(u - i) * -35}px`); // the giant kanji drifts the other way
      nameLetters[i].forEach((letter, j) => {
        const e = first ? 1 : ease(i + 0.02 + j * 0.015, i + 0.17 + j * 0.015, u);
        setVar(letter, "--letter-y", `${(1 - e) * 90 - leave * 40}px`);
        setVar(letter, "--letter-r", `${(1 - e) * 75}deg`);
      });
      setVar(tabs[i], "--tab-progress", clamp(u - i));
    });
  },
  reset() {
    panels.forEach((panel) => (panel.inert = false));
  },
  resume() {
    active = -1;
  },
};

// A tab scrolls to the middle of that character's slot, so scroll stays the only source of truth.
function goCharacter(i) {
  if (!motionOn()) {
    panels[i].scrollIntoView({ behavior: "auto", block: "center" });
    return;
  }
  const m = state.metrics.revenants;
  scrollToY(m.top + (m.travel * (i + 0.45)) / 3);
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => goCharacter(i));
  tab.addEventListener("keydown", (e) => {
    const keys = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    tabs[keys[e.key]].focus();
    goCharacter(keys[e.key]);
  });
});

// The portrait leans toward the mouse.
if (!coarsePointer.matches) {
  panels.forEach((panel) => {
    panel.addEventListener("pointermove", (e) => {
      if (state.reduced) return;
      const r = panel.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      setVar(panel, "--tilt-x", `${x * 14}px`);
      setVar(panel, "--tilt-r", `${x * 1.4}deg`);
    });
    panel.addEventListener("pointerleave", () => {
      setVar(panel, "--tilt-x", "0px");
      setVar(panel, "--tilt-r", "0deg");
    });
  });
}

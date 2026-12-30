/* Stacked chapters and the dawn iris. On desktop each chapter after the hero starts 200svh early
   (a negative margin), so it sits on top of the previous one and opens as a soft circle of light
   growing from its focal point: the same shape every time, so the scroll reads as one journey
   (chapters.css has the mask and each chapter's focal point). The previous chapter's text dims
   as the next one opens. */
import { $$, ease, setVar } from "./utils.js";

const el = (id) => document.getElementById(id);
const opening = ["world", "arts", "districts", "begin"];
// Each chapter's text dims while the next chapter opens over it.
const handoffs = [
  ["revenants", "arts"],
  ["arts", "districts"],
  ["districts", "begin"],
];

export const chapters = {
  update({ y, vh, metrics }) {
    // The iris must reach the farthest corner from any focal point, plus its soft edge (--iris-soft in
    // css/chapters.css: 42vmin since V3, was 140 px).
    const reach = Math.hypot(innerWidth, innerHeight) + Math.min(innerWidth, innerHeight) * 0.42;
    const opened = {};
    for (const id of opening) {
      const m = metrics[id];
      const frame = el(id).firstElementChild;
      const a = m.entry ? ease(0, vh * 0.85, y - m.top) : 1;
      setVar(frame, "--iris", `${(a * reach).toFixed(1)}px`);
      frame.classList.toggle("iris-open", a >= 1);
      opened[id] = a;
    }
    const leaving = {};
    for (const [from, to] of handoffs) {
      const next = metrics[to];
      const out = next.entry ? ease(0, vh * 0.28, y - next.top) : 0;
      setVar(el(from), "--chapter-ink", 1 - out);
      leaving[from] = out;
    }
    // A chapter's controls only take clicks once it is open and before the next one covers it.
    for (const id of ["world", "revenants", "arts", "districts", "begin"]) {
      const closed = metrics[id].entry && (opened[id] ?? 1) < 0.8;
      el(id).firstElementChild.inert = closed || (leaving[id] ?? 0) > 0.02;
    }
  },
  reset() {
    for (const section of $$("main > section")) {
      section.firstElementChild.inert = false;
      section.firstElementChild.classList.add("iris-open");
      setVar(section, "--chapter-ink", 1);
    }
  },
};

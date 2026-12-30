/* Kinetic headings. Every chapter title is split into words, then letters, and each chapter gets its
   own entrance: the same code, different numbers. The world's words swing open like doors, the roster's
   flip up from below, the arts slide in from alternating sides, the districts fill with ink from the
   bottom, the ending tips forward. The real heading text stays in the DOM for screen readers. */
import { $, clamp, ease, setVar } from "./utils.js";
import { splitText } from "./split-text.js";

// How far each word starts from its resting place (it eases to 0 as the heading arrives).
const treatments = {
  world: () => ({ lift: 102, ry: -32, scale: 0.13 }),
  revenants: () => ({ lift: 108, rx: -76 }),
  arts: (wi) => ({ lift: 40, x: wi % 2 ? -44 : 44, ry: 27 }),
  districts: () => ({ lift: 32, ry: -22 }),
  begin: (wi, small) => ({
    lift: 24,
    rx: -40,
    x: small ? (wi % 2 ? 8 : -8) : wi % 2 ? 18 : -18,
    scale: small ? -0.06 : 0.14,
  }),
};

const headings = [
  ["#world-title", "world"],
  ["#revenant-heading", "revenants"],
  ["#arts-title", "arts"],
  ["#district-heading", "districts"],
  ["#end-title", "begin"],
].map(([selector, section]) => {
  const el = $(selector);
  const words = splitText(el).map((word) => {
    const chars = [...word.textContent].map((letter, ci) => {
      const span = document.createElement("span");
      span.className = "kinetic-char";
      span.textContent = letter;
      span.style.setProperty("--glyph-order", ci);
      return span;
    });
    word.replaceChildren(...chars);
    return { word, chars };
  });
  el.classList.add("kinetic-heading");
  el.dataset.typeTreatment = section;
  return { section, words };
});

export const kineticHeadings = {
  update({ y, vh, mobile: small, metrics }) {
    for (const { section, words } of headings) {
      const m = metrics[section];
      const raw = (y - m.top) / vh;
      const phase = m.entry ? clamp((raw - 0.29) / 0.61) : clamp((raw + 0.78) / 0.66);
      words.forEach(({ word, chars }, wi) => {
        const delay = (wi / Math.max(1, words.length - 1)) * 0.23; // words arrive one after another
        const t = ease(delay, 0.76 + delay, phase);
        const from = treatments[section](wi, small);
        const off = 1 - t;
        word.style.transform =
          `translate3d(${off * (from.x || 0)}px,${off * from.lift}%,0) ` +
          `rotateX(${off * (from.rx || 0)}deg) rotateY(${off * (from.ry || 0)}deg) scale(${1 + off * (from.scale || 0)})`;
        setVar(word, "--type-fill", `${ease(0.25, 0.9, t) * 100}%`);
        chars.forEach((ch, ci) => {
          const d = delay + (ci / Math.max(1, chars.length - 1)) * 0.14;
          const shown = ease(d, 0.58 + d, phase);
          const unfold = 1 - shown;
          ch.style.transform =
            `translate3d(${unfold * (ci - (chars.length - 1) / 2) * (small ? 2 : 4)}px,` +
            `${unfold * (section === "arts" ? 24 : 52)}%,${unfold * (small ? 24 : 70)}px) ` +
            `rotateX(${unfold * (section === "begin" ? -60 : 45)}deg)`;
          ch.style.opacity = String(ease(0, 0.32, shown));
        });
      });
    }
  },
};

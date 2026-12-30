/* The chapter rail (desktop) and the chapter sheet (phone). One kanji per chapter, and the red sun
   travelling down the rail with your scroll: one progress element for the whole page. It also writes
   the current chapter to <html data-chapter>, so the chrome turns to ink on the ivory arts sheet. */
import { $, $$, clamp } from "../core/utils.js";
import { openDialog, closeDialog } from "./dialogs.js";

const rail = $(".rail");
const links = $$(".rail a, .sheet-chapters a");
const sheet = $("#chapter-sheet");
const sealButton = $(".chapter-button");
const kanji = { top: "暁", world: "街", revenants: "魂", arts: "技", districts: "境", begin: "印" };
const order = Object.keys(kanji);
let lastChapter = null;

export const chapterRail = {
  always: true, // runs with reduced motion too
  update({ y, vh, metrics }) {
    // Where each chapter starts: a stacked chapter counts once its iris is mostly open.
    const starts = order.map((id) => metrics[id].top + metrics[id].entry * vh * 0.65 - vh * 0.35);
    let index = 0;
    starts.forEach((start, i) => {
      if (y >= start) index = i;
    });
    // The sun moves continuously: the chapter you're in, plus how far you are towards the next one.
    const next = starts[index + 1] ?? metrics.max;
    const along = clamp((y - starts[index]) / Math.max(1, next - starts[index]));
    const position = Math.min(order.length - 1, index + along);
    rail.style.setProperty("--rail-y", `calc(var(--step) * ${position.toFixed(3)})`);

    const current = order[index];
    if (current === lastChapter) return;
    lastChapter = current;
    document.documentElement.dataset.chapter = current;
    $(".chapter-button-kanji").textContent = kanji[current];
    for (const a of links) {
      if (a.getAttribute("href") === "#" + current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  },
};

export function closeMenu() {
  if (sheet.open) closeDialog(sheet);
}
sealButton.addEventListener("click", () => {
  openDialog(sheet);
  sealButton.setAttribute("aria-expanded", "true");
});
sheet.addEventListener("close", () => sealButton.setAttribute("aria-expanded", "false"));

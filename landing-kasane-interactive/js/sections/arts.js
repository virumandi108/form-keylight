/* 技 Forbidden arts. An ivory sheet that opens over the dark roster through the dawn iris.
   The wielder settles into a stance as you scroll, the three arts wipe in from the left one after
   another, and opening an art brings in the revenant who wields it and fills the spirit-sync gauge
   (a small accordion, no game engine).
   So that scrolling does not skip past the last two arts, on
   desktop the scroll steps through the three arts while the sheet is pinned. Borrow a heartbeat (Aya)
   until STEPS[0] screens in, Weave the impossible (Shion) until STEPS[1], then Unmake a god (Goro)
   until the districts open over it. A click scrolls to that art's part, like the roster tabs, so the
   scroll stays the one source of truth. Phones and short windows (not pinned): a tap opens the art. */
import { $, $$, clamp, ease, mix, setVar } from "../core/utils.js";
import { state, motionOn } from "../core/state.js";
import { scrollToY } from "../core/smooth-scroll.js";

const visual = $(".combat-visual");
const abilities = $$(".ability");
const order = ["counter", "weave", "unmake"];
const STEPS = [1.65, 2.55]; // screens after the section's top where the next art opens
const MIDDLES = [1.2, 2.1, 3]; // where a click lands for each art (in screens)
let stepping = false; // whether the scroll is choosing the art right now

export const artsSection = {
  update({ y, vh, mobile, metrics, arrive }) {
    const m = metrics.arts;
    const pinned = m.travel > vh * 0.3 && !mobile;
    const screens = (y - m.top) / vh;
    const p = pinned
      ? clamp(screens / 1.45) // the stance settles over the first screen and a half, as before
      : clamp((y - metrics.combatVisual.top + vh) / (vh + metrics.combatVisual.height));
    const stance = ease(0, 0.7, p);
    stepping = pinned;
    if (pinned) openArt(order[screens < STEPS[0] ? 0 : screens < STEPS[1] ? 1 : 2]);
    setVar(visual, "--stance-x", `${(1 - stance) * (mobile ? -18 : -65)}px`);
    setVar(visual, "--stance-y", `${(1 - stance) * 18}px`);
    setVar(visual, "--stance-turn", `${(1 - stance) * -7}deg`);
    setVar(visual, "--stance-scale", mix(0.92, 1.02, stance));
    abilities.forEach((ability, i) => {
      const t = arrive("arts", [0.5 + i * 0.025, 0.9 + i * 0.025], [-0.58 + i * 0.05, -0.05 + i * 0.05]);
      setVar(ability, "--ability-x", `${(1 - t) * 40}px`);
      setVar(ability, "--ability-cut", `${(1 - t) * 100}%`);
    });
  },
  reset() {
    stepping = false;
  },
};

const forms = {
  counter: { sync: 0.84, code: "Aya · Counter" },
  weave: { sync: 0.96, code: "Shion · Weave" },
  unmake: { sync: 1, code: "Goro · Release" },
};
let current = "counter";
function openArt(key) {
  if (key === current) return;
  current = key;
  $$("[data-ability]").forEach((b) => {
    const open = b.dataset.ability === key;
    b.setAttribute("aria-expanded", String(open)); // also turns the plus icon into a minus (arts.css)
    $("#" + b.getAttribute("aria-controls")).hidden = !open;
  });
  visual.dataset.art = key; // shows that art's wielder (arts.css)
  setVar(visual, "--sync", forms[key].sync);
  $("#sync-level").textContent = `${Math.round(forms[key].sync * 100)}%`;
  $("#art-code").textContent = forms[key].code;
}
$$("[data-ability]").forEach((button) =>
  button.addEventListener("click", () => {
    const key = button.dataset.ability;
    if (stepping && motionOn()) {
      const m = state.metrics.arts;
      scrollToY(m.top + state.metrics.vh * MIDDLES[order.indexOf(key)]);
    } else openArt(key);
  }),
);

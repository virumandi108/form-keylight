/* The beat: from the drowned city to the revenants in one motion. One fixed layer, the seam
   (in index.html, styled in css/sections/beat.css), covers the hand-over between the two chapters:
     1. the world's text fades and the city sinks into a cold night. It never scrolls away: the seam
        holds a copy of the city plate that carries on the world's own drift
     2. "The gods are offline. The ghosts are not." surfaces
     3. the ghosts of Goro, Aya and Shion rise from the bottom edge, under the line
     4. Goro and Shion drift away, and Aya's ghost walks into her place, taking on colour
     5. the night lifts, and the real roster is underneath with Aya exactly where her ghost landed
   It's timed in screens from two moments, so it plays the same at any window size:
     a = 0  the world's frame lets go (its bottom reaches the bottom of the screen)
     r = 0  the roster's frame pins */
import { $, $$, clamp, ease, setVar } from "../core/utils.js";

const seam = $(".seam");
const city = $(".seam-city", seam);
const ghosts = $$(".seam-ghost", seam); // Goro, Aya, Shion, left to right
const worldText = $$(".world-copy, .world-note, .world-mark, .world-relic");
$$("img", seam).forEach((img) => img.decode().catch(() => {})); // decoded early, so their first frame doesn't hitch

// Each ghost's own way of rising (V3): when it starts and finishes (in screens of a), how far below
// it starts (share of the screen), where it rests (share of the screen, + is lower), its size against
// the others, sway (px) and how fast, a vertical float, a lean (deg), opacity, and how far it drifts
// out at the end. Goro, Aya, Shion, left to right.
const GHOSTS = [
  { from: 0.18, to: 0.82, depth: 0.62, rest: 0.035, size: 1.05, sway: 5, swayRate: 2.6, phase: 0.4, bob: 0.006, lean: -2.5, alpha: 0.3, away: 0.2, spot: 0.19, spotPhone: 0.16 },
  { from: 0.34, to: 1.0, depth: 0.5, rest: 0, size: 1, sway: 7, swayRate: 3.4, phase: 2.1, bob: 0.008, lean: 1.2, alpha: 0.34, away: 0, spot: 0.5, spotPhone: 0.5 },
  { from: 0.26, to: 0.9, depth: 0.42, rest: -0.03, size: 0.94, sway: 12, swayRate: 4.9, phase: 4.3, bob: 0.016, lean: 3, alpha: 0.38, away: 0.25, spot: 0.82, spotPhone: 0.85 },
];

// The copy of the city carries on the world plate's drift (js/sections/world.js) past its end.
const drift = (p) => `translate3d(${p * -3}%,${(p - 0.5) * 6}%,0) scale(${1.04 + p * 0.16})`;

export const beatSection = {
  update({ y, vh, mobile, metrics, progress }) {
    const vw = innerWidth;
    const world = metrics.world;
    const a = (y - (world.top + world.height - vh)) / vh;
    const r = (y - metrics.revenants.top) / vh;

    // 1. The world's text fades while its frame is still pinned...
    const text = 1 - ease(-0.45, -0.08, a);
    worldText.forEach((el) => (el.style.opacity = text));
    const on = a > -0.06 && r < 0.4;
    seam.classList.toggle("on", on);
    // V3: Aya's roster video waits on its first frame only while her ghost is in front of it, and the
    // hand-over happens right after she lands (it used to wait for this whole layer to switch off at
    // r = 0.4, so a quick scroll was already past her by the time she moved). js/ui/living.js
    seam.classList.toggle("aya-hold", on && r < 0.16); // until her ghost has fully faded over the identical paused frame
    if (!on) return;

    // ...then the copy takes over from the real plate and night falls. On phones the world isn't
    // pinned, so the copy fades in instead of replacing it exactly.
    const p = mobile ? 1 + Math.max(0, a) * 0.3 : 1 + (Math.max(0, a) * vh) / Math.max(1, world.travel);
    city.style.transform = drift(p);
    setVar(seam, "--night", 0.84 * ease(-0.05, 0.45, a));
    setVar(seam, "--back", (mobile ? ease(-0.15, 0.08, a) : 1) * (1 - ease(0, 0.12, r))); // 5. the night lifts (V3: quicker, was 0 to 0.28)

    // 2. The line surfaces out of a blur, and drifts up and away before Aya lands.
    const lineIn = ease(0.15, 0.5, a);
    const lineOut = 1 - ease(-0.38, -0.12, r);
    setVar(seam, "--line", lineIn * lineOut);
    setVar(seam, "--line-sharp", lineIn);
    setVar(seam, "--line-y", `${((1 - lineIn) * 24 - (1 - lineOut) * 0.08 * vh).toFixed(1)}px`);

    // 3. The ghosts rise from the bottom edge, each in its own way (each at its own speed and height): Goro first, slow and heavy and a little lower; Shion light, higher, with
    //    a wider float; Aya last and steady. Each has its own timing, height, size, sway and lean.
    // 4. Then Goro and Shion drift out and fade, while Aya's grows to full size, moves into her box
    //    and takes on colour (two copies of the picture, cross-faded by --solid). Aya's own numbers
    //    all end where they did, so she still lands exactly on the roster's portrait.
    const come = ease(-0.42, -0.04, r);
    const box = ghosts[1];
    const home = (box.offsetLeft + box.offsetWidth / 2) / vw; // the middle of Aya's box, as a share of the width
    const small = mobile ? 0.46 : 0.72; // on phones the portrait box is nearly the full width
    const u = clamp(progress("revenants") * 3); // the roster portrait's own drift, which Aya's ghost follows once landed
    GHOSTS.forEach((g, i) => {
      const ghost = ghosts[i];
      const aya = i === 1;
      const rise = ease(g.from, g.to, a);
      const spot = mobile ? g.spotPhone : g.spot;
      const sway = (Math.sin(a * g.swayRate + g.phase) * g.sway + Math.sin(a * g.swayRate * 2.3 + g.phase) * g.sway * 0.35) * (1 - come);
      const bob = Math.sin(a * g.swayRate * 0.7 + g.phase) * g.bob * vh * (1 - come);
      const away = aya ? 0 : (i === 0 ? -1 : 1) * come * g.away * vw;
      const x = (spot - home) * vw * (aya ? 1 - come : 1) + away + sway;
      const y = (1 - rise) * g.depth * vh + g.rest * vh * (1 - come) + bob - (aya ? u * 18 : 0);
      const s = small * g.size;
      setVar(ghost, "--ghost-x", `${x.toFixed(1)}px`);
      setVar(ghost, "--ghost-y", `${y.toFixed(1)}px`);
      setVar(ghost, "--ghost-s", (s + (aya ? come * (1 - s) : 0)).toFixed(3));
      setVar(ghost, "--ghost-r", `${(g.lean * (1 - rise * 0.6) * (1 - come) + Math.sin(a * g.swayRate + g.phase) * 0.8 * (1 - come)).toFixed(2)}deg`);
      const handed = aya ? 1 - ease(0.12, 0.16, r) : 1; // V3: once the night has lifted, her ghost gives way to the video
      setVar(ghost, "--ghost-a", ((aya ? g.alpha + come * (1 - g.alpha) : g.alpha * (1 - come)) * rise * handed).toFixed(3));
      if (aya) setVar(ghost, "--solid", come.toFixed(3));
    });
  },
  reset() {
    seam.classList.remove("on", "aya-hold");
    worldText.forEach((el) => (el.style.opacity = ""));
  },
};

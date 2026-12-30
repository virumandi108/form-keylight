/* 街 The world. Opens over the hero through the dawn iris, out of the swelling sun. The city plate
   drifts and zooms, the copy is unmasked line by line, and the jade relic turns in 3D.
   The hand-over to the revenants (the ghosts) is js/sections/beat.js. */
import { $, $$, clamp, ease, setVar } from "../core/utils.js";
import { mountRelic } from "../three/relic-stage.js";
import { state } from "../core/state.js";

const world = $(".world");
const art = $(".world-art");
const copy = $$(".world-copy > p");
const note = $(".world-note");

export const worldSection = {
  update({ progress, arrive }) {
    const p = progress("world");
    art.style.transform = `translate3d(${p * -3}%,${(p - 0.5) * 6}%,0) scale(${1.04 + p * 0.16})`;

    const entry = arrive("world", [0.42, 0.9], [-0.65, 0.08]);
    copy.forEach((line, i) => {
      const t = ease(0.18 + i * 0.12, 0.82 + i * 0.12, entry);
      setVar(line, "--copy-cut", `${(1 - t) * 100}%`);
      setVar(line, "--copy-y", `${(1 - t) * 24 - p * 10}px`);
    });
    const n = arrive("world", [0.58, 0.96], [-0.1, 0.25]);
    setVar(note, "--note-cut", `${(1 - n) * 100}%`);
    setVar(note, "--note-x", `${(1 - n) * 35}px`);
  },
  reset() {
    art.style.transform = "";
    art.style.opacity = "";
  },
};

mountRelic({
  kind: "world",
  canvas: $(".world-relic-canvas"),
  host: $(".world-relic"),
  readyClass: "ready",
  pointerArea: $(".world-frame"),
  pointerRect: () => {
    const r = world.getBoundingClientRect();
    return { left: r.left, width: r.width, top: 0, height: innerHeight };
  },
  input: () => {
    const m = state.metrics.world;
    return clamp((scrollY - m.top) / Math.max(1, m.travel));
  },
});

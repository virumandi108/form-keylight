/* 印 The end. A quiet shrine around a broken memory seal. The chapter opens through the dawn iris,
   centred on the seal, the shards fly back together as you arrive (the same --relic-break value drives
   the SVG and the 3D version), the call to action is unmasked as it rises, and a giant 重 settles behind
   everything. */
import { $, clamp, setVar } from "../core/utils.js";
import { motionOn } from "../core/state.js";
import { mountRelic } from "../three/relic-stage.js";

const ending = $(".end");
const detail = $(".end-detail");
const sealHost = $(".end-relic");

export const endSection = {
  update({ y, metrics, arrive }) {
    const m = metrics.begin;
    const copy = arrive("begin", [0.5, 0.97], [-0.72, -0.1]);
    const seal = arrive("begin", [0.15, 0.95], [-0.7, 0.35]);
    setVar(ending, "--relic-break", 1 - seal);
    setVar(ending, "--relic-assembled", seal);
    setVar(ending, "--relic-turn", `${(1 - seal) * -20 + clamp((y - m.top) / Math.max(1, m.travel)) * 8}deg`);
    setVar(ending, "--shrine-light", `${(seal - 0.5) * 8}deg`);
    setVar(detail, "--end-cut", `${(1 - copy) * 100}%`);
    setVar(detail, "--end-rise", `${(1 - copy) * 40}px`);
    setVar(ending, "--mark-y", `${copy * -60}px`);
    setVar(ending, "--mark-r", `${(1 - copy) * -8}deg`);
  },
};

// The SVG seal only "breathes" while the chapter is on screen.
new IntersectionObserver((entries) => ending.classList.toggle("shrine-awake", entries[0].isIntersecting)).observe(
  ending,
);

mountRelic({
  kind: "seal",
  canvas: $(".seal-scene-canvas"),
  host: sealHost,
  readyClass: "scene-ready",
  pointerArea: sealHost,
  pointerRect: () => sealHost.getBoundingClientRect(),
  input: () => (motionOn() ? 1 - parseFloat(ending.style.getPropertyValue("--relic-break") || 0) : 1),
});

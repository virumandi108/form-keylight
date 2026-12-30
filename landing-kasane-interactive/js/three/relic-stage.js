/* Mounts one of the two small relic scenes (the jade talisman in the world, the broken seal at the end)
   and renders it only while its canvas is on screen. Until the 3D version is ready, the SVG drawn
   underneath stays visible, so there is always something there. */
import { createRelic } from "./relic.js";
import { clamp, $$ } from "../core/utils.js";
import { motionOn, state, coarsePointer } from "../core/state.js";

export function mountRelic({ kind, canvas, host, readyClass, pointerArea, pointerRect, input }) {
  const loading = window.kasaneLoading;
  let scene = null;
  let visible = false;
  let raf = 0;
  let last = 0;
  let time = 0;
  let failed = false;

  function paint(now) {
    raf = 0;
    if (!visible || document.hidden || document.body.classList.contains("modal-open")) {
      last = 0;
      return;
    }
    if (!scene && !failed) {
      if (!loading.geometry || !loading.images.RELIC_ATLAS) {
        loading.assetsReady.then(() => {
          if (!loading.geometry) failed = true;
          wake();
        });
        return;
      }
      try {
        scene = createRelic(canvas, kind, loading);
        host.classList.add(readyClass);
      } catch (error) {
        failed = true;
        console.warn(`The ${kind} relic uses its static fallback.`, error);
      }
    }
    if (!scene) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (motionOn()) time += dt;
    scene.render(time, input(), !motionOn(), dt);
    if (motionOn()) raf = requestAnimationFrame(paint);
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(paint);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? wake() : stop();
  }).observe(host);

  // The mouse turns the relic a little. Touch screens and reduced motion skip it.
  pointerArea.addEventListener(
    "pointermove",
    (e) => {
      if (state.reduced || coarsePointer.matches || innerWidth <= 760 || e.pointerType === "touch") return;
      const r = pointerRect();
      scene?.setPointer(
        clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
        clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
      );
      wake();
    },
    { passive: true },
  );
  pointerArea.addEventListener("pointerleave", () => scene?.setPointer(0, 0));

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      scene?.resize();
      wake();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", wake);
  document.addEventListener("kasane:motion", () => requestAnimationFrame(wake));
  $$("dialog").forEach((d) => d.addEventListener("close", wake));
  loading.assetsReady.then(wake);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    failed = true;
    scene = null;
    host.classList.remove(readyClass);
  });
}

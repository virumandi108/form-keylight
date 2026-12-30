/* The living page (V3). A still the page shows becomes a short AI video loop: the characters breathe,
   the forest's mist moves. Each <video data-living> keeps the still as its poster and names two files,
   WebM with alpha for Chrome and Firefox (data-webm) and HEVC with alpha for Safari (data-hevc), since
   the characters play with no background. A video plays only while it's on screen, never with reduced
   motion, and ?still keeps every still (for before and after).
   - Copies of the same clip stay in step: one that starts takes the time of a copy already playing,
     so the walk's copy of the hero hands over to the real hero without a jump.
   - data-living-hold names something that covers the video: while it's there, the video waits on its
     first frame. data-living-when names something the video plays only while it's there (Aya's ghost
     plays only while the ghosts' layer is on; the layer is hidden, not removed, so it's always "on
     screen").
   - A video that starts on its own eases in: its speed ramps up over a second instead of snapping from
     still to full motion. A copy that joins one already playing takes its time and speed instead.
   - A video inside a .living-frame can be larger than the picture it replaces (data-video-size, with the
     picture's place in it as data-still-box and its own size as data-still-size). The frame keeps the
     picture's class, box, object-fit and object-position; fit() draws the picture there the way the
     browser would have, then places the video so that part of it lands on exactly that spot. */
import { state } from "../core/state.js";

const params = new URLSearchParams(location.search);
const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

// Whether the page plays its living videos at all (js/three/forest.js asks too).
export const livingOn = () => !params.has("still") && !state.reduced;

let videos = [];
const onScreen = new Set();

const held = (video) => Boolean(video.dataset.livingHold && document.querySelector(video.dataset.livingHold));
const allowed = (video) => !video.dataset.livingWhen || Boolean(document.querySelector(video.dataset.livingWhen));

// The ease-in: the speed goes from slow to normal over 0.7 s (eased).
function easeIn(video) {
  const start = performance.now();
  const step = (now) => {
    if (video.paused) return;
    const k = Math.min(1, (now - start) / 700);
    video.playbackRate = 0.15 + 0.85 * (1 - (1 - k) ** 3);
    if (k < 1) requestAnimationFrame(step);
  };
  video.playbackRate = 0.15;
  requestAnimationFrame(step);
}

function sync(video) {
  if (held(video)) {
    if (!video.paused) video.pause();
    if (video.currentTime > 0) video.currentTime = 0;
    return;
  }
  const run = onScreen.has(video) && allowed(video) && livingOn();
  if (run && video.paused) {
    const twin = videos.find(
      (v) => v !== video && !v.paused && !v.dataset.livingHold && v.dataset.webm === video.dataset.webm,
    );
    if (twin && !video.dataset.livingHold) {
      video.currentTime = twin.currentTime;
      video.playbackRate = twin.playbackRate;
      video.play().catch(() => {});
    } else video.play().then(() => easeIn(video), () => {});
  } else if (!run && !video.paused) video.pause();
}

// Where the picture would have been drawn in the frame (object-fit: contain, the frame's object-position),
// and the video placed so its picture part covers exactly that.
function fit(video) {
  const frame = video.parentElement;
  const [vw, vh] = video.dataset.videoSize.split(" ").map(Number);
  const [sx, sy, sw] = video.dataset.stillBox.split(" ").map(Number);
  const [nw, nh] = video.dataset.stillSize.split(" ").map(Number);
  const W = frame.clientWidth,
    H = frame.clientHeight;
  if (!W || !H) return;
  const k0 = Math.min(W / nw, H / nh);
  const dw = nw * k0,
    dh = nh * k0;
  const words = { left: "0%", top: "0%", center: "50%", right: "100%", bottom: "100%" };
  const [ox, oy] = (getComputedStyle(frame).objectPosition || "50% 50%")
    .split(" ")
    .map((v, i, all) => (all.length === 1 && i === 1 ? "50%" : words[v] || v))
    .map((v, i) => (v.endsWith("%") ? (parseFloat(v) / 100) * (i ? H - dh : W - dw) : parseFloat(v)));
  const k = dw / sw;
  Object.assign(video.style, {
    left: `${(ox - sx * k).toFixed(2)}px`,
    top: `${(oy - sy * k).toFixed(2)}px`,
    width: `${(vw * k).toFixed(2)}px`,
    height: `${(vh * k).toFixed(2)}px`,
  });
}

// Called once the page is built (after the walk has cloned the hero), from js/main.js.
export function initLiving() {
  videos = [...document.querySelectorAll("video[data-living]")];
  // every framed element: the videos, and pictures placed the same way (Aya's ghost is her video's first frame)
  const framed = [...document.querySelectorAll(".living-frame > [data-still-box]")];
  const refit = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target.querySelector(".living-video"))));
  framed.forEach((video) => {
    fit(video);
    refit.observe(video.parentElement);
  });
  if (params.has("still")) {
    videos.forEach((v) => v.dataset.stillPoster && (v.poster = v.dataset.stillPoster)); // the old picture
    return;
  }
  const watch = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        isIntersecting ? onScreen.add(target) : onScreen.delete(target);
        sync(target);
      }),
    { rootMargin: "10% 0px" },
  );
  videos.forEach((video) => {
    video.muted = true;
    video.src = safari ? video.dataset.hevc : video.dataset.webm;
    watch.observe(video);
  });
  // Check again when a cover comes or goes, or when motion is switched (both are class changes).
  const resync = () => videos.forEach(sync);
  new Set(videos.flatMap((v) => [v.dataset.livingHold, v.dataset.livingWhen]).filter(Boolean)).forEach((cover) => {
    const el = document.querySelector(cover.replace(/\.[\w-]+$/, "")); // the element whose class decides
    if (el) new MutationObserver(resync).observe(el, { attributes: true, attributeFilter: ["class"] });
  });
  new MutationObserver(resync).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  // Copies of one clip that play at once (Aya's ghost over her roster portrait, the walk's copy of the
  // hero) are decoded separately and can drift apart. Twice a second, any copy more than a frame
  // away from the first one playing is put back on its frame, so the layers never show a double edge.
  window.kasaneLivingDrift = setInterval(() => {
    const leaders = new Map();
    videos.forEach((v) => {
      if (v.paused || v.dataset.livingHold || !v.duration) return;
      const lead = leaders.get(v.dataset.webm);
      if (!lead) return leaders.set(v.dataset.webm, v);
      const gap = Math.abs(v.currentTime - lead.currentTime);
      if (Math.min(gap, v.duration - gap) > 1 / 30) {
        v.currentTime = lead.currentTime;
        v.playbackRate = lead.playbackRate;
      }
    });
  }, 500);
}

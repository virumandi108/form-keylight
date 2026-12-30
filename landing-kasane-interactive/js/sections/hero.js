/* 暁 Hero. Kasane means "layering", and the hero is built in layers: the city, a grid, the red sun,
   the giant KASANE word, then Aya in front of the word. As you scroll, the layers part at different
   speeds: the word blows away as petals (js/three/page-petals.js), Aya steps out to the right, the sun
   swells until the next chapter opens out of it, and "Welcome to the afterlight" rises into the gap.
   The entrance (the word inking in, Aya sliding in) is CSS, started by js/sections/passage.js. */
import { $, ease, mix, setVar } from "../core/utils.js";
import { state } from "../core/state.js";
import { splitText } from "../core/split-text.js";

const hero = $(".hero");
const title = $(".hero-title");
const art = $(".hero-art");
const story = $(".hero-story");
const sun = $(".sun");
const incoming = $(".chapter-incoming");

const letters = splitText($(".title-ink"), true);
$(".hero-title h1").setAttribute("aria-label", "KASANE");
$(".title-ink").setAttribute("aria-hidden", "true");

export const heroSection = {
  update({ y, vh, velocity, mobile, metrics, progress }) {
    const p = progress("top");
    const depart = ease(0.32, 0.9, p); // everything leaves the frame

    // Once the 3D petals are ready the word blows away as petals. Without WebGL it fades out
    // while each letter rises a little more than the one before it.
    setVar(title, "--ink-opacity", 1 - (state.titlePetals ? ease(0.1, 0.27, p) : ease(0.08, 0.5, p)));
    title.style.transform = `translate3d(${-p * 35}px,${-p * 95}px,0) scale(${1 + depart * 0.14}) skewY(${velocity * -0.22}deg)`;
    title.style.opacity = 1 - ease(0.53, 0.88, p);
    letters.forEach((letter, i) => {
      setVar(letter, "--letter-y", state.titlePetals ? "0px" : `${-ease(i * 0.02, 0.7 + i * 0.02, p) * i * 8}px`);
      setVar(letter, "--letter-r", state.titlePetals ? "0deg" : `${-depart * 12}deg`);
    });

    art.style.transform = `translate3d(${depart * (mobile ? 115 : 230)}px,${depart * 55}px,0) scale(${1 + depart * 0.22})`;
    art.style.opacity = 1 - depart;
    sun.style.transform = `translate3d(${-p * 15}px,${p * 60}px,0) scale(${1 + depart * 2.3})`;
    sun.style.opacity = 1 - ease(0.4, 0.94, p);
    story.style.opacity = 1 - ease(0.04, 0.4, p);
    story.style.transform = `translateY(${-ease(0.04, 0.4, p) * 45}px)`;
    story.inert = p > 0.4;

    setVar(hero, "--city-light", mix(0.26, 0.82, depart));
    setVar(hero, "--city-scale", 1 + depart * 0.08);
    setVar(hero, "--hero-shade", 1 - depart * 0.22);
    setVar(hero, "--grid-light", 0.11 * (1 - depart));
    setVar(hero, "--hero-meta", 1 - ease(0.3, 0.7, p));

    // "Welcome to the afterlight" rises in, then swings toward you as the world's iris opens.
    const welcome = ease(0.4, 0.65, p);
    const world = metrics.world;
    const handoff = world.entry ? ease(0, vh * 0.35, y - world.top) : 0;
    const portal = world.entry ? ease(0, vh * 0.44, y - world.top) : 0;
    incoming.style.opacity = welcome * (1 - handoff);
    incoming.style.transform =
      `translate3d(0,${(1 - welcome) * 60 - p * 12}px,0)` +
      ` perspective(900px) rotateY(${-portal * 12}deg) scale(${1 + portal * 0.55})`;
    incoming.style.clipPath = `inset(0 0 ${(1 - welcome) * 100}% 0)`;
  },
  reset() {
    for (const el of [title, art, story, sun]) {
      el.style.transform = "";
      el.style.opacity = "";
    }
    story.inert = false;
  },
};

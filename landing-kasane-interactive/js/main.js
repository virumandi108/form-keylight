/* KASANE · The Last Dawn. Entry point: it wires the sections to the scroll engine, in page order.
   Read the sections in this order to follow the page: passage → hero → world → beat → revenants →
   arts → districts → end. Each one exports an update() that turns scroll progress into CSS variables. */
import { $$ } from "./core/utils.js";
import { initScrollMotion, register, onMeasure, applyMotion, measure } from "./core/scroll-motion.js";
import { initSmoothScroll } from "./core/smooth-scroll.js";
import { chapters } from "./core/chapters.js";
import { heroSection } from "./sections/hero.js";
import { worldSection } from "./sections/world.js";
import { beatSection } from "./sections/beat.js";
import { revenantsSection, setCharacter } from "./sections/revenants.js";
import { artsSection } from "./sections/arts.js";
import { districtsSection } from "./sections/districts.js";
import { endSection } from "./sections/end.js";
import { kineticHeadings } from "./core/kinetic-headings.js";
import { initPassage } from "./sections/passage.js";
import { chapterRail } from "./ui/chapter-rail.js";
import { initAnchors } from "./ui/anchors.js";
import { initMotionToggle } from "./ui/motion-toggle.js";
import { initSound } from "./ui/sound.js";
import { initPagePetals } from "./three/page-petals.js";
import "./ui/sigil.js";
import "./ui/film.js";
import { initLiving } from "./ui/living.js";

document.documentElement.classList.add("js");
initScrollMotion();

// The order sections update in on every scroll frame.
register(chapters);
register(heroSection);
register(worldSection);
register(beatSection);
register(revenantsSection);
register(artsSection);
register(districtsSection);
register(kineticHeadings);
register(endSection);
register(chapterRail);

initAnchors();
initPagePetals(onMeasure);
initMotionToggle();
initSound();

applyMotion();
initSmoothScroll(); // after applyMotion, so it knows whether motion is reduced
document.fonts.ready.then(measure);
window.addEventListener("load", measure);
$$("img").forEach((img) => img.addEventListener("error", () => console.error("Image failed to load:", img.alt)));
setCharacter(0);

initPassage();
initLiving(); // after the walk has cloned the hero, so its copy comes alive too

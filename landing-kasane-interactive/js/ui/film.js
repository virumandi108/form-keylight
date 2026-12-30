/* The portal. Each Choose button opens its revenant's film full screen, with sound, through the same
   dawn iris that opens every chapter, growing from the button you pressed. The button carries
   everything the player shows: the clip (data-film), the chapter mark's title and kanji
   (data-film-title, data-film-kanji) and the end card's line (data-film-line, "/" breaks it). The
   three films were made in Higgsfield (Seedance 2.5). When one ends, it offers to forge that
   revenant's sigil. */
import { $ } from "../core/utils.js";
import { state } from "../core/state.js";
import { openDialog, closeDialog } from "./dialogs.js";
import { duckSound } from "./sound.js";
import { openForge } from "./sigil.js";

const film = $("#film-dialog");
const video = $(".film-video", film);
const end = $(".film-end", film);
const soundButton = $(".film-sound", film);
const mark = $(".chapter-mark", film);
const endLine = $(".story", end);
const forgeLabel = $(".film-forge-label", film);
let revenant = "aya";

// Fill the player with the pressed button's film: its chapter mark, its end line, its sigil.
function label(button) {
  const { filmTitle: title, filmKanji: kanji, filmLine: line, select } = button.dataset;
  const name = select[0].toUpperCase() + select.slice(1);
  if (title) {
    const glyph = Object.assign(document.createElement("span"), { className: "chapter-kanji", textContent: kanji });
    glyph.setAttribute("aria-hidden", "true");
    mark.replaceChildren(glyph, title);
    film.setAttribute("aria-label", `${title}, a short film`);
  }
  if (line) {
    const parts = line.split(" / ");
    endLine.replaceChildren(...parts.flatMap((part, i) => (i ? [document.createElement("br"), part] : [part])));
  }
  forgeLabel.textContent = `Forge ${name}'s sigil`;
}

function syncSound() {
  soundButton.setAttribute("aria-pressed", String(!video.muted));
  soundButton.setAttribute("aria-label", video.muted ? "Turn the film's sound on" : "Mute the film");
}

function start() {
  film.classList.remove("ended");
  end.inert = true;
  video.currentTime = 0;
  // play() runs inside the click, so the browser allows sound. If it still refuses, play muted.
  video.play().catch(() => {
    video.muted = true;
    syncSound();
    video.play().catch(() => {});
  });
}

function open(button) {
  revenant = button.dataset.select;
  if (video.getAttribute("src") !== button.dataset.film) video.src = button.dataset.film;
  label(button);
  video.muted = false;
  syncSound();
  openDialog(film);
  duckSound(true);
  start();
  if (state.reduced) return;
  // The iris: --film-iris is a registered property (dialogs.css), so the browser can animate it.
  const r = button.getBoundingClientRect();
  film.style.setProperty("--film-x", `${r.left + r.width / 2}px`);
  film.style.setProperty("--film-y", `${r.top + r.height / 2}px`);
  film.classList.add("opening");
  const reach = Math.hypot(innerWidth, innerHeight) + 160;
  film
    .animate({ "--film-iris": ["0px", `${reach}px`] }, { duration: 1300, easing: "cubic-bezier(.55,0,.15,1)" })
    .finished.then(() => film.classList.remove("opening"));
}

document.querySelectorAll("[data-film]").forEach((button) => button.addEventListener("click", () => open(button)));

video.addEventListener("timeupdate", () => {
  film.style.setProperty("--film-progress", video.duration ? video.currentTime / video.duration : 0);
});
video.addEventListener("play", () => film.classList.add("playing"));
video.addEventListener("pause", () => film.classList.remove("playing"));
video.addEventListener("ended", () => {
  film.classList.add("ended");
  end.inert = false;
  $("[data-film-forge]", film).focus();
});
video.addEventListener("click", () => (video.paused ? video.play() : video.pause()));
soundButton.addEventListener("click", () => {
  video.muted = !video.muted;
  syncSound();
});
$("[data-film-replay]", film).addEventListener("click", start);
$("[data-film-forge]", film).addEventListener("click", () => {
  closeDialog(film);
  openForge(revenant);
});
film.addEventListener("close", () => {
  video.pause();
  duckSound(false);
  // Clear the end card while the player is hidden, so the next film doesn't open with the last one's
  // end card still fading out over it (its 0.8 s fade only runs while the player is on screen).
  film.classList.remove("playing", "opening", "ended");
  end.inert = true;
});

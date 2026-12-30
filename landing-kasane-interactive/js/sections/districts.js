/* 境 Districts. Three cards swing in from the left and are uncovered from the top, each a beat after
   the one before, while the photo inside pans with the scroll and the copy settles. Clicking a card
   opens its story in a dialog. (The swing is the original's: v1 lost it to a .reveal rule.) */
import { $, $$, clamp, ease, setVar } from "../core/utils.js";
import { openDialog } from "../ui/dialogs.js";

const cards = $$(".district-card");

export const districtsSection = {
  update({ y, vh, mobile, metrics }) {
    const m = metrics.districts;
    const p = clamp((y - m.top) / Math.max(1, m.travel));
    cards.forEach((card, i) => {
      const c = metrics.cards[i];
      const t = mobile
        ? ease(-vh * 0.9, -vh * 0.28, y - c.top)
        : ease(-vh * 0.5 + i * vh * 0.07, vh * 0.03 + i * vh * 0.07, y - m.top);
      setVar(card, "--district-y", `${(1 - t) * (50 + i * 24) + (mobile ? 0 : p * (i - 1) * 18)}px`);
      setVar(card, "--district-z", `${(1 - t) * -120}px`);
      setVar(card, "--district-turn", `${(1 - t) * (mobile ? -6 : -13)}deg`);
      setVar(card, "--district-cut", `${(1 - t) * 100}%`);
      setVar(card, "--district-pan", `${(mobile ? clamp((y - c.top + vh) / (vh + c.height)) : p) * -6}%`);
      setVar(card, "--district-copy-y", `${(1 - t) * 30}px`);
    });
  },
};

const image = (i) => $(`.district-card[data-district="${i}"] img`).src;
const districts = [
  {
    name: "The Drowned Ward",
    label: "Lower Kasane",
    image: image(0),
    alt: "A ferryman poling through a flooded canal of sunken houses, paper boats glowing on the black water",
    story:
      "The water rises by one stair every year. Families live on rooftops, ferrymen trade in borrowed memories, and drowned doorways glow when their former owners return. Follow the paper boats. Someone is still sending letters to the living.",
    spirit: "Lantern-keepers & paper koi",
    discovery: "A letter dated tomorrow",
  },
  {
    name: "The Hollow Shrine",
    label: "The old heights",
    image: image(1),
    alt: "A stairway of torii gates and kneeling bronze pilgrims climbing to the broken halo of a machine-god",
    story:
      "For centuries, pilgrims climbed these steps to speak to the machine-god. The prayers still arrive. No one answers. Deep beneath its lacquered beams, an abandoned choir of bronze bodies rehearses a song that can restart the dawn, or erase every memory of it.",
    spirit: "Bell mourners & shrine echoes",
    discovery: "The machine-god’s true name",
  },
  {
    name: "The Red Meridian",
    label: "Forbidden zone",
    image: image(2),
    alt: "A broken bridge whose stones drift up toward a red rift under an eclipsed sun",
    story:
      "At the edge of the city, the horizon has split open. Gravity folds inward. Streets repeat. Your reflection walks a second ahead of you. The last transmission came from here, and it is still repeating a name. Yours.",
    spirit: "Unwritten gods & future selves",
    discovery: "The final dawn protocol",
  },
];

let current = 0;
function showDistrict(i) {
  current = i;
  const d = districts[i];
  $("#district-dialog-title").textContent = d.name;
  $("#district-dialog-label").textContent = d.label;
  $("#district-dialog-story").textContent = d.story;
  $("#district-dialog-spirit").textContent = d.spirit;
  $("#district-dialog-discovery").textContent = d.discovery;
  $("#district-dialog-image").src = d.image;
  $("#district-dialog-image").alt = d.alt;
  $("#next-district-label").textContent = `Next: ${districts[(i + 1) % 3].name}`;
  $("#district-dialog").scrollTop = 0;
}
$$("[data-district]").forEach((card) =>
  card.addEventListener("click", () => {
    showDistrict(Number(card.dataset.district));
    openDialog($("#district-dialog"));
  }),
);
$("#next-district").addEventListener("click", () => showDistrict((current + 1) % 3));

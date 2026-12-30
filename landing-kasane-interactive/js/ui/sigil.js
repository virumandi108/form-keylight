/* "Claim your sigil": pick a revenant, type a name, and the page draws a 1200 × 1600 card on a canvas
   and offers it as a PNG download. Everything happens in the browser, nothing is sent anywhere.
   The card uses the page's two typefaces, so it waits for document.fonts before drawing. */
import { $, $$ } from "../core/utils.js";
import { openDialog } from "./dialogs.js";
import { toast } from "./toast.js";

const roles = { aya: "THE MEMORY THIEF", goro: "THE BELL WARDEN", shion: "THE THREAD ORACLE" };
let selected = "aya";
let downloadURL = null;

function chooseSigil(id) {
  selected = id;
  $$("[data-sigil]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sigil === id)));
  $(".sigil-result").classList.remove("show");
}

export function openForge(id = selected) {
  chooseSigil(id);
  openDialog($("#sigil-dialog"));
}

$$("[data-open-sigil]").forEach((b) => b.addEventListener("click", () => openForge()));
// "Choose Goro" on a roster card opens the forge with that character already picked.
// Aya's button plays her film first (js/ui/film.js), and the film's last screen opens the forge.
$$("[data-select]:not([data-film])").forEach((b) => b.addEventListener("click", () => openForge(b.dataset.select)));
$$("[data-sigil]").forEach((b) => b.addEventListener("click", () => chooseSigil(b.dataset.sigil)));
$("#pilgrim-name").addEventListener("input", () => $(".sigil-result").classList.remove("show"));

const DISPLAY = '"Shippori Mincho B1"';
const UI = '"Zen Kaku Gothic New"';

function drawCard(ctx, portrait, name) {
  ctx.fillStyle = "#0f130e";
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.strokeStyle = "#d9be8666";
  ctx.lineWidth = 1;
  ctx.strokeRect(45, 45, 1110, 1510);
  ctx.fillStyle = "#d9442f"; // the red sun from the hero
  ctx.beginPath();
  ctx.arc(660, 665, 410, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d9442f66";
  ctx.beginPath();
  ctx.arc(660, 665, 440, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ebe5d3";
  ctx.font = `800 196px ${DISPLAY}`;
  ctx.fillText("KASANE", 72, 290);
  ctx.font = `500 18px ${UI}`;
  ctx.fillText("THE LAST DAWN  ·  REVENANT ARCHIVE", 80, 104);
  const scale = Math.min(1100 / portrait.naturalWidth, 1110 / portrait.naturalHeight);
  const w = portrait.naturalWidth * scale;
  const h = portrait.naturalHeight * scale;
  ctx.drawImage(portrait, (1200 - w) / 2, 290, w, h); // the character in front of the word, like the hero
  const fade = ctx.createLinearGradient(0, 1110, 0, 1480);
  fade.addColorStop(0, "#0f130e00");
  fade.addColorStop(0.7, "#0f130e");
  ctx.fillStyle = fade;
  ctx.fillRect(46, 1000, 1108, 554);
  ctx.fillStyle = "#ec6b52";
  ctx.font = `500 18px ${UI}`;
  ctx.fillText(roles[selected], 80, 1310);
  ctx.fillStyle = "#ebe5d3";
  ctx.font = `800 100px ${DISPLAY}`;
  ctx.fillText(selected.toUpperCase(), 76, 1410);
  ctx.font = `500 22px ${UI}`;
  ctx.fillText(name, 80, 1490, 760);
  // the vermilion seal in the corner, stamped with 重ね
  ctx.fillStyle = "#d9442f";
  ctx.beginPath();
  ctx.roundRect(1022, 1316, 86, 196, 8);
  ctx.fill();
  ctx.fillStyle = "#fff1e4";
  ctx.font = `800 54px ${DISPLAY}`;
  ctx.textAlign = "center";
  ctx.fillText("重", 1065, 1394);
  ctx.fillText("ね", 1065, 1474);
  ctx.textAlign = "left";
}

$("#sigil-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("#forge-button");
  button.disabled = true;
  try {
    await document.fonts.ready;
    const portrait = $(`[data-sigil="${selected}"] img`);
    await portrait.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1600;
    drawCard(
      canvas.getContext("2d"),
      portrait,
      ($("#pilgrim-name").value.trim() || "THE NAMELESS PILGRIM").toUpperCase(),
    );
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("No image produced");
    if (downloadURL) URL.revokeObjectURL(downloadURL);
    downloadURL = URL.createObjectURL(blob);
    const link = $("#sigil-download");
    link.href = downloadURL;
    link.download = `kasane-${selected}-sigil.png`;
    $(".sigil-result").classList.add("show");
    link.focus();
  } catch (err) {
    toast("Your sigil could not be forged. Please try again.");
    console.error(err);
  } finally {
    button.disabled = false;
  }
});

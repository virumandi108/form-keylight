// Native <dialog> elements: focus moves in on open and back on close, a click outside closes them.
// While one is open the page behind stops scrolling (body.modal-open, and Lenis pauses).
import { $, $$ } from "../core/utils.js";
import { pauseScroll, resumeScroll } from "../core/smooth-scroll.js";

let previousFocus = null;

export function openDialog(dialog) {
  // Only one at a time: "Claim your sigil" in the chapter sheet swaps the sheet for the forge.
  const others = $$("dialog[open]").filter((d) => d !== dialog);
  if (!others.length && !dialog.open) previousFocus = document.activeElement;
  others.forEach((d) => d.close());
  if (!dialog.open) dialog.showModal();
  document.body.classList.add("modal-open");
  pauseScroll();
  ($(".dialog-close", dialog) || $("[data-close]", dialog))?.focus();
}

// Called on every close (button, Escape, click outside): once no dialog is left, the page wakes up.
function settle() {
  if ($("dialog[open]")) return;
  document.body.classList.remove("modal-open");
  resumeScroll();
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  previousFocus = null;
}

export function closeDialog(dialog) {
  if (dialog.open) dialog.close();
  settle();
}

for (const dialog of $$("dialog")) {
  dialog.addEventListener("close", settle);
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog || dialog.classList.contains("film")) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  $$("[data-close]", dialog).forEach((button) => button.addEventListener("click", () => closeDialog(dialog)));
}

$$("[data-open-credits]").forEach((b) => b.addEventListener("click", () => openDialog($("#credits-dialog"))));

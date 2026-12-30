// A small status line at the bottom of the screen.
import { $ } from "../core/utils.js";

const el = $(".toast");
let timer;

export function toast(message) {
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove("show"), 3800);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const setVar = (el, name, value) => el.style.setProperty(name, value);

// The one easing behind every scroll move on the page: 0 before `a`, 1 after `b`,
// and a smoothstep curve in between. "Animate X while scroll goes from a to b."
export function ease(a, b, v) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

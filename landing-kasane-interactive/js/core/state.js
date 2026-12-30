// Shared page state. Every section reads it, only scroll-motion.js and the motion toggle write it.
export const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
export const coarsePointer = matchMedia("(pointer: coarse)");

export const state = {
  reduced: reducedMotionQuery.matches, // OS setting, or the "Motion: reduced" button in the colophon
  manualMotion: false, // true once the visitor used that button, so the OS setting stops overriding it
  compact: innerHeight < 620, // very short windows get the plain, stacked layout
  metrics: {}, // section positions in px, measured by scroll-motion.js
};

// Scroll choreography runs only when motion is allowed and the window is tall enough.
export const motionOn = () => !(state.reduced || state.compact);

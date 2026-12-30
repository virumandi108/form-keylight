/* Ambient sound. No audio file: four quiet sine tones (an A-minor drone) made with the Web Audio API.
   Browsers only allow sound after a click, so nothing is created until the visitor presses a bell.
   The passage drives it: the drone is full in the forest and fades to a quiet bed as you reach the
   city, and a low sting sounds as you pass under the torii. The film silences it while it plays. */
import { $$ } from "../core/utils.js";
import { toast } from "./toast.js";

const VOLUME = 0.23;
let context = null;
let gain = null;
let enabled = false;
let busy = false;
let droneLevel = 1; // set by the passage, 1 in the forest
let ducked = false; // true while the film plays

function applyLevel(smoothing = 0.35) {
  if (!gain) return;
  const level = enabled && !ducked ? VOLUME * droneLevel : 0;
  gain.gain.setTargetAtTime(level, context.currentTime, smoothing); // a soft fade, never a click
}

function sync(message) {
  for (const button of $$("[data-audio]")) {
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
  }
  if (message) toast(message);
}

async function toggle() {
  if (busy) return;
  busy = true;
  try {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      [55, 82.41, 110, 164.81].forEach((frequency, i) => {
        const oscillator = context.createOscillator();
        const voice = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        voice.gain.value = [0.18, 0.07, 0.045, 0.025][i];
        oscillator.connect(voice);
        voice.connect(gain);
        oscillator.start();
      });
    }
    await context.resume();
    enabled = !enabled;
    applyLevel();
    sync(enabled ? "Sound on. The forest is breathing." : "Sound off.");
  } catch {
    enabled = false;
    sync("Sound is unavailable in this browser.");
  } finally {
    busy = false;
  }
}

export function setDroneLevel(level) {
  if (Math.abs(level - droneLevel) < 0.005) return;
  droneLevel = level;
  applyLevel(0.2);
}

export function duckSound(on) {
  ducked = on;
  applyLevel(0.3);
}

// V3: the audio context when sound is on and playing, for the storm's wind and thunder (js/three/walk-presence.js).
export const liveAudio = () => (enabled && !ducked && context?.state === "running" ? context : null);

// The gate sting: one tone falling from 110 Hz to 42 Hz over two seconds. The original wrote it
// (as awaken()) but never called it.
export function gateSting() {
  if (!enabled || ducked || context?.state !== "running") return;
  const now = context.currentTime;
  const voice = context.createGain();
  const tone = context.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(110, now);
  tone.frequency.exponentialRampToValueAtTime(42, now + 1.7);
  voice.gain.setValueAtTime(0, now);
  voice.gain.linearRampToValueAtTime(0.14, now + 0.35);
  voice.gain.exponentialRampToValueAtTime(0.0001, now + 2);
  tone.connect(voice);
  voice.connect(context.destination);
  tone.start(now);
  tone.stop(now + 2.05);
  tone.onended = () => {
    tone.disconnect();
    voice.disconnect();
  };
}

export function initSound() {
  sync();
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-audio]")) toggle();
  });
  document.addEventListener("visibilitychange", () => {
    if (!context) return;
    if (document.hidden) context.suspend();
    else if (enabled) context.resume().catch(() => {});
  });
}

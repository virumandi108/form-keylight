"use strict";

const battleSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const setting = "brasswater.audio.muted";
  let muted = false;
  try {
    muted = localStorage.getItem(setting) === "true";
  } catch {}

  let context, master, noiseBuffer, suspendTimer;
  let pendingCue = null;
  let pageAway = false;
  const voices = new Set();

  function createEngine() {
    context = new Audio();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    // Two quiet, slightly beating partials give the furnace a continuous idle.
    for (const [wave, hz, level] of [
      ["triangle", 54, 0.025],
      ["sine", 108.65, 0.013],
    ]) {
      const hum = context.createOscillator();
      const gain = context.createGain();
      hum.type = wave;
      hum.frequency.value = hz;
      gain.gain.value = level;
      hum.connect(gain).connect(master);
      hum.start();
    }

    noiseBuffer = context.createBuffer(
      1,
      context.sampleRate,
      context.sampleRate,
    );
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  function clearEffects() {
    pendingCue = null;
    if (!context) return;
    const now = context.currentTime;
    for (const { source, level } of voices) {
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0, now, 0.003);
      source.stop(now + 0.015);
    }
  }

  function syncOutput() {
    if (!context) return;
    clearTimeout(suspendTimer);
    const silent = muted || document.hidden || pageAway;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(silent ? 0 : 0.8, now, 0.009);
    if (silent) {
      clearEffects();
      suspendTimer = setTimeout(() => context.suspend().catch(() => {}), 55);
    } else if (context.state !== "running") {
      // A browser can require a fresh gesture after a device interruption.
      context
        .resume()
        .then(() => {
          const pending = pendingCue;
          pendingCue = null;
          if (pending && performance.now() - pending.time < 180)
            play(pending.cue);
        })
        .catch(() => {
          pendingCue = null;
        });
    }
  }

  function unlock() {
    if (!Audio || muted || document.hidden || pageAway) return;
    try {
      if (!context) createEngine();
      syncOutput();
    } catch {
      // An unavailable audio device must not interrupt a combat action.
    }
  }

  function play(cue) {
    if (
      !context ||
      !master ||
      !noiseBuffer ||
      muted ||
      document.hidden ||
      pageAway
    )
      return;
    if (context.state !== "running") {
      // Preserve the first gesture's hit without stockpiling sounds while suspended.
      pendingCue = { cue, time: performance.now() };
      return;
    }
    const now = context.currentTime;
    // Every transient has a short attack and release, including the metal clicks.
    function envelope(
      source,
      filter,
      offset,
      duration,
      volume,
      rise,
      sampleOffset = 0,
    ) {
      const level = context.createGain();
      const start = now + offset,
        end = start + duration;
      level.gain.value = 0;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(volume, start + rise);
      level.gain.exponentialRampToValueAtTime(0.0001, end - 0.003);
      level.gain.linearRampToValueAtTime(0, end);
      if (filter) source.connect(filter);
      (filter || source).connect(level).connect(master);
      const voice = { source, level };
      voices.add(voice);
      source.onended = () => {
        source.disconnect();
        if (filter) filter.disconnect();
        level.disconnect();
        voices.delete(voice);
      };
      if (filter) source.start(start, sampleOffset);
      else source.start(start);
      source.stop(end);
    }
    function tone(wave, from, to, offset, duration, volume, rise = 0.005) {
      const source = context.createOscillator();
      source.type = wave;
      source.frequency.setValueAtTime(from, now + offset);
      source.frequency.exponentialRampToValueAtTime(
        to,
        now + offset + duration,
      );
      envelope(source, null, offset, duration, volume, rise);
    }
    function noise(from, to, offset, duration, volume, rise = 0.004) {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 0.8;
      filter.frequency.setValueAtTime(from, now + offset);
      filter.frequency.exponentialRampToValueAtTime(
        to,
        now + offset + duration,
      );
      envelope(
        source,
        filter,
        offset,
        duration,
        volume,
        rise,
        Math.random() * 0.18,
      );
    }

    switch (cue) {
      case "attack":
        noise(3200, 1050, 0, 0.085, 0.48);
        tone("triangle", 240, 78, 0, 0.15, 0.29);
        tone("sine", 1260, 1110, 0.008, 0.13, 0.1);
        break;
      case "wren":
        noise(4100, 990, 0, 0.13, 0.3);
        tone("triangle", 1640, 685, 0.018, 0.17, 0.17);
        tone("sine", 113, 58, 0.027, 0.23, 0.28);
        break;
      case "tamsin":
        noise(2900, 340, 0, 0.12, 0.47);
        tone("sine", 138, 48, 0.008, 0.33, 0.42);
        tone("triangle", 1042, 830, 0.02, 0.22, 0.14);
        tone("sine", 1540, 1330, 0.082, 0.29, 0.07);
        break;
      case "ether":
      case "tonic":
        for (const [i, hz] of [392, 494, 659].entries())
          tone("sine", hz * 0.94, hz, i * 0.052, 0.2, 0.14);
        break;
      case "oda":
        [392, 587.33, 783.99].forEach((hz, i) => {
          tone("sine", hz * 0.96, hz, i * 0.065, 0.31, 0.23, 0.017);
          tone("triangle", hz * 2, hz * 2, i * 0.065, 0.14, 0.05);
        });
        break;
      case "guard":
        tone("triangle", 185, 128, 0, 0.115, 0.31);
        noise(1240, 580, 0.047, 0.08, 0.32);
        tone("sine", 482, 475, 0.049, 0.19, 0.16);
        break;
      case "burst":
        tone("sawtooth", 130, 480, 0, 0.1, 0.1, 0.036);
        tone("sine", 176, 44, 0.075, 0.48, 0.56);
        noise(2800, 390, 0.075, 0.28, 0.6);
        tone("triangle", 930, 465, 0.09, 0.25, 0.15);
        break;
      case "pincer":
        noise(800, 3550, 0, 0.1, 0.42, 0.027);
        for (const offset of [0.062, 0.133]) {
          tone("triangle", 530, 115, offset, 0.13, 0.31);
          tone("sine", 1560, 1450, offset, 0.09, 0.12);
        }
        break;
      case "boiler":
        tone("sine", 113, 48, 0, 0.46, 0.4, 0.022);
        noise(780, 3300, 0, 0.3, 0.67, 0.052);
        noise(2600, 520, 0.1, 0.56, 0.53, 0.06);
        break;
      case "rivet":
        [0, 0.053, 0.13, 0.18, 0.25].forEach((offset, i) => {
          tone("square", 1240 + i * 96, 390 + i * 44, offset, 0.049, 0.11);
          noise(3700, 1560, offset, 0.043, 0.33);
        });
        break;
    }
  }

  document.addEventListener("keydown", (event) => {
    if (
      event.key.toLowerCase() !== "m" ||
      event.repeat ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    )
      return;
    muted = !muted;
    try {
      localStorage.setItem(setting, String(muted));
    } catch {}
    if (muted) syncOutput();
    else unlock();
  });
  document.addEventListener("visibilitychange", syncOutput);
  window.addEventListener("pagehide", () => {
    pageAway = true;
    syncOutput();
  });
  window.addEventListener("pageshow", () => {
    pageAway = false;
    syncOutput();
  });
  return { unlock, play, clearEffects };
})();

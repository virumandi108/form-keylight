/* 門 The walk turns at the gate (a storm front and the watchers, together).
   The foot of the stairs is the walk as it always was: clean, calm, serene. Then, with the scroll:

     0.20 → 0.46  halfway up the stairs the wind starts to rise: the trees bend, the petals drift sideways
     0.36 → 0.52  reaching the gate the sky darkens, the light goes cold, the fog thickens, the wind grows
     0.53         under "Even silence has a heartbeat", the first lightning: the flash shows three giant
                  shadows standing in the mist ahead, Goro, Aya and Shion, gone again as it fades
     0.56 → 0.80  more strikes now and then, each one shows them for an instant, thunder when the bell is on
     0.76         one more strike as the city appears, then the shadows fade and the hero takes over

   Every change is tied to the scroll, so walking back undoes it, and the two scripted strikes always land
   in the same place. ?walk=off shows the calm walk as it was (before and after). Reduced motion: no storm.
   js/three/forest.js calls step() every frame; the controls it sets are the wind (speed and strength),
   the petals, extra fog and its colour, the light, the grade and a flash. */
import { liveAudio } from "../ui/sound.js";
import { livingOn } from "../ui/living.js";

const off = new URLSearchParams(location.search).get("walk") === "off";
const smooth = (a, b, p) => {
  const x = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const STRIKES = [0.53, 0.76]; // scripted lightning, by walk progress

export function createWalkPresence(world) {
  if (off) return null;
  const { scene, light, sky, bgMat, cityMat, composite, sunDisk, images, backdrop } = world;
  const base = {
    sun: light.intensity,
    sky: sky.intensity,
    exposure: composite.uniforms.exposure.value,
    vignette: composite.uniforms.vignette.value,
    fog: scene.fog.color.clone(),
    sunScale: sunDisk.scale.x,
  };
  const cold = new THREE.Color("#4b585d");
  let windClock = 0,
    petalClock = 0,
    last = null,
    lastP = 0,
    nextStrike = Infinity;
  const pulses = [];
  const strike = (t, size = 1) => {
    pulses.push({ at: t, strength: size }, { at: t + 0.12, strength: size * 0.5 });
    thunder(0.35 + Math.random() * 0.6, size);
  };

  // The watchers: the page's own cutouts on planes deep in the mist, tinted near black, so the trees
  // in front cover them. Lightning is what shows them.
  const shadow = (name, height, x, z) => {
    const tex = new THREE.Texture(images[name]);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({
      map: tex,
      color: "#121618",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * (2 / 3), height), material);
    mesh.userData = { height, x, z };
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  };
  const watchers = [shadow("GORO", 36, -17, -90), shadow("AYA", 44, 0, -106), shadow("SHION", 36, 17, -90)];

  // The storm forest: a second looping AI video (the same forest under a storm) on a card just in front
  // of the calm one, a child of the backdrop so it follows it. The scroll fades it in as the sky darkens.
  const stormForest = livingOn() && backdrop ? stormCard(backdrop) : null;

  function step(p, t) {
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, t - last));
    if (last === null) windClock = petalClock = t;
    last = t;

    const breeze = smooth(0.2, 0.46, p); // halfway up the stairs
    const dark = smooth(0.36, 0.52, p); // reaching the gate
    const city = smooth(0.72, 0.84, p);
    const storm = Math.max(breeze * 0.45, dark); // how wild the wind is, 0 to 1
    const gone = smooth(0.74, 0.82, p);

    // lightning: the scripted strikes as you cross them going forward, a few more in between
    STRIKES.forEach((at) => {
      if (lastP < at && p >= at) strike(t, at === STRIKES[0] ? 1.2 : 0.9);
    });
    if (p > 0.56 && p < 0.8) {
      if (t >= nextStrike) strike(t, 0.55 + Math.random() * 0.35);
      if (t >= nextStrike || nextStrike === Infinity) nextStrike = t + 3.2 + Math.random() * 2.3;
    } else nextStrike = Infinity;
    lastP = p;
    let f = 0;
    for (const pulse of pulses) {
      const age = t - pulse.at;
      if (age >= 0) f += pulse.strength * (age < 0.02 ? age / 0.02 : Math.exp(-(age - 0.02) * 10));
    }
    // what the ghosts get from a strike: the light reaches each one a little later (Aya first), and the
    // glimpse lingers about 0.7 s, a little longer than the flash itself, so they register
    const seen = (delay) => {
      let g = 0;
      for (const pulse of pulses) {
        const age = t - pulse.at - delay;
        if (age >= 0) g += pulse.strength * (age < 0.03 ? age / 0.03 : Math.exp(-(age - 0.03) * 4.5));
      }
      return Math.min(1, g);
    };
    while (pulses.length && t - pulses[0].at > 1.6) pulses.shift();

    // wind and petals
    windClock += dt * (1 + 2.6 * storm);
    petalClock += dt * (1 + 1.3 * storm);
    windSound(storm * (1 - smooth(0.82, 1, p))); // the wind dies down as you reach the city

    // the light: the sky darkens at the gate, the flash lights everything for a moment
    if (stormForest) stormForest.step(dark * (1 - cityMat.opacity), f, p);
    const dim = dark * (1 - 0.35 * city); // the city keeps a little more light
    light.intensity = base.sun * (1 - 0.65 * dim) * (1 + 1.4 * f);
    sky.intensity = base.sky * (1 - 0.45 * dim) * (1 + 2.2 * f);
    composite.uniforms.exposure.value = base.exposure * (1 - 0.25 * dim) * (1 + 0.85 * f);
    composite.uniforms.desat.value = 0.42 * dim * (1 - Math.min(1, f) * 0.6);
    composite.uniforms.grade.value.set(1 - 0.07 * dim, 1 - 0.02 * dim, 1 + 0.07 * dim);
    composite.uniforms.vignette.value = base.vignette * (1 + 1.6 * dim);
    const sky0 = 1 - 0.5 * dim;
    bgMat.color.setRGB(sky0 * (1 + 1.3 * f), (sky0 + 0.03 * dim) * (1 + 1.3 * f), (sky0 + 0.09 * dim) * (1 + 1.5 * f));
    cityMat.color.setRGB(1 + 0.8 * f, 1 + 0.8 * f, 1 + 0.9 * f);
    scene.fog.color.copy(base.fog).lerp(cold, dark);
    sunDisk.scale.setScalar(base.sunScale * (1 - 0.85 * dark));

    // the watchers: rising out of the mist (Aya first in the middle, the main character, then Goro and
    // Shion a beat later on either side), but seen only in the lightning: between strikes they're gone
    // completely (a glimpse, then gone completely)
    watchers.forEach((mesh, i) => {
      const { height, x, z } = mesh.userData;
      const late = [0.02, 0, 0.03][i]; // Goro, Aya, Shion: Aya first
      const own = smooth(0.42 + late, 0.52 + late, p); // risen by the first strike
      mesh.position.set(x, -6 + height / 2 - height * 0.4 * (1 - own), z);
      mesh.scale.set(1, 1 + 0.01 * Math.sin(t * 1.2 + i * 2), 1); // they breathe
      mesh.material.opacity = 0.9 * own * seen([0.08, 0, 0.14][i]) * (1 - gone);
    });

    return {
      windClock,
      petalClock,
      gust: 1 + 1.1 * breeze + 1.1 * dark,
      petalWind: 1 + 1.8 * breeze + 3 * dark,
      fog: 0.009 * dark * (1 - 0.5 * city),
    };
  }
  return { step };
}

function stormCard(backdrop) {
  const video = Object.assign(document.createElement("video"), {
    src: "assets/video/forest-storm-hf.mp4", // Higgsfield, 720p
    muted: true,
    loop: true,
    playsInline: true,
    preload: "auto",
  });
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, fog: false, depthWrite: false });
  const card = new THREE.Mesh(backdrop.geometry, material);
  card.position.z = 0.05;
  window.kasaneStormVideo = video; // handy for debugging, not used by the page
  backdrop.add(card);
  video.addEventListener(
    "playing",
    () => {
      const tex = new THREE.VideoTexture(video);
      tex.encoding = THREE.sRGBEncoding;
      material.map = tex;
      material.needsUpdate = true;
    },
    { once: true },
  );
  let idle = 0;
  // The storm video itself speeds up: it runs
  // a little faster as the sky darkens, and each strike gives it a gust that dies away over about a
  // second, so the rain, the mist and the trees surge with the thunder. No new footage, just its speed.
  let surge = 0,
    then = performance.now(),
    rate = 1;
  return {
    // mix: how much of the storm shows (0 to 1), f: the lightning, p: the walk
    step(mix, f, p) {
      const now = performance.now();
      surge = Math.max(surge * Math.exp(-((now - then) / 1000) * 1.6), Math.min(1, f));
      then = now;
      const wantedRate = Math.min(2.4, (1 + 0.35 * mix) * (1 + 0.9 * surge));
      if (Math.abs(wantedRate - rate) > 0.02) video.playbackRate = rate = wantedRate;
      const wanted = p > 0.25 && p < 0.9; // start a little before the gate, so it's playing by then
      if (wanted && video.paused) video.play().catch(() => {});
      else if (!wanted && !video.paused) video.pause();
      clearTimeout(idle);
      idle = setTimeout(() => video.pause(), 500); // the walk stopped rendering: stop the video too
      material.opacity = material.map ? mix : 0;
      material.color.setRGB(1 + 1.3 * f, 1 + 1.3 * f, 1 + 1.5 * f);
    },
  };
}

// ---------- Sound (only when the bell is on) ----------

function brownNoise(context, seconds) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

function thunder(delay, size) {
  const context = liveAudio();
  if (!context) return;
  const now = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = brownNoise(context, 3.4);
  const low = context.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 240;
  const voice = context.createGain();
  voice.gain.setValueAtTime(0, now);
  voice.gain.linearRampToValueAtTime(0.55 * size, now + 0.07);
  voice.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
  source.connect(low).connect(voice).connect(context.destination);
  source.start(now);
  source.stop(now + 3.4);
}

// The wind: a looped noise through a band filter, louder and higher as the storm grows.
let wind = null;
function windSound(level) {
  const context = liveAudio();
  if (!context) {
    if (wind) {
      wind.source.stop();
      wind = null;
    }
    return;
  }
  if (!wind) {
    const source = context.createBufferSource();
    source.buffer = brownNoise(context, 6);
    source.loop = true;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.7;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(band).connect(gain).connect(context.destination);
    source.start();
    wind = { source, band, gain };
  }
  wind.band.frequency.setTargetAtTime(280 + 520 * level, context.currentTime, 0.3);
  wind.gain.gain.setTargetAtTime(0.04 * Math.min(1, level * 8) + 0.32 * level, context.currentTime, 0.4);
  // the walk only steps while it's on screen: if it stops, let the wind fade out
  clearTimeout(wind.idle);
  wind.idle = setTimeout(() => wind?.gain.gain.setTargetAtTime(0, context.currentTime, 0.5), 400);
}

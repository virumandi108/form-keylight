import { createEntranceLook } from "./entrance-look.js";
import { createLanternFire } from "./lantern-fire.js";
import { createPetalMaterial } from "./petal-material.js";
import { createVegetation } from "./vegetation.js";
import { livingOn } from "../ui/living.js";
import { createWalkPresence } from "./walk-presence.js";

/* The passage's 3D forest: stone stairs up to a mossy torii gate, two stone lanterns with real flames,
   sakura and pine trees, ferns and grass, falling petals, a painted backdrop that cross-fades to the city,
   and light shafts from the sun. Carried over from the original, formatted and wired as a module.
   The two parts worth reading first are update() (the camera path) and render() (the light shafts).
   The geometry comes from Blender, packed in assets/models/geometry.bin. */
// ?mark (a check, not part of the page): the forest video in negative colours, so the footage itself
// stands out from the 3D scene in front of it and you can watch its mist move.
// ?mark=clock adds the old marker instead: black and white, an orange frame and the video's running time.
function markedTexture(video) {
  const clock = new URLSearchParams(location.search).get("mark") === "clock";
  const sheet = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
  const g = sheet.getContext("2d");
  const tex = new THREE.CanvasTexture(sheet);
  const draw = () => {
    g.filter = clock ? "grayscale(1) contrast(1.5)" : "invert(1) contrast(1.35) saturate(1.6)";
    g.drawImage(video, 0, 0, sheet.width, sheet.height);
    g.filter = "none";
    if (clock) {
      g.strokeStyle = g.fillStyle = "#ff7a00";
      g.lineWidth = 20;
      g.strokeRect(10, 10, sheet.width - 20, sheet.height - 20);
      g.font = "bold 56px sans-serif";
      g.textAlign = "center";
      g.fillText(`AI VIDEO ${video.currentTime.toFixed(1)} s`, sheet.width / 2, sheet.height * 0.4);
    }
    tex.needsUpdate = true;
    video.requestVideoFrameCallback(draw);
  };
  video.requestVideoFrameCallback(draw);
  return tex;
}

export function createForest(canvas, images, models) {
  const compact = matchMedia("(max-width:760px), (pointer:coarse)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x98aca9);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const groundHeight = (x, z) => {
    const k = Math.min(1, Math.max(0, (Math.abs(x) - 3.1) / 5));
    return (
      -0.4 -
      Math.min(5.04, Math.max(0, z) * 0.247) +
      k * (1.35 + 0.48 * Math.sin(z * 0.24) + 0.33 * Math.cos(x * 0.45)) -
      Math.max(0, -z - 45) * 0.65
    );
  };
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(47, 1, 0.12, 300);
  scene.background = new THREE.Color("#9aafaa");
  scene.fog = new THREE.FogExp2("#8fa5a1", 0.014);
  const sunWorld = new THREE.Vector3(15, 12, -18),
    SUN = sunWorld.clone().normalize(),
    light = new THREE.DirectionalLight("#ffdfb1", 2.0);
  light.position.copy(sunWorld).multiplyScalar(2);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.left = -30;
  light.shadow.camera.right = 30;
  light.shadow.camera.top = 30;
  light.shadow.camera.bottom = -30;
  light.shadow.camera.near = 0.5;
  light.shadow.camera.far = 100;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.035;
  const sky = new THREE.HemisphereLight("#dce9e8", "#1b2820", 0.48);
  scene.add(light, sky);
  const texture = (name) => {
    const tex = new THREE.Texture(images[name]);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    tex.needsUpdate = true;
    return tex;
  };
  const stone = texture("STONE");
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  const stoneBump = stone.clone();
  stoneBump.encoding = THREE.LinearEncoding;
  stoneBump.needsUpdate = true;
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stone,
    bumpMap: stoneBump,
    bumpScale: 0.023,
    color: "#becbc8",
    roughness: 0.96,
  });
  const darkMat = stoneMat.clone();
  darkMat.color.set("#708882");
  darkMat.bumpScale = 0.021;
  const groundMat = stoneMat.clone();
  groundMat.color.set("#455b4b");
  groundMat.bumpScale = 0.035;
  const mossMap = texture("MOSS");
  mossMap.wrapS = mossMap.wrapT = THREE.RepeatWrapping;
  const mossBump = mossMap.clone();
  mossBump.encoding = THREE.LinearEncoding;
  mossBump.needsUpdate = true;
  const mossMat = new THREE.MeshStandardMaterial({
    map: mossMap,
    bumpMap: mossBump,
    bumpScale: 0.075,
    color: "#80947b",
    roughness: 1,
  });
  const mats = { stone: stoneMat, dark: darkMat, glow: new THREE.MeshBasicMaterial({ color: "#db752d" }) };
  const lantern = models.lantern;
  function model(data) {
    const group = new THREE.Group();
    for (const [key, d] of Object.entries(data)) {
      if (key === "glow") continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(d.position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(d.normal, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(d.uv, 2));
      group.add(new THREE.Mesh(g, mats[key]));
    }
    return group;
  }
  // Extend the pillars; lift the crossbeam assembly without thickening its stone profile.
  const tallGateY = (y) => y + Math.max(0, Math.min(y + 0.1, 5.45)) * 0.42;
  const gate = new THREE.Group(),
    gateMap = texture("GATE");
  const reliefData = models.relief;
  const reliefGeometry = new THREE.BufferGeometry();
  const tallRelief = reliefData.position.slice();
  for (let i = 1; i < tallRelief.length; i += 3) tallRelief[i] = tallGateY(tallRelief[i]);
  reliefGeometry.setAttribute("position", new THREE.Float32BufferAttribute(tallRelief, 3));
  reliefGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(reliefData.normal, 3));
  reliefGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(reliefData.uv, 2));
  reliefGeometry.computeVertexNormals();
  const reliefMaterial = stoneMat.clone();
  reliefMaterial.color.set("#819695");
  reliefMaterial.side = THREE.DoubleSide;
  gate.add(new THREE.Mesh(reliefGeometry, reliefMaterial));
  const gateMaterial = new THREE.MeshBasicMaterial({
    map: gateMap,
    alphaTest: 0.38,
    color: "#c7d5d8",
    side: THREE.DoubleSide,
  });
  const gatePlane = new THREE.PlaneGeometry(19, 8.8, 1, 88);
  const gateVertices = gatePlane.attributes.position;
  for (let i = 0; i < gateVertices.count; i++) gateVertices.setY(i, tallGateY(gateVertices.getY(i) + 4.3) - 4.3);
  gatePlane.computeVertexNormals();
  const gateFront = new THREE.Mesh(gatePlane, gateMaterial);
  gateFront.position.set(0, 4.3, 0.065);
  gate.add(gateFront);
  const gateBack = gateFront.clone();
  gateBack.position.z = -1.02;
  gate.add(gateBack);
  gate.position.y = -0.4;
  scene.add(gate);
  const lanternA = model(lantern),
    lanternB = model(lantern);
  lanternA.position.set(-4.65, -2.55, 12);
  lanternB.position.set(4.45, -2.3, 9.1);
  lanternA.rotation.y = 0.16;
  lanternB.rotation.y = -0.16;
  scene.add(lanternA, lanternB);
  for (const lanternObject of [lanternA, lanternB]) {
    const cavity = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.5, 0.68),
      new THREE.MeshStandardMaterial({ color: "#101710", roughness: 1, side: THREE.BackSide }),
    );
    cavity.position.set(0, 1.27, -0.04);
    lanternObject.add(cavity);
    for (let i = -1; i <= 1; i++) {
      if (i === 0) continue;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.41, 0.04), darkMat);
      bar.position.set(i * 0.2, 1.27, 0.4);
      lanternObject.add(bar);
    }
  }
  const lanternFires = [lanternA, lanternB].map((object, i) => createLanternFire(object, i * 7.31));
  // The distant plate is an original generated extension of the supplied reference.
  const forestTex = texture("FOREST"),
    cityTex = texture("CITY");
  const bgGeo = new THREE.PlaneGeometry(150, 84),
    bgMat = new THREE.MeshBasicMaterial({ map: forestTex, fog: false, depthWrite: false });
  const backdrop = new THREE.Mesh(bgGeo, bgMat);
  backdrop.position.set(0, 18, -58);
  scene.add(backdrop);
  // V3: the far forest is alive. A looping AI video of the same picture (mist drifting, light moving)
  // plays on its own card just in front of the still (a child of the backdrop, so it follows it) and
  // fades in over half a second once its frames are really there. The still stays underneath, so there's
  // never a gap. (Swapping the video straight onto the backdrop showed two blank white frames first: the
  // video hadn't reached the graphics card yet.) Not with ?still or reduced motion. It only plays while
  // the walk is on screen (js/ui/living.js has the rest).
  let calmCard = null,
    calmShown = 0,
    calmFrom = 0;
  if (livingOn()) {
    const video = Object.assign(document.createElement("video"), {
      src: "assets/video/forest-loop-hf.mp4", // Higgsfield, 720p: it sits far back in the fog
      muted: true,
      loop: true,
      playsInline: true,
      preload: "auto",
    });
    const calmMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, fog: false, depthWrite: false });
    calmCard = new THREE.Mesh(bgGeo, calmMat);
    calmCard.position.z = 0.02;
    backdrop.add(calmCard);
    const begin = () => {
      const live = new URLSearchParams(location.search).has("mark") ? markedTexture(video) : new THREE.VideoTexture(video);
      live.encoding = THREE.sRGBEncoding;
      calmMat.map = live;
      calmMat.needsUpdate = true;
      calmFrom = performance.now() + 250; // a few frames for the first upload, then the fade
    };
    if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(begin);
    else video.addEventListener("playing", begin, { once: true });
    new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? video.play().catch(() => {}) : video.pause(),
    ).observe(canvas);
  }
  const cityMat = new THREE.MeshBasicMaterial({
    map: cityTex,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const beyond = new THREE.Mesh(bgGeo, cityMat);
  beyond.position.set(0, 4, -57.9);
  beyond.renderOrder = 2;
  scene.add(beyond);
  // Worn stone treads are real geometry, ascending to the gate then continuing beyond.
  let seed = 2181;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const stairBase = groundMat.clone();
  const stairTop = groundMat.clone();
  stairTop.color.set("#a0aca1");
  stairTop.bumpScale = 0.008;
  const stairRiser = groundMat.clone();
  stairRiser.color.set("#68746a");
  stairRiser.bumpScale = 0.012;
  const dummy = new THREE.Object3D(),
    steps = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1, 6, 2, 6),
      [stairBase, stairBase, stairTop, stairBase, stairRiser, stairBase],
      84,
    );
  let count = 0;
  const stepOffsets = [];
  for (let row = -16; row < 68; row++) {
    const z = 20 - row * 0.85,
      y = -5.04 + Math.min(Math.max(row, 0), 24) * 0.21;
    dummy.position.set((rand() - 0.5) * 0.22, y + (rand() - 0.5) * 0.055, z + (rand() - 0.5) * 0.06);
    dummy.scale.set(5.85 + rand() * 0.35, 0.31 + rand() * 0.04, 0.88 + rand() * 0.06);
    dummy.rotation.set(0, (rand() - 0.5) * 0.017, 0);
    dummy.updateMatrix();
    steps.setMatrixAt(count, dummy.matrix);
    stepOffsets.push(rand() * 7, rand() * 5);
    count++;
  }
  steps.geometry.setAttribute("stepUvOffset", new THREE.InstancedBufferAttribute(new Float32Array(stepOffsets), 2));
  const sp = steps.geometry.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i),
      y = sp.getY(i),
      z = sp.getZ(i),
      v = new THREE.Vector3(x, y, z),
      inner = new THREE.Vector3(
        Math.max(-0.45, Math.min(0.45, x)),
        Math.max(-0.45, Math.min(0.45, y)),
        Math.max(-0.45, Math.min(0.45, z)),
      );
    v.sub(inner).normalize().multiplyScalar(0.05).add(inner);
    v.y += 0.035 * Math.sin(x * 9 + z * 4);
    if (z > 0.3 && y > 0.2) v.y -= 0.085 * (0.5 + 0.5 * Math.sin(x * 17 + z * 3));
    sp.setXYZ(i, v.x, v.y, v.z);
  }
  steps.geometry.computeVertexNormals();
  for (let i = 0; i < steps.geometry.attributes.uv.count; i++) {
    steps.geometry.attributes.uv.setXY(
      i,
      steps.geometry.attributes.uv.getX(i) * 1.8,
      steps.geometry.attributes.uv.getY(i) * 0.22,
    );
  }
  scene.add(steps);
  steps.instanceMatrix.needsUpdate = true;
  const terrainMat = mossMat.clone();
  terrainMat.color.set("#4f7547");
  terrainMat.map = texture("VELVET");
  terrainMat.map.wrapS = terrainMat.map.wrapT = THREE.RepeatWrapping;
  terrainMat.bumpMap = terrainMat.map;
  terrainMat.bumpScale = 0.012;
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(120, 150, 64, 128), terrainMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.4, -25);
  const groundPositions = terrain.geometry.attributes.position;
  for (let i = 0; i < groundPositions.count; i++) {
    const worldZ = -groundPositions.getY(i) - 25;
    const x = groundPositions.getX(i),
      bank = Math.min(1, Math.max(0, (Math.abs(x) - 3.2) / 4));
    groundPositions.setZ(i, groundHeight(x, worldZ) + 0.4);
  }
  terrain.geometry.computeVertexNormals();
  const terrainUV = terrain.geometry.attributes.uv;
  for (let i = 0; i < terrainUV.count; i++) terrainUV.setXY(i, terrainUV.getX(i) * 28, terrainUV.getY(i) * 35);
  scene.add(terrain);
  // Ground-side rocks have irregular silhouettes and share the authored stone material.
  const rockGeo = new THREE.IcosahedronGeometry(1, 2),
    rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const k = 0.93 + 0.07 * Math.sin(rp.getX(i) * 7.1 + rp.getY(i) * 3.7 + rp.getZ(i) * 5.9);
    rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k);
  }
  rockGeo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rockGeo, mossMat, 110);
  for (let i = 0; i < 110; i++) {
    const side = i % 2 ? -1 : 1,
      z = 17 - rand() * 39,
      x = side * (3.25 + rand() * 8);
    dummy.position.set(x, groundHeight(x, z) - 0.11, z);
    dummy.scale.set(0.5 + rand() * 1.2, 0.19 + rand() * 0.37, 0.5 + rand() * 1.25);
    dummy.rotation.set(rand(), rand() * 6, rand() * 0.5);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  scene.add(rocks);

  const treadMoss = new THREE.InstancedMesh(rockGeo, mossMat, 24);
  for (let i = 0; i < 24; i++) {
    const row = Math.floor(rand() * 24),
      z = 20 - row * 0.85,
      y = -5.04 + row * 0.21,
      side = i % 2 ? -1 : 1;
    dummy.position.set(side * (2.65 + rand() * 0.3), y + 0.19, z + (rand() - 0.5) * 0.32);
    dummy.scale.set(0.15 + rand() * 0.27, 0.035 + rand() * 0.03, 0.08 + rand() * 0.11);
    dummy.rotation.set(0, rand() * 6, 0);
    dummy.updateMatrix();
    treadMoss.setMatrixAt(i, dummy.matrix);
  }
  scene.add(treadMoss);
  const botany = models.botany;
  const grove = createVegetation(scene, texture, compact, groundHeight, models);
  // The far ground dissolves into the photographed forest floor instead of forming a horizon seam.
  function fadeDistantGround(material) {
    material.transparent = true;
    material.depthWrite = true;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = "varying float vForestDepth;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvForestDepth=(modelMatrix*wp).z;",
      );
      shader.fragmentShader = "varying float vForestDepth;\n" + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
        "gl_FragColor = vec4( outgoingLight, diffuseColor.a );\ngl_FragColor.a *= 1.-smoothstep(65.,115.,-vForestDepth);",
      );
    };
  }
  fadeDistantGround(terrainMat);
  fadeDistantGround(groundMat);
  fadeDistantGround(stairBase);
  fadeDistantGround(stairTop);
  fadeDistantGround(stairRiser);
  fadeDistantGround(mossMat);

  // Independent sampling for each tread removes longitudinal texture seams and repeated motifs.
  for (const material of [stairBase, stairTop, stairRiser]) {
    const fade = material.onBeforeCompile;
    material.onBeforeCompile = (shader) => {
      fade(shader);
      shader.vertexShader = "attribute vec2 stepUvOffset;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvUv+=stepUvOffset;",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.18,.16),.18);",
      );
    };
  }
  gateMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\nfloat rim=smoothstep(.70,.79,vUv.x)*(1.-smoothstep(.81,.86,vUv.x));diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,1.09,1.),smoothstep(.60,.86,vUv.x)*.6);diffuseColor.rgb+=vec3(.085,.037,.007)*rim;",
    );
  };
  // A finite opening in the canopy anchors the light; foreground leaves occlude it naturally.
  const sunMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader:
      "varying vec2 uvSun;void main(){uvSun=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 uvSun;void main(){vec2 d=(uvSun-.5)*2.;float r=dot(d,d);float halo=exp(-r*5.5);float core=exp(-r*150.);gl_FragColor=vec4(vec3(1.,.55,.17)*(halo*.45+core*4.),halo*.7);}",
  });
  const sunDisk = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), sunMaterial);
  sunDisk.position.copy(sunWorld);
  sunDisk.userData.skipMask = true;
  scene.add(sunDisk);
  // A few depth-tested atmospheric shafts reinforce the occluded screen-space light.
  // Their world-space direction is the same as the directional sun.
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 } },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 vUv;uniform float t;void main(){float edge=pow(max(0.,1.-abs(vUv.x*2.-1.)),2.);float ends=sin(vUv.y*3.14159)*pow(1.-vUv.y,1.3);float wisps=.8+.2*sin(vUv.y*37.+t*.14);gl_FragColor=vec4(vec3(.94,.55,.22),edge*ends*wisps*.18);}",
  });
  const beams = [];
  for (let i = 0; i < 2; i++) {
    const origin = new THREE.Vector3(15 + i * 0.8, 12 + i * 0.5, -18 - i * 2),
      end = origin.clone().addScaledVector(SUN, -32),
      side = new THREE.Vector3(0.16, -0.95, -0.25).normalize();
    const a = origin.clone().addScaledVector(side, -0.1),
      b = origin.clone().addScaledVector(side, 0.1),
      c = end.clone().addScaledVector(side, 2.4),
      d = end.clone().addScaledVector(side, -2.4);
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()],
        3,
      ),
    );
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    const beam = new THREE.Mesh(g, beamMaterial);
    beam.userData.skipMask = true;
    scene.add(beam);
    beams.push(beam);
  }
  // The detached petals use the same authored tissue surface as the canopy flowers.
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute("position", new THREE.Float32BufferAttribute(botany.petal.position, 3));
  petalGeo.setAttribute("uv", new THREE.Float32BufferAttribute(botany.petal.uv, 2));
  petalGeo.setIndex(botany.petal.index);
  petalGeo.translate(0, -0.6, -0.09);
  petalGeo.computeVertexNormals();
  const petalMat = createPetalMaterial(texture("PETAL"));
  const petalCount = compact ? 190 : 420,
    petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petals.frustumCulled = false;
  petals.userData.skipMask = true;
  scene.add(petals);
  const seeds = Array.from({ length: petalCount }, (_, i) => ({
    x: i % 4 === 0 ? rand() * 10 - 5 : rand() * 28 - 14,
    y: rand() * 16,
    z: rand() * 65 - 43,
    phase: rand() * Math.PI * 2,
    omega: 0.55 + rand() * 1.2,
    roll: rand() * 1.8 - 0.9,
    fall: 0.32 + rand() * 0.56,
    slip: 0.15 + rand() * 0.5,
    size: 0.045 + Math.pow(rand(), 2) * 0.065,
    response: 0.6 + rand() * 0.5,
    hero: i < (compact ? 28 : 72),
  }));
  const wrap = (v, m) => ((v % m) + m) % m, // a modulo that stays positive (the walk demo ran petals backwards)
    clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    smooth = (a, b, p) => {
      const q = clamp((p - a) / (b - a));
      return q * q * (3 - 2 * q);
    };
  let width = 1,
    height = 1,
    dpr = 1,
    pixelCap = compact ? 1.25 : 1.5,
    rayW = 1,
    rayH = 1,
    progress = 0,
    petalTime = 0,
    frameCount = 0,
    disposed = false;
  const hdr = renderer.capabilities.isWebGL2 && !!renderer.extensions.get("EXT_color_buffer_float");
  const ColorTarget = renderer.capabilities.isWebGL2 ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget;
  const colorTarget = new ColorTarget(1, 1, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: true,
  });
  if (renderer.capabilities.isWebGL2) colorTarget.samples = compact ? 2 : 4;
  const maskTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true }),
    rayTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const fullScene = new THREE.Scene(),
    fullCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  fullScene.add(quad);
  const vertex = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const rayMaterial = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      mask: { value: maskTarget.texture },
      sunUV: { value: new THREE.Vector2(0.8, 0.7) },
      aspect: { value: 1 },
      amount: { value: 1 },
    },
    vertexShader: vertex,
    fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D mask;uniform vec2 sunUV;uniform float aspect;uniform float amount;void main(){vec2 delta=(sunUV-vUv)*.88/32.;vec2 p=vUv;float sum=0.;float weight=1.;float total=0.;for(int i=0;i<32;i++){p+=delta;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec3 sampleColor=texture2D(mask,p).rgb;sum+=sampleColor.r*weight;}total+=weight;weight*=.967;}vec2 d=(vUv-sunUV)*vec2(aspect,1.);float halo=exp(-dot(d,d)*3.);float core=exp(-dot(d,d)*220.);float sunVisible=texture2D(mask,clamp(sunUV,vec2(0.),vec2(1.))).r;gl_FragColor=vec4(vec3((sum/max(total,.001)*halo+core*.7*sunVisible)*amount),1.);}`,
  });
  const composite = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      colorMap: { value: colorTarget.texture },
      rays: { value: rayTarget.texture },
      mask: { value: maskTarget.texture },
      exposure: { value: 0.96 },
      desat: { value: 0 }, // V3, the storm (js/three/walk-presence.js): colour drained, then tinted (0 and white = as before)
      grade: { value: new THREE.Vector3(1, 1, 1) },
      strength: { value: 0.75 },
      vignette: { value: 0.12 },
    },
    vertexShader: vertex,
    fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D colorMap;uniform sampler2D rays;uniform sampler2D mask;uniform float exposure;uniform float strength;uniform float vignette;uniform float desat;uniform vec3 grade;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 c=texture2D(colorMap,vUv).rgb;float sky=texture2D(mask,vUv).r;float ray=texture2D(rays,vUv).r;c+=vec3(1.,.77,.5)*ray*strength*mix(.13,1.,sky);c=aces(c*exposure);c=pow(c,vec3(1./2.2));c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),desat)*grade;vec2 d=vUv-.5;c*=1.-vignette*dot(d,d)*1.8;gl_FragColor=vec4(c,1.);}`,
  });
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false }),
    maskPairs = [];
  scene.traverse((object) => {
    if (!object.isMesh) return;
    object.receiveShadow = !object.userData.skipMask;
    object.castShadow = object.userData.grove
      ? object.userData.groveCast
      : object !== terrain && object !== steps && !object.userData.skipMask;
    if (object === backdrop || object === beyond || object === petals || object.userData.skipMask) return;
    let m = object.userData.grove ? grove.maskMaterial(object) : black;
    if (object.material.map && object.material.alphaTest) {
      m = new THREE.MeshBasicMaterial({
        color: 0x000000,
        map: object.material.map,
        alphaTest: object.material.alphaTest,
        side: THREE.DoubleSide,
        fog: false,
      });
    }
    maskPairs.push([object, object.material, m]);
  });
  const skyMask = new THREE.ShaderMaterial({
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { map: { value: forestTex } },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "uniform sampler2D map;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float a=smoothstep(.48,.84,l);gl_FragColor=vec4(vec3(a),1.);}",
  });
  const entranceLook = createEntranceLook();
  let gazeTime = 8;
  const sunPoint = new THREE.Vector3(),
    look = new THREE.Vector3(),
    direction = new THREE.Vector3();
  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, pixelCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 600 ? 65 : 47;
    camera.updateProjectionMatrix();
    colorTarget.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
    rayW = Math.max(1, Math.floor(width * dpr * 0.45));
    rayH = Math.max(1, Math.floor(height * dpr * 0.45));
    maskTarget.setSize(rayW, rayH);
    rayTarget.setSize(rayW, rayH);
    rayMaterial.uniforms.aspect.value = width / height;
  }
  // The camera path. p is the walk's progress (0 to 1) and comes straight from the scroll bar.
  // Three eased segments: climb the stairs to the gate (0 → 0.46), pass through it (0.46 → 0.68),
  // round the ancient pine and lift the gaze to the sky (0.68 → 0.8), then drift toward the city.
  function update(p, time, reduced = false) {
    progress = p;
    // V3 (js/three/walk-presence.js): the storm runs the wind and the petals on clocks of their own
    const tuned = walk && !reduced ? walk.step(p, time) : null;
    petalTime = reduced ? 8 : tuned ? tuned.petalClock : time;
    grove.update(tuned ? tuned.windClock : petalTime, tuned ? tuned.gust : 1);
    beamMaterial.uniforms.t.value = petalTime;
    const portrait = width < 600;
    const gaze = entranceLook.step(Math.max(0, time - gazeTime), p, !reduced && !compact && width > 760);
    gazeTime = time;
    const segment = (a, b, p) => smooth(a, b, p);
    let z = portrait ? 34 : 21.5,
      y = -3.2,
      x = 0;
    if (!reduced) {
      const first = segment(0, 0.46, p),
        middle = segment(0.46, 0.68, p),
        last = segment(0.68, 0.8, p);
      z += (2 - z) * first;
      z -= 21 * middle + 17 * last;
      y += 5.4 * first + 0.9 * middle + 1.65 * last;
      x = -0.18 * middle - 1.25 * last;
    }
    const cityDrift = segment(0.8, 1, p);
    if (!reduced) {
      z -= cityDrift * 2.6;
      y += cityDrift * 0.18;
      x -= cityDrift * 0.12;
    }
    camera.position.set(x + gaze.x * 0.62, y - gaze.y * 0.27, z);
    const reveal = segment(0.68, 0.8, p);
    look.set(-reveal * 0.1, reduced ? 3.35 : 3.35 + reveal * 6.1, camera.position.z - (28 + reveal * 55));
    look.x += gaze.x * 1.85;
    look.y -= gaze.y * 0.88;
    camera.lookAt(look);
    camera.updateMatrixWorld();
    lanternFires.forEach((fire) => fire.update(camera, petalTime));
    if (frameCount > 0) grove.cull(camera);
    sunDisk.lookAt(camera.position);
    backdrop.scale.setScalar(portrait ? 3.6 : Math.max(1.85, camera.aspect * 1.1));
    backdrop.position.set(0, 23, -115);
    beyond.scale.setScalar(portrait ? 3 : Math.max(1.85, camera.aspect * 1.1));
    beyond.position.set(0, 15, -190);
    cityMat.opacity = reduced ? 0 : smooth(0.65, 0.79, p);
    bgMat.transparent = true;
    bgMat.opacity = 1 - cityMat.opacity;
    if (calmCard && calmFrom) {
      calmShown = Math.min(1, Math.max(0, (performance.now() - calmFrom) / 500));
      calmCard.material.opacity = calmShown * bgMat.opacity;
      calmCard.material.color.copy(bgMat.color); // the storm's darkening and the lightning reach it too
    }
    scene.fog.density = 0.009 + 0.007 * smooth(0.43, 0.6, p) * (1 - smooth(0.68, 0.79, p)) + (tuned ? tuned.fog : 0);
    for (let i = 0; i < petalCount; i++) {
      const s = seeds[i],
        t = petalTime,
        angle = s.phase + s.omega * t;
      let y = s.hero ? 9 - wrap(s.y + s.fall * t, 15) : 16 - wrap(s.y + s.fall * t, 24);
      const wind = (0.65 * Math.sin(t * 0.21) + 0.24 * Math.sin(t * 0.63)) * (tuned ? tuned.petalWind : 1);
      const x = (s.hero ? s.x * 0.38 : s.x) + wind * s.response - (s.slip / s.omega) * Math.cos(angle);
      let z = s.z + Math.sin(t * 0.18 + s.phase) * 0.7;
      if (s.hero) {
        const anchor = camera.position.z - 2;
        z = anchor - ((((anchor - z) % 24) + 24) % 24);
      }
      const near = camera.position.z - z;
      let fade = smooth(2, 4, near) * (1 - smooth(s.hero ? 21 : 34, s.hero ? 25 : 44, near));
      fade *= smooth(-8, -6, y) * (1 - smooth(14.3, 16, y));
      dummy.position.set(x, y, z);
      dummy.rotation.set(angle, s.phase + t * s.roll, 0.35 * Math.sin(t * 0.53 + s.phase));
      const pixelLimit = near * 0.018;
      dummy.scale.setScalar(Math.min(s.size * (s.hero ? 1.45 : 1), pixelLimit) * fade);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  }
  // Light shafts ("god rays") in three passes:
  //   1. the normal scene into a texture
  //   2. the same scene in black and white (sky white, everything else black) into a small mask
  //   3. a full-screen shader that smears the mask toward the sun's screen position, then adds it on top
  function render() {
    if (disposed) return;
    renderer.setRenderTarget(colorTarget);
    renderer.render(scene, camera);
    const originalBackground = scene.background,
      originalFog = scene.fog;
    scene.background = new THREE.Color(0xffffff);
    scene.fog = null;
    maskPairs.forEach(([o, original, m]) => (o.material = m));
    backdrop.material = skyMask;
    beyond.visible = false;
    if (calmCard) calmCard.visible = false; // the calm video stays out of the rays' sky mask (the still makes it)
    petals.visible = false;
    lanternFires.forEach((fire) => fire.mask(true));
    beams.forEach((b) => (b.visible = false));
    renderer.setRenderTarget(maskTarget);
    renderer.render(scene, camera);
    maskPairs.forEach(([o, original]) => (o.material = original));
    backdrop.material = bgMat;
    beyond.visible = true;
    if (calmCard) calmCard.visible = true;
    petals.visible = true;
    lanternFires.forEach((fire) => fire.mask(false));
    beams.forEach((b) => (b.visible = true));
    scene.background = originalBackground;
    scene.fog = originalFog;
    camera.getWorldDirection(direction);
    sunPoint.copy(sunWorld);
    sunPoint.project(camera);
    const u = (sunPoint.x + 1) * 0.5,
      v = (sunPoint.y + 1) * 0.5;
    rayMaterial.uniforms.sunUV.value.set(u, v);
    rayMaterial.uniforms.amount.value =
      direction.dot(sunWorld.clone().sub(camera.position)) > 0
        ? clamp(1 - Math.max(0, Math.abs(u - 0.5) - 0.5, Math.abs(v - 0.5) - 0.5) * 2)
        : 0;
    quad.material = rayMaterial;
    renderer.setRenderTarget(rayTarget);
    renderer.render(fullScene, fullCamera);
    quad.material = composite;
    renderer.setRenderTarget(null);
    renderer.render(fullScene, fullCamera);
    frameCount++;
  }
  // V3: the walk turns at the gate, wind, a darker sky, lightning and three shadows in the mist
  // (js/three/walk-presence.js). ?walk=off is the calm walk as it was.
  const walk = createWalkPresence({ scene, camera, light, sky, sunDisk, backdrop, bgMat, cityMat, composite, images, compact });
  resize();
  update(0, 8, true);
  renderer.compile(scene, camera);
  render();
  renderer.shadowMap.autoUpdate = false;
  return {
    resize,
    update,
    render,
    setLook(x, y) {
      entranceLook.set(x, y);
    },
    resetLook() {
      entranceLook.reset();
    },
    lowerResolution() {
      const next = Math.max(1, Math.min(pixelCap, devicePixelRatio || 1) * 0.85);
      if (next >= pixelCap - 0.01) return false;
      pixelCap = next;
      resize();
      return true;
    },
    dispose() {
      disposed = true;
      colorTarget.dispose();
      maskTarget.dispose();
      rayTarget.dispose();
      renderer.dispose();
    },
  };
}

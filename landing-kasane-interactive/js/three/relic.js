import { createPetalMaterial } from "./petal-material.js";

/* The two small relic scenes, from the same Blender file: "world" is the jade talisman on a mossy plinth
   (01 · The world), "seal" is the broken memory seal whose shards come together (05 · The end).
   render(time, progress) turns the talisman with the scroll, or spreads the seal's shards by 1 - progress.
   Carried over from the original, formatted and wired as a module. */
export function createRelic(canvas, kind, { images, geometry: models }) {
  const data = models.relics,
    botany = models.botany,
    small = innerWidth <= 760;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(0.2, 1.1, 7.7);
  camera.lookAt(0, 0.02, 0);
  const envCanvas = document.createElement("canvas");
  envCanvas.width = 512;
  envCanvas.height = 256;
  const ctx = envCanvas.getContext("2d"),
    gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#aac4b5");
  gradient.addColorStop(0.45, "#30483b");
  gradient.addColorStop(1, "#131d16");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#f6ddad";
  ctx.fillRect(35, 20, 72, 100);
  ctx.fillStyle = "#a7cbbd";
  ctx.fillRect(335, 45, 95, 84);
  const et = new THREE.CanvasTexture(envCanvas);
  et.mapping = THREE.EquirectangularReflectionMapping;
  et.encoding = THREE.sRGBEncoding;
  const pm = new THREE.PMREMGenerator(renderer),
    environment = pm.fromEquirectangular(et);
  scene.environment = environment.texture;
  et.dispose();
  pm.dispose();
  const textures = [],
    materials = {},
    maps = {};
  function tex(name, quadrant) {
    const t = new THREE.Texture(images[name]);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (quadrant) {
      t.repeat.set(0.485, 0.485);
      t.offset.set(quadrant[0] + 0.0075, quadrant[1] + 0.0075);
    }
    textures.push(t);
    return t;
  }
  maps.obsidian = tex("RELIC_ATLAS", [0, 0.5]);
  maps.jade = tex("RELIC_ATLAS", [0.5, 0.5]);
  maps.stone = tex("RELIC_ATLAS", [0, 0]);
  maps.bronze = tex("RELIC_ATLAS", [0.5, 0]);
  maps.moss = tex("VELVET");
  maps.bark = tex("BARK");
  const config = {
    obsidian: ["#a6b9ac", 0.49, 0.13, 0.0009],
    jade: ["#829589", 0.31, 0.12, 0.0004],
    stone: ["#5b7066", 0.89, 0.02, 0.006],
    bronze: ["#d8b57f", 0.36, 0.78, 0.0007],
    moss: ["#62773c", 0.96, 0, 0.025],
    bark: ["#77634c", 0.89, 0, 0.005],
  };
  for (const [name, [color, roughness, metalness, bumpScale]] of Object.entries(config))
    materials[name] = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      map: maps[name],
      bumpMap: maps[name],
      bumpScale,
      roughness,
      metalness,
      envMapIntensity: name === "jade" ? 0.65 : name === "obsidian" ? 0.25 : 0.45,
    });
  materials.gold = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ad8746").convertSRGBToLinear(),
    roughness: 0.29,
    metalness: 0.78,
    envMapIntensity: 1.25,
    emissive: "#806024",
    emissiveIntensity: 0.16,
  });
  materials.cord = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#071411").convertSRGBToLinear(),
    roughness: 1,
    envMapIntensity: 0,
  });
  materials.bud = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#a86f79").convertSRGBToLinear(),
    roughness: 0.85,
  });
  const root = new THREE.Group(),
    groups = {};
  scene.add(root);
  function numbers(value) {
    if (value?.words) {
      const w = new Uint32Array(value.words);
      return value.type === "I" ? w : new Float32Array(w.buffer);
    }
    if (!value?.bytes) return value;
    const raw = atob(value.bytes),
      buf = new ArrayBuffer(raw.length),
      bytes = new Uint8Array(buf);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return value.type === "I" ? new Uint32Array(buf) : new Float32Array(buf);
  }
  function geo(m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(numbers(m.position), 3));
    if (m.normal) g.setAttribute("normal", new THREE.Float32BufferAttribute(numbers(m.normal), 3));
    if (m.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(numbers(m.uv), 2));
    if (m.color) g.setAttribute("color", new THREE.Float32BufferAttribute(numbers(m.color), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(numbers(m.index)), 1));
    if (!m.normal) g.computeVertexNormals();
    return g;
  }
  for (const m of data.meshes.filter((m) => m.scene === kind)) {
    const group = groups[m.group] || (groups[m.group] = new THREE.Group());
    if (!group.parent) root.add(group);
    const mesh = new THREE.Mesh(geo(m), materials[m.material]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const petalTex = tex("PETAL"),
    flowerMat = new THREE.MeshStandardMaterial({
      map: petalTex,
      color: new THREE.Color("#eee0d5").convertSRGBToLinear(),
      roughness: 0.68,
      side: THREE.DoubleSide,
      alphaTest: 0.2,
      vertexColors: true,
    }),
    petalMat = createPetalMaterial(petalTex),
    dummy = new THREE.Object3D();
  const flowerData = data.flowers[kind],
    flowers = new THREE.InstancedMesh(geo(botany.medium), flowerMat, flowerData.length);
  root.add(flowers);
  flowers.castShadow = true;
  flowers.receiveShadow = true;
  flowerData.forEach((p, i) => {
    dummy.position.set(p[0], p[1], p[2] + 0.04);
    dummy.rotation.set(p[3], p[4], p[5]);
    dummy.scale.setScalar(p[6] * 0.76);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
  });
  flowers.instanceMatrix.needsUpdate = true;
  const petalGeometry = geo(botany.petal);
  petalGeometry.translate(0, -0.6, -0.12);
  const restingData = data.petals[kind],
    resting = new THREE.InstancedMesh(petalGeometry, petalMat, restingData.length);
  root.add(resting);
  resting.receiveShadow = true;
  restingData.forEach((p, i) => {
    dummy.position.set(p[0], p[1] + 0.009, p[2]);
    dummy.rotation.set(-Math.PI / 2, 0, p[3]);
    dummy.scale.setScalar(p[4]);
    dummy.updateMatrix();
    resting.setMatrixAt(i, dummy.matrix);
  });
  resting.instanceMatrix.needsUpdate = true;
  const drifting = new THREE.InstancedMesh(petalGeometry, petalMat, small ? 3 : 5);
  drifting.frustumCulled = false;
  root.add(drifting);
  const key = new THREE.DirectionalLight("#ffe1ab", 3.15);
  key.position.set(-3, 4, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -3;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  scene.add(key);
  const rim = new THREE.DirectionalLight("#8aa99a", 0.8);
  rim.position.set(3, 2, -2);
  scene.add(rim, new THREE.HemisphereLight("#adbea9", "#07110d", 0.28));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShadowMaterial({ opacity: 0.08 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.9;
  floor.receiveShadow = true;
  root.add(floor);
  let heart = null;
  if (kind === "seal") {
    heart = new THREE.Group();
    heart.position.set(0, 0.47, 0.07);
    root.add(heart);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.108),
      new THREE.MeshStandardMaterial({
        color: "#e2eac0",
        emissive: "#b5d990",
        emissiveIntensity: 0.8,
        metalness: 0.2,
        roughness: 0.3,
      }),
    );
    heart.add(crystal);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.185)),
      new THREE.LineBasicMaterial({ color: "#dbe8bb", transparent: true, opacity: 0.8 }),
    );
    heart.add(wire);
    const crossed = wire.clone();
    crossed.rotation.z = Math.PI / 4;
    crossed.scale.setScalar(0.83);
    heart.add(crossed);
    const gl = new THREE.PointLight("#cee8ae", 1.8, 2.5);
    gl.position.z = 0.3;
    heart.add(gl);
  }
  const shifts = {
    "shard-top": [0, 0.3, -0.14],
    "shard-left": [-0.32, 0.08, 0.15],
    "shard-left-low": [-0.3, -0.04, 0.12],
    "shard-right": [0.32, 0.04, -0.1],
    "shard-bottom": [0.04, -0.1, 0.12],
  };
  let px = 0,
    py = 0,
    rx = 0,
    ry = 0,
    frame = 0;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
    const w = canvas.clientWidth || 400,
      h = canvas.clientHeight || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function render(time, progress, reduced, dt = 0.016) {
    const a = 1 - Math.exp(-Math.min(0.05, dt) * 6);
    rx += (px - rx) * a;
    ry += (py - ry) * a;
    root.rotation.y = reduced ? -0.3 : -0.3 + rx * 0.13;
    root.scale.x = kind === "seal" ? 1.16 : 1;
    root.rotation.x = reduced ? 0 : ry * 0.04;
    if (kind === "world") {
      groups["jade-body"].scale.setScalar(0.86);
      groups["jade-body"].position.y = -0.11;
      groups["jade-body"].rotation.y = reduced ? -0.1 : -0.1 + rx * 0.18 + (progress - 0.5) * 0.18;
      groups["jade-body"].position.y = -0.11 + (reduced ? 0 : Math.sin(time * 0.65) * 0.025);
    } else {
      for (const [name, shift] of Object.entries(shifts)) {
        const g = groups[name],
          spread = 1 - progress;
        g.position.set(
          shift[0] * spread,
          shift[1] * spread + (reduced ? 0 : Math.sin(time * 0.6 + shift[0]) * 0.025),
          shift[2] * spread,
        );
        g.rotation.y =
          (name === "shard-top" ? -0.32 : name === "shard-bottom" ? -0.18 : -0.23) +
          (reduced ? 0 : spread * shift[0] * 0.35);
      }
      heart.rotation.y = reduced ? 0 : time * 0.2;
    }
    for (let i = 0; i < drifting.count; i++) {
      const t = reduced ? 8 : time,
        seed = (i * 0.61803398875) % 1,
        angle = t * (0.7 + seed) + i;
      dummy.position.set(
        Math.sin(i * 8.7) * 1.55 + Math.sin(angle) * 0.17,
        1.7 - ((t * (0.15 + seed * 0.08) + seed * 3.25) % 3.25),
        Math.cos(i * 3.2) * 0.55 + 0.2,
      );
      dummy.rotation.set(angle, i + Math.sin(t * 0.45 + i) * 0.6, angle * 0.37);
      dummy.scale.setScalar(0.075 + seed * 0.065);
      dummy.updateMatrix();
      drifting.setMatrixAt(i, dummy.matrix);
    }
    drifting.instanceMatrix.needsUpdate = true;
    renderer.shadowMap.needsUpdate = frame % 3 === 0 || reduced;
    renderer.render(scene, camera);
    frame++;
  }
  resize();
  render(0, 1, true);
  return {
    resize,
    render,
    setPointer(x, y) {
      px = x;
      py = y;
    },
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      Object.values(materials).forEach((m) => m.dispose());
      flowerMat.dispose();
      petalMat.dispose();
      textures.forEach((t) => t.dispose());
      environment.dispose();
      renderer.dispose();
    },
  };
}

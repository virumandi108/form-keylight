import { createPetalMaterial } from "./petal-material.js";

/* Every plant in the passage: sakura and pine trees, blossoms, needles, ferns, grass and shrubs.
   Thousands of copies share a few meshes through InstancedMesh, and one wind() shader patch bends
   them all with the same breeze. Carried over from the original, formatted and wired as a module.
   (Original note: sculpted botanical geometry; every foreground leaf, blossom and needle lives in world space.) */
export function createVegetation(scene, texture, compact, groundHeight, models) {
  const masters = models.vegetation,
    botany = models.botany,
    time = { value: 8 },
    gust = { value: 1 }, // V3: how hard the wind bends the plants, raised by the storm (1 = as before)
    dummy = new THREE.Object3D(),
    objects = [],
    stats = { trees: 0, blossoms: 0, needleClusters: 0, groundPlants: 0, triangles: 0 };
  let seed = 58731;
  const rnd = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    },
    range = (a, b) => a + rnd() * (b - a);
  const windCode = `uniform float groveTime;uniform float groveGust;\n`;
  const deformation = `vec4 groveWorld=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ngroveWorld=instanceMatrix*groveWorld;\n#endif\ngroveWorld=modelMatrix*groveWorld;float groveHeight=max(0.,groveWorld.y+3.);float bend=pow(min(groveHeight/18.,1.),2.);groveWorld.x+=sin(groveTime*.38+groveWorld.z*.08)*bend*.13*groveGust;groveWorld.z+=sin(groveTime*.29+groveWorld.x*.11)*bend*.085*groveGust;GROVE_FLUTTER\nvec4 mvPosition=viewMatrix*groveWorld;gl_Position=projectionMatrix*mvPosition;`;
  function wind(material, flutter = 0) {
    const prior = material.onBeforeCompile;
    material.onBeforeCompile = (s) => {
      if (prior) prior(s);
      s.uniforms.groveTime = time;
      s.uniforms.groveGust = gust;
      s.vertexShader = windCode + s.vertexShader;
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        deformation.replace(
          "GROVE_FLUTTER",
          flutter
            ? `groveWorld.x+=sin(groveTime*${(1.6 + flutter).toFixed(2)}+groveWorld.x*2.1+groveWorld.z*.8)*${(flutter * 0.018).toFixed(4)}*length(position);groveWorld.z+=cos(groveTime*1.9+groveWorld.z*2.4)*${(flutter * 0.013).toFixed(4)}*length(position);`
            : "",
        ),
      );
    };
    material.customProgramCacheKey = () => `grove-${flutter}-${material.type}`;
    return material;
  }
  const bark = texture("BARK");
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
  const bump = bark.clone();
  bump.encoding = THREE.LinearEncoding;
  bump.needsUpdate = true;
  const woodMat = wind(
    new THREE.MeshStandardMaterial({
      map: bark,
      bumpMap: bump,
      bumpScale: 0.075,
      roughness: 0.96,
      color: "#958a74",
    }),
  );
  const bloomMat = wind(createPetalMaterial(texture("PETAL"), true), 0.6);
  const needleMat = wind(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }),
    0.6,
  );
  const leafMap = texture("LEAF"),
    leafBump = leafMap.clone();
  leafBump.encoding = THREE.LinearEncoding;
  leafBump.needsUpdate = true;
  const leafMat = wind(
    new THREE.MeshStandardMaterial({
      map: leafMap,
      bumpMap: leafBump,
      bumpScale: 0.013,
      vertexColors: true,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    1.4,
  );
  const fernMat = wind(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }),
    1.4,
  );
  const grassMat = wind(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
    2.1,
  );
  function geometry(data) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(data.position, 3));
    if (data.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(data.uv, 2));
    if (data.color) g.setAttribute("color", new THREE.Float32BufferAttribute(data.color, 3));
    if (data.index) g.setIndex(data.index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  function batch(g, mat, poses, label, casts = false, grouped = false) {
    if (!poses.length) return;
    if (!grouped && poses.length > 350) {
      const cells = new Map();
      for (const p of poses) {
        const key = Math.floor(p.p[0] / 10) + "," + Math.floor(p.p[1] / 8) + "," + Math.floor(p.p[2] / 10);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(p);
      }
      for (const list of cells.values()) batch(g, mat, list, label, casts, true);
      return;
    }
    const mesh = new THREE.InstancedMesh(g, mat, poses.length);
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i];
      dummy.position.set(...p.p);
      dummy.rotation.set(...(p.r || [0, 0, 0]));
      const sz = p.s || 1;
      if (Array.isArray(sz)) dummy.scale.set(...sz);
      else dummy.scale.setScalar(sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (mat === bloomMat) mesh.setColorAt(i, new THREE.Color(...(p.c || [1, 1, 1])));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.userData.grove = true;
    mesh.userData.groveFlutter =
      mat === woodMat ? 0 : mat === bloomMat ? 0.6 : mat === needleMat ? 0.6 : mat === grassMat ? 2.1 : 1.4;
    mesh.userData.groveCast = casts;
    mesh.name = label;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const bounds = new THREE.Box3();
    let extent = 0;
    for (const p of poses) {
      bounds.expandByPoint(new THREE.Vector3(...p.p));
      const scale = p.s || 1;
      extent = Math.max(extent, Array.isArray(scale) ? Math.max(...scale) : scale);
    }
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    sphere.radius += (g.boundingSphere.radius + g.boundingSphere.center.length()) * extent + 0.35;
    mesh.userData.groveSphere = sphere;
    mesh.userData.groveHigh = g;
    scene.add(mesh);
    objects.push(mesh);
    stats.triangles += ((g.index ? g.index.count : g.attributes.position.count) / 3) * poses.length;
    return mesh;
  }
  function vertex(d, p, c) {
    d.position.push(...p);
    d.color.push(...c);
    return d.position.length / 3 - 1;
  }
  function tri(d, a, b, c) {
    d.index.push(a, b, c);
  }
  function lowerDetail(g, indices) {
    const low = new THREE.BufferGeometry();
    for (const [key, attribute] of Object.entries(g.attributes)) low.setAttribute(key, attribute);
    low.setIndex(indices);
    low.boundingSphere = g.boundingSphere.clone();
    g.userData.lod = low;
    return g;
  }
  const flowerGeo = geometry(botany.high);
  flowerGeo.userData.medium = geometry(botany.medium);
  flowerGeo.userData.lod = geometry(botany.low);
  flowerGeo.userData.botanical = true;
  const needles = { position: [], color: [], index: [], lowIndex: [] };
  // Branched shoots carry short fascicles; irregular spacing avoids comb-like crowns.
  function stem(data, a, b, r, color) {
    const d = new THREE.Vector3().subVectors(b, a),
      g = new THREE.CylinderGeometry(r * 0.45, r, d.length(), 5, 1);
    g.applyMatrix4(
      new THREE.Matrix4().makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
      ),
    );
    g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    const base = data.position.length / 3;
    for (let i = 0; i < g.attributes.position.count; i++)
      vertex(
        data,
        [g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)],
        color,
      );
    data.index.push(...Array.from(g.index.array, (i) => i + base));
    g.dispose();
  }
  stem(needles, new THREE.Vector3(-0.65, 0, 0), new THREE.Vector3(0.68, 0.07, 0), 0.017, [0.046, 0.031, 0.016]);
  for (let shoot = 0; shoot < 12; shoot++) {
    const a = shoot * 2.399,
      root = new THREE.Vector3(-0.57 + shoot * 0.103, 0, 0),
      end = root.clone().add(new THREE.Vector3(0.2, Math.sin(a) * 0.22 + 0.05, Math.cos(a) * 0.29));
    stem(needles, root, end, 0.009, [0.035, 0.035, 0.012]);
    for (let f = 0; f < 4; f++) {
      const origin = root.clone().lerp(end, 0.18 + f * 0.25);
      for (let pair = 0; pair < 4; pair++) {
        const angle = a + pair * 1.571 + range(-0.35, 0.35),
          d = new THREE.Vector3(range(0.22, 0.55), Math.sin(angle) * 0.8 + 0.25, Math.cos(angle) * 0.8).normalize(),
          len = range(0.24, 0.39),
          side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(0.014);
        const tip = origin.clone().addScaledVector(d, len),
          shade = 0.54 + f * 0.12,
          c = [0.008 * shade, 0.043 * shade, 0.014 * shade],
          base = needles.position.length / 3;
        vertex(needles, origin.clone().add(side).toArray(), c);
        vertex(needles, origin.clone().sub(side).toArray(), c);
        vertex(
          needles,
          origin
            .clone()
            .add(new THREE.Vector3(0, 0.016, 0))
            .toArray(),
          c,
        );
        vertex(needles, tip.toArray(), [c[0] * 1.7, c[1] * 1.4, c[2] * 1.2]);
        needles.lowIndex.push(base, base + 1, base + 3);
        tri(needles, base, base + 1, base + 3);
        tri(needles, base + 1, base + 2, base + 3);
        tri(needles, base + 2, base, base + 3);
      }
    }
  }
  const needleGeo = lowerDetail(geometry(needles), needles.lowIndex),
    treePoses = {
      sakura: [
        { p: [-9, -2.5, 11], s: 1.15, r: [0, 0.7, -0.06] },
        { p: [10, -1.1, 7], s: 1.13, r: [0, -1.8, 0.07] },
        { p: [-10, 0, -9], s: 0.88, r: [0, 2.2, 0] },
        { p: [11, 0, -13], s: 0.9, r: [0, 1.1, 0] },
        { p: [-13, 0, -27], s: 0.78, r: [0, 0.2, 0] },
        { p: [14, 0, -34], s: 0.78, r: [0, 2.9, 0] },
      ],
      pine: [
        { p: [7.8, 0, -20], s: 1.15, r: [0, 1.3, 0.025] },
        { p: [-13, 0.1, -13], s: 0.86, r: [0, 2.7, 0] },
        { p: [12, 0.1, -52], s: 1, r: [0, 1.1, 0] },
        { p: [-11, 0, -54], s: 0.8, r: [0, -1.8, 0] },
      ],
    };
  function worldPoint(t, p) {
    dummy.position.set(...t.p);
    dummy.rotation.set(...t.r);
    dummy.scale.setScalar(t.s);
    dummy.updateMatrix();
    return new THREE.Vector3(...p).applyMatrix4(dummy.matrix);
  }
  const blossomPoses = [],
    needlePoses = [],
    blossomStems = [],
    buds = [],
    sakuraLeaves = [];
  const frontAxis = new THREE.Vector3(0, 0, 1),
    upAxis = new THREE.Vector3(0, 1, 0),
    q = new THREE.Quaternion(),
    euler = new THREE.Euler();
  for (const kind of ["sakura", "pine"]) {
    const m = masters[kind],
      poses = treePoses[kind];
    poses.forEach((t) => (t.p[1] = groundHeight(t.p[0], t.p[2])));
    batch(geometry(m), woodMat, poses, kind + " trunks, roots and branches", true);
    stats.trees += poses.length;
    poses.forEach((tree, ti) => {
      for (let i = 0; i < m.tips.length; i++) {
        if (rnd() > (kind === "sakura" ? (compact ? 0.52 : 0.7) : compact ? 0.44 : 0.7) * (ti < 2 ? 1 : 0.66)) continue;
        const p = worldPoint(tree, m.tips[i]);
        if (kind === "pine") {
          for (let j = 0; j < 4; j++) {
            needlePoses.push({
              p: [
                p.x + range(-0.44, 0.44) * tree.s,
                p.y + range(-0.22, 0.33) * tree.s,
                p.z + range(-0.44, 0.44) * tree.s,
              ],
              r: [
                range(-0.22, 0.22),
                -Math.atan2(p.z - tree.p[2], p.x - tree.p[0]) + range(-0.55, 0.55),
                range(-0.18, 0.18),
              ],
              s: range(0.48, 1.23) * tree.s,
            });
          }
          continue;
        }
        // Flowering spurs are attached to exported woody tips. All orientations stay in world space.
        const count = 1 + Math.floor(rnd() * 3),
          phase = range(0, 6.28);
        for (let j = 0; j < count; j++) {
          const a = phase + j * 2.399,
            dir = new THREE.Vector3(Math.cos(a) * 0.75, range(-0.3, 0.65), Math.sin(a) * 0.75 + 0.05).normalize();
          const reach = range(0.2, 0.48) * tree.s,
            center = p.clone().addScaledVector(dir, reach);
          const normal = dir
            .clone()
            .add(new THREE.Vector3(range(-0.3, 0.3), range(-0.1, 0.35), range(-0.2, 0.2)))
            .normalize();
          q.setFromUnitVectors(frontAxis, normal);
          q.multiply(new THREE.Quaternion().setFromAxisAngle(frontAxis, range(0, 6.28)));
          euler.setFromQuaternion(q);
          const size = range(0.11, 0.19) * tree.s * (ti < 2 ? 1 : 0.83);
          const blush = rnd();
          blossomPoses.push({
            p: center.toArray(),
            r: euler.toArray().slice(0, 3),
            s: size,
            c: blush < 0.2 ? [0.85, 0.56, 0.61] : blush < 0.52 ? [1, 0.79, 0.76] : [1, 0.97, 0.91],
          });
          q.setFromUnitVectors(upAxis, dir);
          euler.setFromQuaternion(q);
          blossomStems.push({
            p: p.clone().lerp(center, 0.5).toArray(),
            r: euler.toArray().slice(0, 3),
            s: [0.006 * tree.s, reach, 0.006 * tree.s],
          });
          if (j === 0 && i % 2 === 0) {
            buds.push({
              p: p
                .clone()
                .addScaledVector(dir, reach * 0.7)
                .add(new THREE.Vector3(0.04, 0.08, 0.02))
                .toArray(),
              r: [0.3, a, 0.2],
              s: [size * 0.28, size * 0.42, size * 0.28],
            });
            sakuraLeaves.push({ p: p.toArray(), r: [range(-0.8, 0.8), a, range(-1.5, 1.5)], s: size * 2.3 });
          }
        }
      }
    });
  }
  batch(flowerGeo, bloomMat, blossomPoses, "Cupped sakura flowers with golden stamens", true);
  const pedicelMat = wind(new THREE.MeshStandardMaterial({ color: "#61392e", roughness: 0.8 }), 0.6);
  const pedicelGeo = new THREE.CylinderGeometry(0.45, 1, 1, 5, 5),
    pedicelP = pedicelGeo.attributes.position;
  for (let i = 0; i < pedicelP.count; i++) {
    const y = pedicelP.getY(i) + 0.5;
    pedicelP.setX(i, pedicelP.getX(i) + 4 * Math.sin(y * Math.PI));
  }
  pedicelGeo.computeVertexNormals();
  batch(pedicelGeo, pedicelMat, blossomStems, "Attached sakura flower pedicels");
  batch(
    new THREE.SphereGeometry(1, 8, 5),
    wind(new THREE.MeshStandardMaterial({ color: "#b96077", roughness: 0.66 }), 0.6),
    buds,
    "Unopened sakura buds",
    true,
  );
  batch(needleGeo, needleMat, needlePoses, "Japanese pine needle fascicles", true);
  stats.blossoms = blossomPoses.length;
  stats.needleClusters = needlePoses.length;
  // Lanceolate leaves, cupped and ridged: botanical surfaces, never camera-facing cards.
  const leaves = { position: [], color: [], index: [], uv: [] };
  for (let j = 0; j <= 10; j++) {
    let t = j / 10,
      w = Math.sin(t * Math.PI) * (0.25 + 0.018 * Math.sin(t * 70));
    for (let k = 0; k <= 4; k++) {
      const side = k / 2 - 1;
      vertex(
        leaves,
        [
          side * w,
          t,
          0.21 * Math.sin(t * Math.PI) + 0.13 * Math.abs(side) * Math.sin(t * Math.PI) + 0.045 * Math.sin(t * 6) * side,
        ],
        [0.65 + 0.18 * t, 0.72 + 0.15 * t, 0.6 + 0.12 * t],
      );
      leaves.uv.push(k / 4, t);
    }
  }
  for (let j = 0; j < 10; j++)
    for (let k = 0; k < 4; k++) {
      let i = j * 5 + k;
      tri(leaves, i, i + 5, i + 1);
      tri(leaves, i + 1, i + 5, i + 6);
    }
  const leafGeo = geometry(leaves),
    leafLow = [];
  const outline = [2, 15, 35, 52, 39, 19];
  for (let i = 0; i < 6; i++) leafLow.push(27, outline[i], outline[(i + 1) % 6]);
  lowerDetail(leafGeo, leafLow);
  const youngLeafBase = new THREE.MeshStandardMaterial({
    map: leafMap,
    bumpMap: leafBump,
    bumpScale: 0.012,
    roughness: 0.5,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  youngLeafBase.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\nfloat leafLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=vec3(.24,.17,.034)+vec3(.9,.55,.09)*leafLuma*2.;",
    );
  };
  const youngLeafMat = wind(youngLeafBase, 1.4);
  batch(leafGeo, youngLeafMat, sakuraLeaves, "Young bronze-green leaves along flowering spurs", true);
  const shrubPoses = [],
    shrubStems = [],
    grassPoses = [],
    flowers = [],
    mossPoses = [];
  const groundY = (z, x = 5) => groundHeight(x, z);
  for (let i = 0; i < (compact ? 50 : 92); i++) {
    const side = i % 2 ? 1 : -1,
      z = i > (compact ? 44 : 79) ? range(20, 34) : range(-49, 18),
      x = side * range(3.9, 12),
      y = groundY(z, x) + range(0.35, 0.7),
      size = range(0.6, 1.3);
    shrubStems.push({ p: [x, groundY(z, x), z], s: [size * 0.11, size * 1.4, size * 0.11] });
    for (let j = 0; j < (compact ? 45 : 80); j++) {
      const a = range(0, 6.28),
        v = range(-0.85, 0.85),
        r = Math.sqrt(1 - v * v),
        pos = [x + Math.cos(a) * r * size, y + (v + 0.5) * size * 0.65, z + Math.sin(a) * r * size];
      shrubPoses.push({ p: pos, r: [range(-1.2, 1.2), a, range(-1.6, 1.6)], s: range(0.17, 0.33) });
    }
  }
  batch(leafGeo, leafMat, shrubPoses, "Dimensional shrubs and understory leaves", true);
  const bush = { position: [], uv: [], index: [] };
  function twig(a, b, r) {
    const dir = new THREE.Vector3().subVectors(b, a),
      g = new THREE.CylinderGeometry(r * 0.35, r, dir.length(), 6, 3),
      q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    const base = bush.position.length / 3;
    bush.position.push(...g.attributes.position.array);
    bush.uv.push(...g.attributes.uv.array);
    bush.index.push(...Array.from(g.index.array, (i) => i + base));
  }
  for (let k = 0; k < 11; k++) {
    const a = k * 2.399;
    const mid = new THREE.Vector3(Math.cos(a) * 0.23, 0.42, Math.sin(a) * 0.23),
      tip = new THREE.Vector3(Math.cos(a) * 0.65, 0.65 + (k % 3) * 0.13, Math.sin(a) * 0.65);
    twig(new THREE.Vector3(0, 0, 0), mid, 0.03);
    twig(mid, tip, 0.02);
  }
  for (const p of shrubStems) p.s = [p.s[0] / 0.11, p.s[1] / 1.4, p.s[2] / 0.11];
  batch(geometry(bush), woodMat, shrubStems, "Branching woody shrub skeletons");

  const blades = { position: [], color: [], index: [] };
  for (let n = 0; n < 7; n++) {
    const a = n * 2.4,
      l = range(0.4, 1.05),
      b = blades.position.length / 3;
    for (let j = 0; j < 5; j++) {
      const t = j / 4;
      for (let side of [-1, 1])
        vertex(
          blades,
          [
            Math.cos(a) * t * t * 0.35 + Math.sin(a) * side * 0.025 * (1 - t),
            t * l,
            Math.sin(a) * t * t * 0.35 + Math.cos(a) * side * 0.025 * (1 - t),
          ],
          [0.028 + 0.05 * t, 0.061 + 0.09 * t, 0.01 + 0.019 * t],
        );
    }
    for (let j = 0; j < 4; j++) {
      let k = b + j * 2;
      tri(blades, k, k + 2, k + 1);
      tri(blades, k + 1, k + 2, k + 3);
    }
  }
  const bladeGeo = geometry(blades);
  for (let i = 0; i < (compact ? 900 : 2100); i++) {
    const z = i > (compact ? 749 : 1799) ? range(20, 34) : range(-49, 20),
      x = (i % 2 ? -1 : 1) * range(3.15, 14);
    grassPoses.push({ p: [x, groundY(z, x) - 0.015, z], r: [0, range(0, 6.28), 0], s: range(0.35, 0.85) });
  }
  batch(bladeGeo, grassMat, grassPoses, "Layered grass tussocks");
  // Ferns: each frond is a curved stem bearing individual narrow pinnate leaflets.
  const fern = { position: [], color: [], index: [] };
  for (let frond = 0; frond < 7; frond++) {
    const a = frond * 2.399,
      len = range(0.7, 1.15);
    for (let seg = 0; seg < 12; seg++) {
      const t = seg / 12,
        u = (seg + 1) / 12;
      stem(
        fern,
        new THREE.Vector3(Math.cos(a) * t * len, 0.75 * Math.sin(t * 2.2) * len, Math.sin(a) * t * len),
        new THREE.Vector3(Math.cos(a) * u * len, 0.75 * Math.sin(u * 2.2) * len, Math.sin(a) * u * len),
        0.009 * (1 - t) + 0.003,
        [0.029, 0.064, 0.013],
      );
    }
    for (let j = 1; j <= 11; j++) {
      const t = j / 12;
      for (let side of [-1, 1]) {
        const center = new THREE.Vector3(Math.cos(a) * t * len, 0.75 * Math.sin(t * 2.2) * len, Math.sin(a) * t * len),
          w = Math.sin(t * Math.PI) * 0.22;
        const tip = center
          .clone()
          .add(new THREE.Vector3(Math.cos(a + side * 0.85) * w, 0.025, Math.sin(a + side * 0.85) * w));
        const n = fern.position.length / 3;
        const cross = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.034);
        vertex(fern, center.toArray(), [0.016, 0.06, 0.008]);
        vertex(fern, center.clone().lerp(tip, 0.5).add(cross).toArray(), [0.039, 0.12, 0.018]);
        vertex(fern, tip.toArray(), [0.075, 0.18, 0.03]);
        vertex(
          fern,
          center
            .clone()
            .lerp(tip, 0.5)
            .sub(cross)
            .add(new THREE.Vector3(0, 0.025, 0))
            .toArray(),
          [0.026, 0.09, 0.013],
        );
        tri(fern, n, n + 1, n + 2);
        tri(fern, n, n + 2, n + 3);
      }
    }
  }
  const fernPoses = [];
  for (let i = 0; i < (compact ? 110 : 210); i++) {
    let z = i > (compact ? 84 : 164) ? range(20, 34) : range(-46, 18),
      x = (i % 2 ? -1 : 1) * range(3.1, 9.8);
    fernPoses.push({
      p: [x, groundY(z, x) - 0.04, z],
      r: [0, range(0, 6.28), range(-0.12, 0.12)],
      s: range(0.65, 1.6),
    });
  }
  batch(geometry(fern), fernMat, fernPoses, "Curved pinnate fern fronds");
  const flowerStems = [];
  for (let i = 0; i < (compact ? 100 : 230); i++) {
    const z = range(-40, 18),
      x = (i % 2 ? -1 : 1) * range(3.2, 7.8),
      y = groundY(z, x),
      h = range(0.18, 0.48);
    flowerStems.push({ p: [x, y + h / 2 - 0.025, z], s: [0.008, h, 0.008] });
    flowers.push({
      p: [x, y + h - 0.025, z],
      r: [-Math.PI / 2 + range(-0.4, 0.4), 0, range(0, 6.28)],
      s: range(0.055, 0.1),
    });
  }
  batch(flowerGeo, bloomMat, flowers, "Wildflowers among the moss");
  batch(
    new THREE.CylinderGeometry(0.65, 1, 1, 5, 2),
    new THREE.MeshStandardMaterial({ color: "#28371b", roughness: 1 }),
    flowerStems,
    "Wildflower stems",
  );
  const mossGeo = new THREE.IcosahedronGeometry(1, 2),
    moss = texture("VELVET");
  moss.wrapS = moss.wrapT = THREE.RepeatWrapping;
  const mossMat = new THREE.MeshStandardMaterial({ map: moss, color: "#718a60", roughness: 1 });
  for (let i = 0; i < (compact ? 120 : 240); i++) {
    const z = range(-45, 19),
      x = (i % 2 ? -1 : 1) * range(2.9, 8);
    mossPoses.push({
      p: [x, groundY(z, x) - 0.015, z],
      r: [0, range(0, 6.28), 0],
      s: [range(0.15, 0.45), range(0.05, 0.17), range(0.15, 0.4)],
    });
  }
  batch(mossGeo, mossMat, mossPoses, "Raised moss cushions");
  stats.groundPlants = shrubPoses.length + grassPoses.length + fernPoses.length + flowers.length + mossPoses.length;
  const frustum = new THREE.Frustum(),
    viewProjection = new THREE.Matrix4();
  return {
    update(t, g = 1) {
      time.value = t;
      gust.value = g;
    },
    cull(camera) {
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(viewProjection);
      for (const mesh of objects) {
        const sphere = mesh.userData.groveSphere,
          high = mesh.userData.groveHigh;
        mesh.visible = frustum.intersectsSphere(sphere);
        const distance = sphere.center.distanceTo(camera.position) - sphere.radius;
        mesh.geometry = high.userData.botanical
          ? distance > 17
            ? high.userData.lod
            : distance > 7
              ? high.userData.medium
              : high
          : high.userData.lod && distance > 18
            ? high.userData.lod
            : high;
      }
    },
    stats,
    maskMaterial(mesh) {
      const m = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, fog: false });
      return wind(m, mesh.userData.groveFlutter || 0);
    },
  };
}

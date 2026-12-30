/* The pump gallery, wet service deck and moving foundry machinery. */
window.buildFoundryHall = function (T, scene, gallery, deck) {
  const tau = Math.PI * 2;
  let seed = 37;
  const random = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  function painted(w, h, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext("2d"), w, h);
    const tex = new T.CanvasTexture(canvas);
    tex.encoding = T.sRGBEncoding;
    return tex;
  }
  const grain = painted(128, 128, (c, w, h) => {
    c.fillStyle = "#c7c1ae";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 3400; i++) {
      c.fillStyle =
        random() > 0.5 ? "rgba(255,247,215,.16)" : "rgba(43,27,17,.15)";
      c.fillRect(random() * w, random() * h, random() * 6 + 0.5, 1);
    }
  });
  const metal = (color, shine = 40) =>
    new T.MeshPhongMaterial({
      color,
      map: grain,
      shininess: shine,
      specular: 0xddb98a,
    });
  const iron = metal(0x303d3b),
    brass = metal(0xbb8142, 55),
    dark = metal(0x392b24),
    aqua = metal(0x347477);
  const lampMat = new T.MeshBasicMaterial({ color: 0xffc16a });
  const steel = metal(0x718083, 70);
  const geoCache = new Map();
  function solid(group, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function sphere(g, m, x, y, z, rx, ry = rx, rz = rx) {
    if (!geoCache.has("ball"))
      geoCache.set("ball", new T.SphereGeometry(1, 16, 12));
    const s = solid(g, geoCache.get("ball"), m, x, y, z);
    s.scale.set(rx, ry, rz);
    return s;
  }
  function box(g, m, x, y, z, w, h, d) {
    if (!geoCache.has("box")) geoCache.set("box", new T.BoxGeometry(1, 1, 1));
    const o = solid(g, geoCache.get("box"), m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function rod(g, m, from, to, r, top = r, n = 12) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      delta = b.clone().sub(a);
    const geo = new T.CylinderGeometry(top, r, delta.length(), n);
    const o = solid(g, geo, m);
    o.position.copy(a.addScaledVector(delta, 0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    return o;
  }
  function hoop(g, m, x, y, z, r, t) {
    return solid(g, new T.TorusGeometry(r, t, 8, 40), m, x, y, z);
  }
  // Merge rigid pieces by material. The rotors and valve wheels keep independent pivots.
  function batch(g) {
    const sets = new Map();
    for (const o of [...g.children]) {
      if (!o.isMesh) continue;
      if (!sets.has(o.material)) sets.set(o.material, []);
      sets.get(o.material).push(o);
    }
    for (const [material, parts] of sets) {
      if (parts.length < 2) continue;
      const pos = [],
        norm = [],
        uv = [],
        indexes = [];
      for (const part of parts) {
        part.updateMatrix();
        const geo = part.geometry.clone().applyMatrix4(part.matrix);
        const start = pos.length / 3;
        pos.push(...geo.attributes.position.array);
        norm.push(...geo.attributes.normal.array);
        uv.push(...geo.attributes.uv.array);
        if (geo.index) for (const i of geo.index.array) indexes.push(start + i);
        else
          for (let i = 0; i < geo.attributes.position.count; i++)
            indexes.push(start + i);
        g.remove(part);
        geo.dispose();
      }
      const mesh = new T.BufferGeometry();
      mesh.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      mesh.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
      mesh.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      mesh.setIndex(indexes);
      g.add(new T.Mesh(mesh, material));
    }
  }
  function wheel(g, r, m) {
    const hub = new T.Group();
    g.add(hub);
    hoop(hub, m, 0, 0, 0, r, r * 0.096);
    hoop(hub, brass, 0, 0, 0.03, r * 0.77, r * 0.025);
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      rod(hub, m, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], r * 0.064);
    }
    sphere(hub, brass, 0, 0, 0.034, r * 0.23, r * 0.23, r * 0.14);
    batch(hub);
    return hub;
  }
  const lightMap = painted(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.14, "rgba(255,255,255,.73)");
    g.addColorStop(0.45, "rgba(255,255,255,.2)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  function glow(group, color, size, x, y, z, opacity = 0.5) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: lightMap,
        color,
        opacity,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    group.add(s);
    return s;
  }
  const hall = new T.Group();
  scene.add(hall);
  // A curved matte encloses an actual flooded lower hall; the playing deck sits above it.
  gallery.encoding = T.sRGBEncoding;
  const wall = new T.BufferGeometry(),
    pos = [],
    uv = [],
    idx = [],
    steps = 64;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      x = (u - 0.5) * 20.5,
      z = -11.7 + 3.2 * (2 * u - 1) ** 2;
    pos.push(x, -3.4, z, x, 5.3, z);
    uv.push(u, 0, u, 1);
    if (i) {
      const j = i * 2;
      idx.push(j - 2, j, j - 1, j - 1, j, j + 1);
    }
  }
  wall.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  wall.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  wall.setIndex(idx);
  const galleryWall = solid(
    hall,
    wall,
    new T.MeshBasicMaterial({
      map: gallery,
      color: 0xe2d4c3,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  deck.encoding = T.sRGBEncoding;
  deck.wrapS = deck.wrapT = T.RepeatWrapping;
  deck.repeat.set(3.85, 3.3);
  deck.anisotropy = 8;
  const floorMat = new T.MeshPhongMaterial({
    map: deck,
    shininess: 48,
    specular: 0x8d9b98,
  });
  const floor = solid(
    hall,
    new T.PlaneGeometry(27, 23),
    floorMat,
    0,
    -0.018,
    7.7,
  );
  floor.rotation.x = -Math.PI / 2;
  // Thin reflections broken into wet scratches; drawn in world space so they foreshorten with the deck.
  const wet = painted(1024, 384, (c, w, h) => {
    for (const [origin, col] of [
      [0.52, "255,150,62"],
      [0.19, "109,212,222"],
      [0.79, "255,182,83"],
      [0.91, "102,212,222"],
    ]) {
      for (let i = 0; i < 1900; i++) {
        const y = random() * h,
          spread = (0.018 + 0.044 * (1 - y / h)) * w;
        const x =
          origin * w +
          (random() + random() + random() - 1.5) * spread * 2 +
          8 * Math.sin(y * 0.04);
        c.fillStyle = `rgba(${col},${random() * 0.28})`;
        c.fillRect(x, y, 1 + random() * 18, 0.5 + random() * 1.4);
      }
    }
  });
  const sheen = solid(
    hall,
    new T.PlaneGeometry(24, 11),
    new T.MeshBasicMaterial({
      map: wet,
      transparent: true,
      opacity: 0.82,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    0.001,
    1.5,
  );
  sheen.rotation.x = -Math.PI / 2;
  const fittings = new T.Group();
  hall.add(fittings);
  for (let i = -7; i <= 7; i++) {
    const x = i * 1.75,
      z = -3.72;
    rod(fittings, iron, [x, 0, z], [x, 0.78, z], 0.049);
    rod(fittings, brass, [x, 0.62, z], [x, 0.73, z], 0.083);
    box(fittings, dark, x, 0.035, z, 0.28, 0.06, 0.26);
    if (i % 3 === 0) {
      rod(fittings, brass, [x, 0.78, z], [x, 0.87, z], 0.091);
      sphere(fittings, lampMat, x, 0.89, z, 0.069, 0.08, 0.069);
      glow(hall, 0xffa64d, 0.58, x, 0.89, z, 0.46);
    }
  }
  for (const h of [0.36, 0.71])
    rod(
      fittings,
      h > 0.4 ? brass : iron,
      [-13, h, -3.72],
      [13, h, -3.72],
      0.036,
    );

  for (const x of [-12, -8.5, 8.8, 12.0]) {
    rod(fittings, iron, [x, -0.6, -8], [x, 8, -8], 0.26);
    for (let h = 0.4; h < 8; h += 1.3)
      rod(fittings, brass, [x, h, -8], [x, h + 0.1, -8], 0.3);
  }
  batch(fittings);
  const atmosphere = window.buildFoundryAtmosphere(
    T,
    hall,
    gallery,
    galleryWall.material,
  );

  function bell() {
    const root = new T.Group(),
      body = new T.Group();
    root.add(body);
    const profile = [
      [0.08, -0.56],
      [0.22, -0.52],
      [0.23, -0.43],
      [0.48, -0.37],
      [0.5, -0.29],
      [0.39, -0.2],
      [0.37, 0.04],
      [0.31, 0.38],
      [0.2, 0.49],
      [0.08, 0.55],
    ];
    solid(
      body,
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        32,
      ),
      brass,
    );
    for (const [y, r] of [
      [-0.35, 0.5],
      [-0.19, 0.39],
      [0.08, 0.365],
      [0.39, 0.28],
    ]) {
      const ring = hoop(body, dark, 0, y, 0, r, 0.028);
      ring.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      sphere(
        body,
        steel,
        0.455 * Math.cos(a),
        -0.3,
        0.455 * Math.sin(a),
        0.035,
      );
    }
    for (const x of [-0.36, 0.36]) {
      rod(body, iron, [x, -0.12, 0], [x, 0.39, 0], 0.068);
      rod(body, brass, [x, 0.14, 0], [x, 0.3, 0], 0.095);
    }
    for (const [r, z, m] of [
      [0.19, 0.32, dark],
      [0.147, 0.378, brass],
      [0.12, 0.389, aqua],
    ]) {
      const o = rod(body, m, [0, -0.035, z], [0, -0.035, z + 0.052], r, r, 24);
      o.name = "lens";
    }
    glow(body, 0x66fff2, 0.49, 0, -0.035, 0.46, 0.8);
    const rotor = new T.Group();
    rotor.position.y = 0.58;
    body.add(rotor);
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3,
        blade = sphere(
          rotor,
          brass,
          Math.cos(a) * 0.32,
          0,
          Math.sin(a) * 0.32,
          0.32,
          0.035,
          0.1,
        );
      blade.rotation.y = -a;
    }
    sphere(rotor, dark, 0, 0.04, 0, 0.11, 0.06, 0.11);
    batch(rotor);
    batch(body);
    return { root, rotor };
  }
  function reliefValve() {
    const root = new T.Group();
    rod(root, dark, [0, 0, -0.1], [0, 0, 0.11], 0.23, 0.2, 24);
    rod(root, brass, [0, 0, 0], [0, 0, 0.26], 0.1, 0.1, 16);
    const turning = wheel(root, 0.32, metal(0xc44a27));
    turning.position.z = 0.26;
    batch(root);
    return { root, turning };
  }
  return { bell, reliefValve, glow, lightMap, atmosphere, floor, sheen };
};

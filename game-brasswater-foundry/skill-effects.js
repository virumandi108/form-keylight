// Engraved optical instruments, enamel shields and hand-shaped weapon trails.
window.createFoundrySkillEffects = function (T, scene, steam) {
  const turn = 2 * Math.PI;
  const clamp = T.MathUtils.clamp;
  function plate(paint) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d");
    c.translate(128, 128);
    c.lineJoin = "round";
    c.lineCap = "round";
    paint(c);
    const texture = new T.CanvasTexture(canvas);
    texture.encoding = T.sRGBEncoding;
    return texture;
  }
  function arc(c, r, from, to, color, weight) {
    c.beginPath();
    c.arc(0, 0, r, from, to);
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  }
  function polygon(c, points, color) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  // Oda's lantern projects an iris with six brass leaves and a graduated rim.
  const iris = plate((c) => {
    arc(c, 101, 0, turn, "#ffcf80", 3);
    arc(c, 96, 0, turn, "#53d8e6", 1.5);
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i % 4 ? "#fed18e" : "#fff1bd";
      c.fillRect(-1.2, -111, i % 4 ? 2 : 4, i % 4 ? 5 : 12);
      c.rotate(turn / 48);
    }
    for (let i = 0; i < 6; i++) {
      arc(c, 76, 0.1, 0.85, "#8af6ff", 4);
      polygon(
        c,
        [
          [0, -86],
          [30, -68],
          [7, -37],
          [17, -65],
        ],
        "#ffc77a",
      );
      c.rotate(turn / 6);
    }
    arc(c, 34, 0, turn, "#dbffff", 2);
  });
  // Pressure waves break into separate teeth and radial fractures on the wet deck.
  const shock = plate((c) => {
    for (let i = 0; i < 17; i++) {
      c.save();
      c.rotate((i * turn) / 17);
      const r = 84 + 9 * Math.sin(i * 2.3);
      arc(c, r, -0.2, 0.09, "#ffb850", i % 3 ? 3 : 6);
      arc(c, r + 9, -0.17, 0.04, "#fff2ad", 1.5);
      polygon(
        c,
        [
          [r - 5, 0],
          [r + 18, -4],
          [r + 6, 1],
          [r + 12, 3],
          [r - 10, 8],
        ],
        "#ffa84e",
      );
      c.restore();
    }
  });
  const glass = plate((c) => {
    const corners = [
      [0, -105],
      [72, -72],
      [63, 17],
      [36, 64],
      [0, 99],
      [-36, 64],
      [-63, 17],
      [-72, -72],
    ];
    polygon(c, corners, "rgba(43,164,190,.26)");
    c.strokeStyle = "#b8fff5";
    c.lineWidth = 5;
    c.stroke();
    c.scale(0.85, 0.85);
    polygon(c, corners, "rgba(65,201,204,.17)");
    c.strokeStyle = "#63d2de";
    c.lineWidth = 2;
    c.stroke();
    for (let i = 0; i < 3; i++) {
      polygon(
        c,
        [
          [-38, -31],
          [0, -49],
          [38, -31],
          [0, -40],
        ],
        "#fee6a0",
      );
      c.translate(0, 23);
    }
  });
  const glint = plate((c) => {
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 98);
    light.addColorStop(0, "#fff");
    light.addColorStop(0.13, "rgba(255,255,255,.88)");
    light.addColorStop(0.4, "rgba(255,255,255,.23)");
    light.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = light;
    c.fillRect(-100, -100, 200, 200);
    for (let i = 0; i < 4; i++) {
      polygon(
        c,
        [
          [0, -120],
          [5, -14],
          [16, 0],
          [-5, 6],
        ],
        "#fff",
      );
      c.rotate(Math.PI / 2);
    }
  });
  const shard = plate((c) => {
    polygon(
      c,
      [
        [0, -104],
        [29, -23],
        [0, 106],
        [-27, 15],
      ],
      "#fff1c1",
    );
    polygon(
      c,
      [
        [0, -104],
        [29, -23],
        [0, 106],
        [5, 7],
      ],
      "#f39943",
    );
  });
  const geometry = new T.PlaneGeometry(1, 1);
  const stamps = Array.from({ length: 20 }, () => {
    const material = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.visible = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    return mesh;
  });
  let used = 0;
  function stamp(
    texture,
    p,
    w,
    h,
    color,
    opacity,
    camera,
    angle = 0,
    floor = false,
  ) {
    if (used >= stamps.length || opacity <= 0.01 || w <= 0.005 || h <= 0.005)
      return;
    const m = stamps[used++];
    m.visible = true;
    m.position.copy(p);
    if (floor) m.rotation.set(-Math.PI / 2, 0, 0);
    else m.quaternion.copy(camera.quaternion);
    m.rotateZ(angle);
    m.scale.set(w, h, 1);
    // The stamped highlight sits on the visible silhouette of the selected part.
    m.material.depthTest = floor;
    m.material.blending =
      texture === steam ? T.NormalBlending : T.AdditiveBlending;
    m.material.map = texture;
    m.material.color.setHex(color);
    m.material.opacity = Math.min(1, opacity);
  }

  // A single dynamic mesh carries all tapered strips, including the white-hot inner edge.
  const segments = 24,
    maxStrips = 8,
    vertexCount = 2 * (segments + 1) * maxStrips;
  const vertices = new Float32Array(vertexCount * 3),
    colors = new Float32Array(vertexCount * 4);
  const indices = [];
  for (let strip = 0; strip < maxStrips; strip++) {
    for (let i = 0; i < segments; i++) {
      const n = 2 * (strip * (segments + 1) + i);
      indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const strips = new T.BufferGeometry();
  const position = new T.BufferAttribute(vertices, 3).setUsage(
    T.DynamicDrawUsage,
  );
  const rgba = new T.BufferAttribute(colors, 4).setUsage(T.DynamicDrawUsage);
  strips.setAttribute("position", position);
  strips.setAttribute("color", rgba);
  strips.setIndex(indices);
  const ribbon = new T.Mesh(
    strips,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  ribbon.material.depthTest = false;
  ribbon.renderOrder = 2;
  ribbon.frustumCulled = false;
  ribbon.visible = false;
  scene.add(ribbon);
  const p = new T.Vector3(),
    edge = new T.Vector3(),
    normal = new T.Vector3(),
    rgb = new T.Color();
  let count = 0;
  function strip(lo, hi, width, tint, opacity, path) {
    if (count >= maxStrips || hi - lo < 0.005 || opacity <= 0.01) return;
    rgb.setHex(tint);
    const offset = count++ * (segments + 1) * 2;
    for (let i = 0; i <= segments; i++) {
      const s = i / segments,
        u = lo + (hi - lo) * s;
      path(u, p);
      path(u + 0.001, edge);
      normal.subVectors(edge, p).cross(cameraDirection).normalize();
      const taper = Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.64);
      normal.multiplyScalar(width * taper);
      const n = offset + i * 2;
      position.setXYZ(n, p.x + normal.x, p.y + normal.y, p.z + normal.z);
      position.setXYZ(n + 1, p.x - normal.x, p.y - normal.y, p.z - normal.z);
      rgba.setXYZW(n, rgb.r, rgb.g, rgb.b, opacity * 0.38);
      rgba.setXYZW(n + 1, rgb.r, rgb.g, rgb.b, opacity);
    }
  }
  const cameraDirection = new T.Vector3(),
    at = new T.Vector3(),
    floor = new T.Vector3();
  const cyan = 0x6eeaff,
    jade = 0x49e0be,
    gold = 0xffa23d,
    ivory = 0xfff2ba;
  const unit = (n) => clamp(n, 0, 1);
  function clear() {
    for (let i = 0; i < used; i++) stamps[i].visible = false;
    used = 0;
    count = 0;
    ribbon.visible = false;
  }
  function draw(cue, t, from, to, camera, quiet, heroPoint) {
    const hit = cue.contact,
      rel = t - hit,
      art = cue.kind === "art",
      burst = cue.kind === "burst";
    const force = burst ? 1.32 : art ? 1 : 0.68,
      hero = cue.actor;
    const release = unit(rel / 0.45),
      fade = 1 - release;
    const charge = unit(t / hit),
      tint = hero === 0 ? jade : hero === 1 ? cyan : gold;
    camera.getWorldDirection(cameraDirection);
    floor.copy(to);
    floor.y = 0.048;
    if (cue.target === "hull") floor.z += 0.84;
    if (quiet) {
      if (rel >= 0) stamp(glint, to, 0.85, 0.85, tint, 0.42 * fade, camera);
      return;
    }
    if (cue.kind === "guard") {
      at.copy(to);
      at.x += 0.3;
      at.z += 0.3;
      const strength = Math.sin(Math.PI * unit(t / 0.98));
      stamp(glass, at, 1.72, 2.24, 0xbefff6, strength, camera, -0.1);
    } else if (cue.kind === "tonic" || cue.kind === "ether") {
      const isHP = cue.kind === "tonic",
        col = isHP ? 0x89ffc4 : 0x8fa6ff;
      for (let i = 0; i < 7; i++) {
        const u = unit((t - i * 0.038) / 0.69),
          a = i * 2.4 + u * 3;
        at.copy(to);
        at.x += Math.cos(a) * 0.41;
        at.z += Math.sin(a) * 0.39;
        at.y += u * 1.68 - 0.75;
        const size = Math.sin(u * Math.PI) * 0.36;
        stamp(glint, at, size, size * 1.4, col, 0.9, camera, a * 0.22);
      }
    } else if (hero === 1) {
      const flight = unit((t - hit * 0.56) / (hit * 0.44)),
        head = flight;
      const arcPath = (u, v) => {
        v.lerpVectors(from, to, u);
        v.y += Math.sin(u * Math.PI) * 0.67;
        v.z += Math.sin(u * Math.PI) * 0.29;
      };
      if (t < hit) {
        const light = Math.min(1, t * 12) * (1 - flight);
        const r = (0.55 + 0.84 * charge) * force;
        if (art || burst)
          stamp(iris, from, r, r, 0xffffff, light, camera, 0.76 * charge);
        stamp(
          glint,
          from,
          0.82 * force,
          0.82 * force,
          cyan,
          light,
          camera,
          0.2,
        );
        arcPath(head, at);
        stamp(glint, at, 0.94 * force, 0.94 * force, cyan, 1, camera, -0.32);
        const lo = Math.max(0, head - 0.5);
        strip(lo, head, 0.12 * force, cyan, 1, arcPath);
        strip(lo, head, 0.031 * force, 0xf6ffff, 1, arcPath);
        if (art || burst) {
          for (const winding of [-1, 1]) {
            strip(lo, head, 0.026, ivory, 0.88, (u, v) => {
              arcPath(u, v);
              const a = u * turn * 1.7,
                r = Math.sin(u * Math.PI) * 0.22 * winding;
              v.y += Math.cos(a) * r;
              v.z += Math.sin(a) * r;
            });
          }
        }
      } else {
        const radius = (1.12 + release * 2.1) * force;
        if (art || burst) {
          for (let i = 0; i < 6; i++) {
            const angle = (i * turn) / 6 + 0.26 * release;
            at.copy(to);
            at.x += Math.cos(angle) * radius * 0.49;
            at.y += Math.sin(angle) * radius * 0.49;
            stamp(
              glint,
              at,
              0.18 * fade,
              0.45 * fade,
              i % 2 ? ivory : cyan,
              fade,
              camera,
              angle - Math.PI / 2,
            );
          }
        }
        stamp(
          iris,
          to,
          radius,
          radius,
          0xbcf7ff,
          fade * 0.88,
          camera,
          -0.8 * release,
        );
        stamp(
          glint,
          to,
          (0.85 + fade * 1.12) * force,
          (0.85 + fade * 1.12) * force,
          cyan,
          fade * fade,
          camera,
          0.32,
        );
      }
    } else if (hero < 3 || cue.kind === "pincer") {
      const hammer = hero === 2,
        pincer = hero === 3;
      const swing = unit((rel + 0.22) / 0.3);
      const opacity = unit((t - 0.08) * 8) * unit(1 - rel / 0.39);
      // The leading edge reaches the selected component at contact.
      const arcPath = (u, v) => {
        v.lerpVectors(from, to, u);
        if (!pincer) v.x -= Math.max(0, 1.65 - (to.x - from.x)) * (1 - u);
        const arch = Math.sin(Math.PI * u),
          end = u * u;
        v.y +=
          arch * (hammer ? 1.05 : 0.26) + (end - 0.5) * (hammer ? -0.82 : 0.99);
        v.z += arch * (hammer ? 0.3 : 0.54) + 0.2;
      };
      if (swing > 0 && opacity > 0) {
        const tail = Math.max(0, swing - (art || burst ? 0.9 : 0.62));
        strip(tail, swing, 0.16 * force, tint, 0.84 * opacity, arcPath);
        strip(tail, swing, 0.042 * force, ivory, opacity, arcPath);
        if (art || burst || pincer) {
          strip(tail, swing, 0.028 * force, tint, 0.82 * opacity, (u, v) => {
            arcPath(u, v);
            v.y -= 0.21 * Math.sin(Math.PI * u);
            v.z += 0.11;
          });
        }
      }
      if (rel < 0 && (art || burst))
        stamp(
          glint,
          from,
          0.6 * charge,
          0.76 * charge,
          tint,
          charge,
          camera,
          hammer ? -0.3 : 0.6,
        );
      if (rel >= 0) {
        const size = force * (0.88 + fade * 0.87);
        stamp(
          glint,
          to,
          size * (hammer ? 1 : 1.64),
          size * (hammer ? 1.2 : 0.73),
          ivory,
          fade * fade,
          camera,
          hammer ? 0.38 : 0.58,
        );
        if (hero === 0 && (art || burst)) {
          const head = unit((rel + 0.03) / 0.24);
          const tail = unit((rel - 0.1) / 0.31);
          const curl = (u, v) => {
            const angle = -2.48 + u * 4.65;
            v.copy(to);
            v.x += (Math.cos(angle) * 1.04 - 0.23) * force;
            v.y += (Math.sin(angle) * 0.66 + 0.28 * u) * force;
            v.z += (0.54 + 0.38 * Math.sin(Math.PI * u)) * force;
          };
          strip(tail, head, 0.12 * force, jade, fade, curl);
          strip(tail, head, 0.034 * force, 0xdcfff1, fade, curl);
          for (let i = 0; i < 5; i++) {
            const u = unit(head - i * 0.08);
            curl(u, at);
            at.y += release * release * (i + 1) * 0.13;
            const size = (0.2 - i * 0.021) * fade;
            stamp(glint, at, size, size * 1.55, 0xb5fffb, fade, camera, 0.45);
          }
        }
        if (hammer && (art || burst)) {
          const r = (0.64 + release * 5.2) * force;
          stamp(shock, floor, r, r, 0xffc371, fade, camera, 0.35, true);
          for (let i = 0; i < 9; i++) {
            const a = i * 2.399,
              u = release,
              reach = (0.55 + (i % 4) * 0.28) * force;
            at.copy(to);
            at.x += Math.cos(a) * u * reach;
            at.z += Math.sin(a) * u * reach;
            at.y += (1.05 + (i % 3) * 0.38) * Math.sin(u * Math.PI) - 1.12 * u;
            stamp(
              shard,
              at,
              0.105 * fade,
              0.36 * fade,
              0xffcb86,
              fade,
              camera,
              a + u * 2.8,
            );
          }
        }
      }
    }
    if (hero === 3 && cue.targets?.length) {
      const boiler = cue.kind === "boiler",
        rivet = cue.kind === "rivet";
      if ((boiler || rivet) && rel < 0) {
        const glow = 0.4 + charge * 0.8;
        stamp(glint, from, glow, glow, gold, charge * 0.9, camera);
      }
      cue.targets.forEach((index, lane) => {
        const dest = heroPoint(index);
        if ((boiler || rivet) && rel < 0.21) {
          for (let j = 0; j < (boiler ? 5 : 3); j++) {
            const flight = (t - hit * 0.47 - j * 0.033) / (hit * 0.53);
            if (flight <= 0 || flight >= 1.23) continue;
            const u = unit(flight);
            at.lerpVectors(from, dest, u);
            if (boiler) {
              at.y += Math.sin((u * 3 + j) * 1.7) * 0.15 * u;
              at.z += Math.cos(j + u * 5) * 0.18 * u;
              const spread = (0.32 + u * 1.27) * (1 + j * 0.058);
              stamp(
                steam,
                at,
                spread * 1.28,
                spread,
                j % 2 ? 0xffc081 : 0xefded1,
                Math.sin((Math.PI * flight) / 1.23) * 0.72,
                camera,
                j + u,
              );
            } else {
              at.y += Math.sin(Math.PI * u) * (0.22 + j * 0.2);
              const alpha = 1 - unit((flight - 1) / 0.23);
              stamp(
                shard,
                at,
                0.075,
                0.54,
                ivory,
                alpha,
                camera,
                1.25 + lane * 0.12,
              );
            }
          }
        }
        if (rel >= 0 && rel < 0.35) {
          const a = 1 - rel / 0.35;
          if (cue.guarded.includes(index)) {
            at.copy(dest);
            at.x += 0.25;
            stamp(glass, at, 1.34, 1.72, 0xc2fff6, a, camera, -0.1);
          } else if (boiler || rivet)
            stamp(glint, dest, 1.05 * a, 0.82 * a, ivory, a, camera, 0.45);
        }
      });
    }
    if (burst && rel >= 0) {
      const u = unit((rel - 0.09) / 0.44),
        r = 0.82 + u * 3.15;
      if (u > 0)
        stamp(
          hero === 1 ? iris : shock,
          floor,
          r,
          r,
          tint,
          (1 - u) * 0.77,
          camera,
          -u * 0.38,
          true,
        );
    }
    if (count) {
      strips.setDrawRange(0, count * segments * 6);
      position.needsUpdate = true;
      rgba.needsUpdate = true;
      ribbon.visible = true;
    }
  }
  return { clear, draw };
};

// Ballistic secondary impacts outlive the weapon trail. Each fragment carries
// its own birth time, velocity and material in one reusable instance buffer.
window.createFoundryDebris = function (T, scene) {
  const limit = 176;
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("uv", quad.attributes.uv);
  const launch = new T.InstancedBufferAttribute(
    new Float32Array(limit * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const motion = new T.InstancedBufferAttribute(
    new Float32Array(limit * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const style = new T.InstancedBufferAttribute(
    new Float32Array(limit * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("launch", launch);
  geometry.setAttribute("motion", motion);
  geometry.setAttribute("style", style);
  const time = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { now: time },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 launch,motion,style; uniform float now;
      varying vec2 xy; varying float fade,family,spin,cooled;
      void main(){
        float t=now-launch.w; float life=motion.w;
        if(t<0. || t>=life){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 v=motion.xyz;
        float g=8.7;
        float land=(v.y+sqrt(v.y*v.y+2.*g*max(0.,launch.y-.035)))/g;
        float air=min(t,land); float ground=max(t-land,0.);
        vec3 p=launch.xyz+v*air; p.y-=.5*g*air*air;
        float bounce=(g*land-v.y)*.32;
        p.xz+=v.xz*(1.-exp(-ground*3.))*.23;
        p.y+=max(0.,bounce*ground-.5*g*ground*ground);
        v.y=t<land?v.y-g*t:max(-bounce,bounce-g*ground);
        if(t>=land)v.xz*=.66;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 velocity=(mat3(modelViewMatrix)*v).xy;
        vec2 dir=velocity/max(length(velocity),.001);
        spin=style.z+7.*t; family=style.x;
        if(family>.5 && family<1.5)dir=vec2(cos(spin),sin(spin));
        vec2 side=vec2(-dir.y,dir.x);
        float width=style.y;
        float stretch=family>.5 && family<1.5?2.9:clamp(length(velocity)*1.9,2.5,12.);
        cooled=clamp(t/life,0.,1.);
        mv.xy+=width*(dir*position.y*stretch+side*position.x)*(1.-.37*cooled);
        gl_Position=projectionMatrix*mv;xy=uv-.5;
        fade=(1.-smoothstep(.37,1.,cooled))*(.72+.28*style.w);
      }`,
    fragmentShader: `varying vec2 xy; varying float fade,family,spin,cooled;
      void main(){
        float facet=abs(xy.x)*2.+abs(xy.y)*1.83;
        float shape=1.-smoothstep(.73,1.,facet);
        float core=(1.-smoothstep(.04,.36,abs(xy.x)))*(1.-abs(xy.y));
        vec3 tint;
        if(family<.5)tint=mix(vec3(.16,.86,.69),vec3(.92,1.,.98),core);
        else if(family<1.5){
          float plane=step(xy.x,xy.y*.24+.05*sin(spin));
          tint=mix(vec3(.23,.68,1.),vec3(.88,.69,1.),plane)*(.65+.35*cos(spin)*cos(spin));
          tint+=core*vec3(.36,.48,.56);
        }else{
          tint=mix(vec3(1.,.31,.035),vec3(1.,.93,.64),core);
          tint.gb*=1.-cooled*.69;
        }
        gl_FragColor=vec4(tint,shape*fade);
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  let cursor = 0,
    expires = 0;
  function reset() {
    cursor = expires = geometry.instanceCount = 0;
    mesh.visible = false;
  }
  reset();
  return {
    reset,
    update(now, quiet) {
      time.value = now;
      mesh.visible = !quiet && now < expires;
      if (!mesh.visible && geometry.instanceCount) reset();
    },
    impact(at, cue, compact, guarded) {
      const strong = cue.kind === "art" || cue.kind === "burst";
      const family = guarded || cue.actor === 1 ? 1 : cue.actor === 0 ? 0 : 2;
      const strength = cue.kind === "burst" ? 1.3 : strong ? 1 : 0.74;
      const count = Math.round((compact ? 23 : 38) * strength);
      const direction = cue.actor === 3 ? -1 : 1;
      for (let i = 0; i < count; i++) {
        const slot = cursor;
        cursor = (cursor + 1) % limit;
        const angle = i * 2.39996 + Math.random() * 0.36;
        const spread = (1.25 + Math.random() * 2.35) * strength;
        const skid = i % 5 === 0 && family === 2;
        const birth = time.value + Math.random() * (strong ? 0.11 : 0.045);
        const life = 0.84 + Math.random() * 0.78;
        launch.setXYZW(
          slot,
          at.x,
          at.y + (Math.random() - 0.5) * 0.22,
          at.z + 0.24,
          birth,
        );
        motion.setXYZW(
          slot,
          Math.cos(angle) * spread + direction * (family === 0 ? 1.7 : 0.42),
          skid ? -3.6 : 0.55 + Math.random() * 3.05,
          Math.sin(angle) * spread * 0.65 + 0.38,
          life,
        );
        style.setXYZW(
          slot,
          family,
          (family === 1 ? 0.047 : 0.035) * (0.7 + Math.random() * 0.83),
          angle,
          Math.random(),
        );
        geometry.instanceCount = Math.min(limit, geometry.instanceCount + 1);
        expires = Math.max(expires, birth + life);
      }
      launch.needsUpdate = motion.needsUpdate = style.needsUpdate = true;
      mesh.visible = true;
    },
  };
};

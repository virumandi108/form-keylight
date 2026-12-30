/* The scene follows battle events. Combat rules and timers stay in game.js. */
(() => {
  const field = document.querySelector("#foundry-field"),
    stage = field.parentElement;
  const mark = document.querySelector("#target-mark");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let latest, director;
  window.foundryStage = {
    sync(s) {
      latest = s;
      director?.sync(s);
    },
    play(cue) {
      director?.play(cue);
    },
    clear() {
      director?.clear();
    },
    anchor(key) {
      return director?.anchor(key);
    },
  };
  async function start() {
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({
      canvas: field,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene();
    scene.background = new T.Color(0x1d3032);
    scene.fog = new T.FogExp2(0x243536, 0.022);
    const camera = new T.OrthographicCamera(-8, 8, 4, -4, 0.1, 90);
    const [gallery, deck, ...actors] = await Promise.all([
      new T.TextureLoader()
        .loadAsync(window.brassGallery)
        .then(foundryBoot.assetReady),
      new T.TextureLoader()
        .loadAsync(window.brassDeck)
        .then(foundryBoot.assetReady),
      ...["wren", "oda", "tamsin", "warden"].map((id) =>
        window
          .loadFoundryActor(T, id, window.brassCast[id])
          .then(foundryBoot.assetReady),
      ),
    ]);
    const hall = window.buildFoundryHall(T, scene, gallery, deck);
    scene.add(new T.HemisphereLight(0xffefd1, 0x594634, 1.04));
    const sun = new T.DirectionalLight(0xffc68b, 1.35);
    sun.position.set(-4, 7, 5);
    scene.add(sun);
    const rim = new T.DirectionalLight(0x9bdae6, 0.73);
    rim.position.copy(hall.atmosphere.lightDirection);
    scene.add(rim);
    const flashLight = new T.PointLight(0xffc68a, 0, 10, 2);
    scene.add(flashLight);
    const wideHomes = [
      [-4.12, 0, 1.93],
      [-5.55, 0, -1.54],
      [-2.14, 0, -0.64],
      [3.02, 0, -0.65],
    ];
    const tallHomes = [
      [-2.07, 0, 3.72],
      [-3.35, 0, 0.02],
      [-0.65, 0, 1.85],
      [1.7, 0, -2.22],
    ];
    const home = wideHomes.map((p) => new T.Vector3(...p));
    const bell = hall.bell();
    scene.add(bell.root);
    const valve = hall.reliefValve();
    actors[3].root.add(valve.root);
    valve.root.position.set(0.84, 2.47, 0.91);
    valve.root.rotation.y = 0.22;
    const bellHome = new T.Vector3(5.93, 1.34, 2.25);
    const points = ["wren", "oda", "tamsin", "hull"];
    const roots = {};
    actors.forEach((a, i) => {
      scene.add(a.root);
      a.root.position.copy(home[i]);
      roots[points[i]] = a.root;
    });
    roots.valve = valve.root;
    roots.bell = bell.root;
    bell.root.position.copy(bellHome);
    const shadowTex = hall.lightMap;
    function footprint(rx, rz, opacity) {
      const material = new T.MeshBasicMaterial({
        map: shadowTex,
        color: 0x050a0a,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const shape = new T.Mesh(new T.PlaneGeometry(rx, rz), material);
      shape.rotation.x = -Math.PI / 2;
      scene.add(shape);
      return shape;
    }
    const weapon = new T.Vector3(),
      focus = new T.Vector3();
    const shadows = [
      footprint(2.45, 1.05, 0.9),
      footprint(1.93, 1, 0.87),
      footprint(2.13, 1, 0.87),
      footprint(6.2, 3.8, 0.94),
      footprint(1.45, 0.8, 0.65),
    ];
    const activeRing = new T.Mesh(
      new T.RingGeometry(0.69, 0.72, 48),
      new T.MeshBasicMaterial({
        color: 0x7fe3da,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    activeRing.rotation.x = -Math.PI / 2;
    scene.add(activeRing);
    const poolLight = footprint(1, 1, 0);
    poolLight.material.blending = T.AdditiveBlending;
    // Project a low-resolution second view onto the wet floor. It reflects the actual
    // poses, muzzle light and the gallery, including when the player moves the camera.
    const reflection = new T.WebGLRenderTarget(512, 256, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    const mirror = new T.OrthographicCamera(),
      mirrorVP = new T.Matrix4();
    const deckTime = { value: 0 },
      furnacePower = { value: 1 };
    hall.floor.material.onBeforeCompile = (shader) => {
      shader.uniforms.deckTime = deckTime;
      shader.uniforms.furnacePower = furnacePower;
      shader.uniforms.mirrorVP = { value: mirrorVP };
      shader.uniforms.wetView = { value: reflection.texture };
      shader.vertexShader =
        "uniform mat4 mirrorVP; varying vec4 reflectUV; varying vec2 deckXZ;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvec4 deckWorld=modelMatrix*vec4(transformed,1.); reflectUV=mirrorVP*deckWorld; deckXZ=deckWorld.xz;",
        );
      shader.fragmentShader =
        "uniform sampler2D wetView; uniform float deckTime, furnacePower; varying vec4 reflectUV; varying vec2 deckXZ;\n" +
        shader.fragmentShader.replace(
          "#include <envmap_fragment>",
          `
        #include <envmap_fragment>
        vec2 reflectionUV=reflectUV.xy/reflectUV.w*.5+.5;
        float scuff=texture2D(map,vUv*2.3).g;
        reflectionUV+=vec2(scuff-.14,sin(vUv.y*1110.)*.32)*.008;
        float wave=sin(deckXZ.y*5.1+deckTime*1.5+sin(deckXZ.x*2.8))
                  +.48*sin(deckXZ.x*9.3-deckTime*1.2+deckXZ.y*3.);
        reflectionUV.x+=wave*.0019*smoothstep(.07,.34,scuff);
        vec3 reflected=texture2D(wetView,reflectionUV).rgb;
        outgoingLight=mix(outgoingLight,reflected,clamp(.075+scuff*.52,.075,.23));
        float furnaceLane=exp(-abs(deckXZ.x-.34+wave*.065)*1.28);
        float film=smoothstep(.06,.34,scuff);
        float crease=pow(.5+.5*sin(deckXZ.y*35.+wave*2.),5.);
        outgoingLight+=vec3(.36,.107,.019)*furnaceLane*film*(.16+crease)*furnacePower;
        float wetEdge=exp(-abs(abs(deckXZ.x)-4.65)*1.12);
        float caustic=pow(clamp(1.-abs(wave)*1.75,0.,1.),4.);
        outgoingLight+=vec3(.083,.19,.21)*wetEdge*caustic*film;
      `,
        );
    };
    let firstFrame = true;
    let lastMirror = -1;
    const pcount = 270,
      pos = new Float32Array(pcount * 3),
      col = new Float32Array(pcount * 3),
      sizes = new Float32Array(pcount);
    const pgeo = new T.BufferGeometry();
    pgeo.setAttribute("position", new T.BufferAttribute(pos, 3));
    pgeo.setAttribute("color", new T.BufferAttribute(col, 3));
    pgeo.setAttribute("size", new T.BufferAttribute(sizes, 1));
    const particleMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexColors: true,
      uniforms: { density: { value: 80 } },
      vertexShader: `attribute float size;uniform float density;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,size*density);}`,
      fragmentShader: `varying vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;float a=1.-smoothstep(0.,1.,r);gl_FragColor=vec4(mix(tint,vec3(1.),.48*a*a),a*a);}`,
    });
    const sparks = new T.Points(pgeo, particleMat);
    sparks.frustumCulled = false;
    scene.add(sparks);
    const particles = [];
    const spareParticles = Array.from({ length: pcount }, () => ({
      p: new T.Vector3(),
      vel: new T.Vector3(),
      color: 0,
      age: 0,
      life: 0,
      size: 0,
    }));
    const vaporCanvas = document.createElement("canvas");
    vaporCanvas.width = vaporCanvas.height = 96;
    const ctx = vaporCanvas.getContext("2d");
    for (let i = 0; i < 27; i++) {
      const a = i * 2.39996,
        r = 17 * Math.sqrt(i / 27),
        x = 48 + Math.cos(a) * r,
        y = 48 + Math.sin(a) * r;
      const brush = ctx.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        14 + 7 * Math.sin(i) ** 2,
      );
      brush.addColorStop(0, "rgba(255,255,255,.36)");
      brush.addColorStop(0.5, "rgba(227,222,213,.24)");
      brush.addColorStop(1, "rgba(178,181,170,0)");
      ctx.fillStyle = brush;
      ctx.fillRect(0, 0, 96, 96);
    }
    const vapormap = new T.CanvasTexture(vaporCanvas);
    const skillEffects = window.createFoundrySkillEffects(T, scene, vapormap);
    const debris = window.createFoundryDebris(T, scene);
    const vapors = Array.from({ length: 24 }, (_, i) => {
      const m = new T.SpriteMaterial({
        map: vapormap,
        transparent: true,
        depthWrite: false,
        color: i % 3 ? 0xc9beb0 : 0x9daeb1,
      });
      const s = new T.Sprite(m);
      scene.add(s);
      return s;
    });
    const stackTint = new T.Color(),
      fireTint = new T.Color(0xffa153);
    const halos = Array.from({ length: 5 }, () => {
      const mat = new T.MeshBasicMaterial({
        color: 0xffbc61,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const o = new T.Mesh(new T.RingGeometry(0.91, 1, 56), mat);
      scene.add(o);
      o.visible = false;
      return o;
    });
    let cue = null,
      snapshot = latest,
      viewWidth = 0,
      viewHeight = 0,
      frameID = 0,
      visible = true;
    let portrait = false;
    let yaw = 0,
      pitch = 0.27,
      wantedYaw = 0,
      wantedPitch = 0.27,
      drag = null,
      hover = null,
      clock = 0,
      previous = 0;
    let lastSpawn = 0,
      impactFired = false,
      breakTime = null;
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const smooth = (start, end, value) => {
      const u = clamp((value - start) / (end - start));
      return u * u * (3 - 2 * u);
    };
    const shotCenter = new T.Vector3(),
      shotGoal = new T.Vector3(),
      shotHand = new T.Vector3();
    const knockDirection = new T.Vector3();
    let basePixels = 80;
    const damageLabels = [...stage.querySelectorAll(".damage-number")];
    const curve = (t, knots) => {
      for (let i = 1; i < knots.length; i++) {
        const [x, b] = knots[i],
          [last, a] = knots[i - 1];
        if (t <= x) {
          let u = clamp((t - last) / (x - last));
          u = u * u * (3 - 2 * u);
          return a + (b - a) * u;
        }
      }
      return knots[knots.length - 1][1];
    };
    // Measured in seconds so a basic attack and a Burst have the same sharp
    // first impact. The later negative lobe catches the chassis on its braces.
    const wardenRecoil = [
      [0, 0],
      [0.044, 0.8],
      [0.101, 1],
      [0.142, 0.96],
      [0.215, 0.58],
      [0.33, -0.2],
      [0.46, 0.083],
      [0.64, 0],
    ];
    const color = new T.Color();
    function worldPoint(key) {
      if (key === "valve")
        return valve.root.localToWorld(new T.Vector3(0, 0, 0.26));
      if (key === "bell") return bell.root.getWorldPosition(new T.Vector3());
      const i = points.indexOf(key);
      if (i >= 0)
        return actors[i].root.localToWorld(
          new T.Vector3(
            i === 3 ? -0.65 : 0,
            i === 3 ? 1.65 : 1.25,
            i === 3 ? 1.14 : 0.03,
          ),
        );
      return new T.Vector3();
    }
    function heroPoint(index) {
      return worldPoint(points[index]);
    }
    function project(p) {
      const v = p.clone().project(camera);
      return {
        x: (v.x * 0.5 + 0.5) * viewWidth,
        y: (0.5 - v.y * 0.5) * viewHeight,
      };
    }
    function bounds(key) {
      const center = worldPoint(key);
      let halfX = 0.48,
        halfY = 0.45;
      if (key === "hull") {
        center.copy(actors[3].root.position);
        center.y += 1.87 * actors[3].root.scale.y;
        halfX = actors[3].width * 0.49 * actors[3].root.scale.x;
        halfY = 1.92 * actors[3].root.scale.y;
      }
      if (key === "bell") {
        halfX = 0.58;
        halfY = 0.64;
      }
      if (key === "valve") {
        halfX = 0.37;
        halfY = 0.38;
      }
      const p = project(center),
        scale = (viewWidth * camera.zoom) / (camera.right - camera.left);
      return { x: p.x, y: p.y, w: halfX * 2 * scale, h: halfY * 2 * scale };
    }
    function allowed(key) {
      return (
        snapshot &&
        !snapshot.ended &&
        !snapshot.locked &&
        (key === "hull" || snapshot[key] > 0)
      );
    }
    function pick(e) {
      const r = field.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      for (const key of ["valve", "bell", "hull"]) {
        if (!allowed(key)) continue;
        const b = bounds(key);
        if (
          ((b.x - x) / (b.w * 0.55)) ** 2 + ((b.y - y) / (b.h * 0.55)) ** 2 <
          1
        )
          return key;
      }
      return null;
    }
    function resize() {
      viewWidth = field.clientWidth;
      viewHeight = field.clientHeight;
      if (!viewWidth || !viewHeight) return;
      const rw = Math.min(544, Math.ceil(viewWidth * 0.6));
      reflection.setSize(
        rw,
        Math.max(100, Math.round((rw * viewHeight) / viewWidth)),
      );
      const resolution = Math.min(1.22, 1540 / viewWidth);
      renderer.setPixelRatio(resolution);
      renderer.setSize(viewWidth, viewHeight, false);
      portrait = viewWidth / viewHeight < 1.16;
      const layout = portrait ? tallHomes : wideHomes;
      home.forEach((v, i) => {
        v.fromArray(layout[i]);
        actors[i].root.scale.setScalar(portrait ? 0.83 : 1);
      });
      bellHome.set(...(portrait ? [3.61, 1.2, 1.3] : [5.93, 1.34, 2.25]));
      const span = portrait
        ? 10.1
        : Math.max(14.75, (viewWidth / viewHeight) * 5.75);
      camera.left = -span / 2;
      camera.right = span / 2;
      camera.top = (span * viewHeight) / viewWidth / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      const pixels = (viewWidth * resolution) / span;
      basePixels = pixels;
      actors.forEach(
        (a) => (a.uniforms.pixels.value = pixels * (portrait ? 0.83 : 1)),
      );
      particleMat.uniforms.density.value = pixels;
      hall.atmosphere.resize(pixels, viewWidth < 660);
    }
    function resetView() {
      wantedYaw = 0;
      wantedPitch = 0.27;
    }
    field.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || drag) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: wantedYaw,
        pitch: wantedPitch,
        moved: false,
      };
      field.setPointerCapture(e.pointerId);
    });
    field.addEventListener("pointermove", (e) => {
      if (!drag) {
        hover = pick(e);
        field.style.cursor = hover ? "crosshair" : "grab";
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 5) drag.moved = true;
      if (drag.moved) {
        hover = null;
        wantedYaw = clamp(drag.yaw - (dx / viewWidth) * 1.5, -0.46, 0.46);
        wantedPitch = clamp(drag.pitch + (dy / viewHeight) * 0.63, 0.16, 0.43);
      }
    });
    field.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        const key = pick(e);
        if (key)
          field.dispatchEvent(
            new CustomEvent("foundry-target", { detail: key }),
          );
      }
      drag = null;
    });
    field.addEventListener("lostpointercapture", () => {
      drag = null;
    });
    field.addEventListener("pointerleave", () => {
      hover = null;
    });
    field.addEventListener("keydown", (e) => {
      const motions = {
        ArrowRight: [0.11, 0],
        ArrowLeft: [-0.11, 0],
        ArrowUp: [0, 0.045],
        ArrowDown: [0, -0.045],
      };
      if (e.key === "Home") {
        e.preventDefault();
        resetView();
        return;
      }
      if (!motions[e.key]) return;
      e.preventDefault();
      wantedYaw = clamp(wantedYaw + motions[e.key][0], -0.46, 0.46);
      wantedPitch = clamp(wantedPitch + motions[e.key][1], 0.16, 0.43);
    });

    function emit(p, tint, amount, power = 0.8, upward = 0.4, life = 0.55) {
      for (let i = 0; i < amount && spareParticles.length; i++) {
        const particle = spareParticles.pop();
        particle.p.copy(p);
        particle.vel
          .set(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.18) * 1.65 + upward,
            (Math.random() - 0.5) * 1.55,
          )
          .multiplyScalar(power);
        particle.color = tint;
        particle.age = 0;
        particle.life = life * (0.6 + Math.random() * 0.8);
        particle.size = 0.035 + Math.random() * 0.11;
        particles.push(particle);
      }
    }
    function ring(i, p, r, tilt, alpha, tint, roll = 0) {
      const o = halos[i];
      o.visible = alpha > 0.01;
      if (!o.visible) return;
      o.position.copy(p);
      o.scale.setScalar(Math.max(0.02, r));
      o.rotation.set(tilt, 0, roll);
      o.material.color.setHex(tint);
      o.material.opacity = alpha;
    }
    function clear() {
      while (particles.length) spareParticles.push(particles.pop());
      cue = null;
      skillEffects.clear();
      debris.reset();
      breakTime = null;
      hover = null;
      impactFired = false;
      for (const a of actors) {
        a.root.visible = true;
        a.uniforms.broken.value = 0;
      }
    }
    function sync(s) {
      snapshot = s;
      if (s.boss === 0 && breakTime === null)
        breakTime = performance.now() * 0.001;
      if (s.boss > 0) breakTime = null;
    }
    function play(c) {
      cue = { ...c, start: performance.now() * 0.001 };
      shotCenter.copy(home[c.actor]);
      shotCenter.y +=
        actors[c.actor].height * actors[c.actor].root.scale.y * 0.55;
      lastSpawn = 0;
      impactFired = false;
      hover = null;
    }
    director = { clear, sync, play, anchor: (key) => project(worldPoint(key)) };
    if (latest) sync(latest);
    function animate(ms) {
      frameID = 0;
      if (!visible || document.hidden) return;
      const now = ms * 0.001,
        dt = Math.min(0.05, Math.max(0, now - previous));
      previous = now;
      clock += dt;
      const quiet = reduced.matches,
        idle = quiet ? 0 : clock;
      const age = cue ? Math.max(0, now - cue.start) : 0;
      if (cue && age > cue.duration + 0.08) cue = null;
      const t = cue ? age / cue.duration : 0,
        contact = cue?.contact ?? 0.46;
      const rel = t - contact,
        hit = cue && rel >= 0 ? Math.max(0, 1 - rel * 4.8) : 0;
      const self = cue && ["guard", "tonic", "ether"].includes(cue.kind);
      const enemy = cue?.actor === 3;
      const targetKey = cue?.target ?? "hull",
        id = cue?.actor ?? -1;
      const warm = 0xffb255,
        blue = 0x68e7ff,
        green = 0x83ffd5;
      const tint = self
        ? cue.kind === "guard"
          ? blue
          : cue.kind === "ether"
            ? 0xa4b4ff
            : green
        : enemy
          ? warm
          : id === 1
            ? blue
            : id === 0
              ? 0xa9f0de
              : 0xffbc68;
      const ease = quiet ? 1 : 1 - Math.exp(-12 * dt);
      yaw += (wantedYaw - yaw) * ease;
      pitch += (wantedPitch + (portrait ? 0.16 : 0) - pitch) * ease;
      const signature = cue?.kind === "art" || cue?.kind === "burst";
      const contactSeconds = age - contact * (cue?.duration ?? 0);
      const strikingHull = cue && !enemy && !self && targetKey !== "bell";
      const force =
        (signature ? [1.02, 0.91, 1.28][id] : 0.78) *
        (cue?.kind === "burst" ? 1.18 : 1) *
        (targetKey === "valve" ? 0.76 : 1);
      const stagger =
        strikingHull && !quiet
          ? curve(contactSeconds, wardenRecoil) * force
          : 0;
      const clawLag =
        strikingHull && !quiet
          ? curve(contactSeconds - 0.065, wardenRecoil) * force
          : 0;
      debris.update(clock, quiet);
      deckTime.value = idle;
      furnacePower.value = hall.atmosphere.update(idle, quiet);
      skillEffects.clear();
      halos.forEach((x) => (x.visible = false));
      flashLight.intensity = 0;
      poolLight.material.opacity = 0;
      const dst = worldPoint(targetKey);
      // Approach the resting target. Feeding the previous frame's recoil back into the
      // attack path would make a planted weapon drag the attacker sideways.
      if (strikingHull) {
        const hull = actors[3].root;
        hull.worldToLocal(dst).multiply(hull.scale).add(home[3]);
        knockDirection.subVectors(home[3], home[id]).setY(0).normalize();
      }
      const travel = curve(t, [
        [0, 0],
        [0.14, id === 2 ? -0.072 : -0.048],
        [contact - (id === 2 ? 0.15 : 0.075), id === 2 ? 0.79 : 0.93],
        [contact, 1],
        [contact + 0.065, 1],
        [0.72, 0.78],
        [0.96, 0],
        [1, 0],
      ]);
      const swing = curve(t, [
        [0, 0],
        [0.21, -0.67],
        [contact - 0.05, -0.48],
        [contact, 1],
        [contact + 0.07, 0.86],
        [0.88, 0],
        [1, 0],
      ]);
      const crouch = Math.max(0, Math.sin(Math.PI * clamp(t)));
      actors.forEach((a, i) => {
        const root = a.root,
          phase = idle * (i === 3 ? 1.2 : 2.05) + i;
        root.position.copy(home[i]);
        root.rotation.set(0, 0, 0);
        const moving = cue && id === i,
          down = i < 3 && snapshot?.heroes[i].hp === 0;
        let lean = 0,
          sweep = 0,
          stride = 0;
        if (moving && !quiet) {
          if (self) {
            root.position.y -= 0.13 * crouch;
            lean = 0.09 * crouch;
            sweep = -0.34 * crouch;
          } else if (i === 1) {
            // Oda plants a short step under the lantern before releasing it.
            root.position.x += 0.65 * travel;
            root.position.z += 0.16 * travel;
            root.position.y -= 0.072 * Math.max(0, -swing);
            lean = 0.135 * swing;
            sweep = 0.59 * swing;
            stride = 0.3 * travel;
          } else if (i < 3 || cue.kind === "pincer") {
            const stand = i === 3 ? 3.25 : targetKey === "hull" ? 2.48 : 1.05;
            const dest = dst.clone();
            dest.x += i === 3 ? stand : -stand;
            dest.y = 0;
            root.position.lerp(dest, travel);
            root.position.y =
              Math.max(0, Math.sin(clamp(travel) * Math.PI)) *
              (i === 2 ? 0.3 : 0.12);
            lean = -swing * (i === 3 ? -0.065 : 0.13);
            sweep = swing * (i === 2 ? -0.76 : 0.49) * (signature ? 1.19 : 1);
            if (i === 2)
              root.position.y +=
                (signature ? 0.48 : 0.23) *
                Math.sin(Math.PI * clamp(t / contact)) ** 2;
            stride = Math.sin(t * Math.PI * 3) * Math.sin(t * Math.PI) * 0.34;
          } else {
            root.position.y += 0.14 * crouch;
            lean = 0.08 * swing;
            sweep = 0.26 * swing;
          }
        }
        const hurt =
          cue &&
          !self &&
          (enemy ? cue.targets?.includes(i) : i === 3 && targetKey !== "bell");
        if (hurt && !quiet) {
          if (i === 3) {
            root.position.addScaledVector(knockDirection, 0.76 * stagger);
            root.position.y +=
              0.105 * Math.max(0, stagger) - 0.075 * Math.max(0, -stagger);
            lean -= 0.19 * stagger;
          } else {
            root.position.x -= 0.21 * hit;
            lean += 0.15 * hit;
          }
        }
        root.rotation.z = down ? 0.95 : lean;
        root.rotation.y = moving && !quiet ? swing * 0.15 : 0;
        if (i === 3) {
          root.rotation.y += (targetKey === "valve" ? -0.23 : 0.12) * stagger;
          root.rotation.x += 0.105 * stagger;
        }
        if (down) {
          root.position.y -= 0.13;
          root.position.x += 0.14;
        }
        root.updateMatrixWorld();
        const breath = quiet || down ? 0 : Math.sin(phase);
        const brace = i === 3 ? clawLag : 0;
        a.bone(0, 0.012 * breath, 0, lean * 0.18, 0.023 * breath);
        a.bone(1, 0.022 * breath, 0.037 * breath, -lean * 0.25, 0.029 * breath);
        a.bone(
          2,
          0.04 * breath,
          0.08 * sweep,
          0.42 * sweep + 0.019 * breath + 0.32 * brace,
          0.018 * breath,
        );
        a.bone(
          3,
          0.06 * breath,
          -0.16 * sweep,
          sweep + 0.025 * breath - 0.24 * brace,
          0.02 * breath,
        );
        a.bone(
          4,
          -stride * 0.26,
          0,
          stride * 0.43 + 0.014 * breath - 0.2 * brace,
        );
        a.bone(
          5,
          stride * 0.2,
          0,
          -stride * 0.38 - 0.015 * breath + 0.16 * brace,
        );
        a.bone(6, 0.042 * breath, 0, -lean * 0.28 + 0.023 * breath);
        a.uniforms.flash.value = hurt ? hit * (quiet ? 0.1 : 0.27) : 0;
        a.uniforms.fade.value = down ? 0.53 : 1;
        a.uniforms.marked.value =
          i === 3 && (hover ?? snapshot?.target) === "hull" ? 0.45 : 0;
        if (i === 3)
          a.uniforms.broken.value =
            breakTime == null ? 0 : clamp((now - breakTime) / 1.05);
        shadows[i].position.set(root.position.x, 0.012, root.position.z);
        shadows[i].visible = !down && a.uniforms.broken.value < 0.8;
      });
      const aliveBell = (snapshot?.bell ?? 1) > 0;
      bell.root.visible =
        aliveBell || Boolean(cue && targetKey === "bell" && rel < 0.24);
      bell.root.position.copy(bellHome);
      bell.root.position.y += Math.sin(idle * 1.7) * 0.1;
      bell.root.rotation.set(
        Math.sin(idle) * 0.07,
        -0.44,
        Math.sin(idle * 1.3) * 0.06 - (targetKey === "bell" ? hit * 0.44 : 0),
      );
      if (!quiet && cue && !enemy && targetKey === "bell") {
        const spin =
          curve(contactSeconds, wardenRecoil) * (signature ? 1 : 0.74);
        bell.root.position.x += 0.64 * spin;
        bell.root.position.y += 0.22 * spin;
        bell.root.rotation.y += 0.54 * spin;
        bell.root.rotation.z -= 0.22 * spin;
      }
      bell.rotor.rotation.y = idle * 7;
      valve.root.visible =
        (snapshot?.valve ?? 1) > 0 ||
        Boolean(cue && targetKey === "valve" && rel < 0.18);
      valve.turning.rotation.z = idle * 0.3;
      activeRing.visible = !!snapshot && !snapshot.ended && !snapshot.locked;
      if (activeRing.visible) {
        activeRing.position.copy(home[snapshot.active]);
        activeRing.position.y = 0.022;
        activeRing.material.opacity = 0.68 + 0.12 * Math.sin(idle * 2);
      }
      shadows[4].visible = bell.root.visible;
      shadows[4].position.set(bellHome.x, 0.013, bellHome.z);

      // Compose the shot after the current pose, so the camera follows the planted
      // body and the actual lantern release. Orbit remains the underlying view.
      focus.set(0, portrait ? 1.38 : 1.65, 0);
      let zoom = 1,
        shotYaw = yaw,
        shotPitch = pitch;
      if (cue && !self && !quiet && (!enemy || cue.kind === "pincer")) {
        const action = actors[id];
        const target = worldPoint(targetKey);
        const transfer =
          id === 1
            ? smooth(contact * 0.55, contact + 0.055, t)
            : smooth(0.16, contact + 0.045, t);
        shotGoal.copy(action.root.position);
        shotGoal.y +=
          action.height * action.root.scale.y * (enemy ? 0.45 : 0.53);
        if (id === 1) {
          action.weaponPoint(shotHand);
          shotGoal.lerp(shotHand, 0.58);
        }
        shotGoal.lerp(
          target,
          (id === 1 ? 0.12 : 0.2) + transfer * (id === 1 ? 0.61 : 0.34),
        );
        shotCenter.lerp(shotGoal, 1 - Math.exp(-dt * (id === 1 ? 18 : 24)));
        const enter = smooth(0, 0.22, t),
          leave = 1 - smooth(contact + 0.19, 0.995, t);
        const mix = enter * leave * (enemy ? 0.44 : portrait ? 0.66 : 0.83);
        focus.lerp(shotCenter, mix);
        const tightness = signature ? 0.35 : enemy ? 0.12 : 0.24;
        zoom +=
          enter *
          leave *
          (tightness + (cue.kind === "burst" ? 0.065 : 0)) *
          (id === 1 ? 1 - transfer * 0.4 : 1) *
          (portrait ? 0.58 : 1);
        shotYaw += mix * (id === 2 ? -0.09 : id === 1 ? 0.075 : -0.05);
        shotPitch += mix * (id === 2 ? -0.047 : -0.019);
        if (id === 1) {
          // Frame both ends of the bolt at contact, even when the bell is at the
          // far edge or the player has orbited to the other side of the deck.
          const rightX = Math.cos(shotYaw),
            rightZ = -Math.sin(shotYaw);
          const along = (p) => p.x * rightX + p.z * rightZ;
          const caster = along(action.root.position),
            receiver = along(target),
            span = 0.86 * (camera.right - camera.left);
          const frameBoth = smooth(contact - 0.24, contact - 0.1, t) * leave;
          const fit = Math.min(
            zoom,
            span / Math.max(0.01, Math.abs(receiver - caster)),
          );
          zoom += (fit - zoom) * frameBoth;
          const half = span / (2 * fit),
            center = along(focus);
          const shift =
            (clamp(
              center,
              Math.max(caster, receiver) - half,
              Math.min(caster, receiver) + half,
            ) -
              center) *
            frameBoth;
          focus.x += rightX * shift;
          focus.z += rightZ * shift;
        }
        if (contactSeconds > 0 && contactSeconds < 0.15) {
          const kick =
            Math.sin(contactSeconds * 56) * (1 - contactSeconds / 0.15) ** 2;
          focus.x += kick * (enemy ? -0.052 : 0.057 * force);
        }
      }
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
      camera.position.set(
        focus.x + Math.sin(shotYaw) * Math.cos(shotPitch) * 21,
        focus.y + Math.sin(shotPitch) * 21,
        focus.z + Math.cos(shotYaw) * Math.cos(shotPitch) * 21,
      );
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      actors.forEach(
        (a) => (a.uniforms.pixels.value = basePixels * zoom * a.root.scale.y),
      );
      for (const label of damageLabels) {
        if (!label.classList.contains("strike") || !label.dataset.target)
          continue;
        const at = project(worldPoint(label.dataset.target));
        label.style.left = at.x + "px";
        label.style.top = at.y - Math.min(38, viewHeight * 0.045) + "px";
      }

      const pressure =
        cue?.kind === "boiler"
          ? Math.sin(Math.PI * 0.5 * clamp(t / contact)) ** 2 *
            (1 - clamp(rel / 0.39))
          : 0;
      actors[3].uniforms.firebox.value =
        breakTime === null
          ? (quiet ? 0.18 : 0.21 * furnacePower.value) +
            pressure * (quiet ? 0.45 : 1.25)
          : 0;
      for (let i = 0; i < vapors.length; i++) {
        const plume = vapors[i],
          local = i < 12,
          venting = cue?.kind === "vent" || cue?.kind === "boiler";
        const flow = (idle * (venting ? 0.8 : 0.39) + i * 0.187) % 1;
        const origin = local
          ? actors[3].root.position
          : new T.Vector3(i % 2 ? 6 : -7, 0, -6);
        plume.visible = !quiet && (!local || breakTime === null);
        plume.position.set(
          origin.x +
            (local ? (i % 2 ? 0.5 : -0.45) : 0) +
            flow * (local ? 0.42 : 0.67) +
            Math.sin(i) * 0.11,
          origin.y + (local ? 3.51 : 0.38) + flow * (local ? 1.55 : 2.4),
          origin.z - (local ? 0.18 : 0) + Math.sin(i + flow) * 0.09,
        );
        plume.scale.setScalar(
          (local ? 0.35 : 0.48) + flow * (venting ? 1.18 : 0.82),
        );
        plume.material.opacity =
          Math.sin(flow * Math.PI) * (local ? 0.22 : 0.23);
        if (local) {
          stackTint.setHex(i % 3 ? 0xc9beb0 : 0x9daeb1);
          plume.material.color.lerpColors(
            stackTint,
            fireTint,
            pressure * (1 - flow),
          );
        }
        plume.material.rotation = i * 0.72 + flow * 0.5;
      }
      if (cue) {
        const from = worldPoint(points[id] ?? "hull"),
          to = worldPoint(targetKey);
        const cast = !enemy && id === 1 && !self;
        if (!enemy && !self) actors[id].weaponPoint(from);
        if (enemy) {
          from.x -= 0.6;
          from.y += 0.05;
        }
        skillEffects.draw(cue, t, from, to, camera, quiet, heroPoint);
        const charge = clamp(t / (contact * 0.62)),
          flight = clamp((t - contact * 0.56) / (contact * 0.44));
        if (pressure && t < contact) {
          flashLight.position.copy(from);
          flashLight.color.setHex(0xff8c32);
          flashLight.intensity = pressure * (quiet ? 0.65 : 2.9);
        }
        if (cast && t < contact) {
          weapon.lerpVectors(from, to, flight);
          weapon.y += Math.sin(flight * Math.PI) * 0.67;
          weapon.z += Math.sin(flight * Math.PI) * 0.29;
          if (!quiet && now - lastSpawn > 0.035) {
            emit(weapon, blue, 4, 0.48, 0.2, 0.29);
            lastSpawn = now;
          }
          flashLight.position.copy(weapon);
          flashLight.color.setHex(blue);
          flashLight.intensity = charge * (quiet ? 1 : 3.6);
        }
        if (rel >= 0 && !impactFired) {
          impactFired = true;
          const victims =
            enemy && !self && cue.targets?.length
              ? cue.targets.map((i) => worldPoint(points[i]))
              : [self ? from : to];
          for (const [slot, impact] of victims.entries()) {
            if (!quiet && !self && cue.kind !== "vent") {
              const blocked = enemy && cue.guarded?.includes(cue.targets[slot]);
              debris.impact(impact, cue, viewWidth < 660, blocked);
            }
            emit(
              impact,
              tint,
              quiet ? 6 : cue.kind === "burst" ? 86 : 42,
              self ? 0.6 : 2.9,
              self ? 1 : 0.4,
              self ? 0.74 : 0.6,
            );
          }
        }
        if (rel >= 0 && rel < 0.49) {
          const u = clamp(rel / 0.49),
            at = self ? from : to;
          if (enemy && !quiet) {
            ring(2, at, 0.16 + u * 1.18, -0.16, (1 - u) * 0.78, tint);
          }
          const floor = at.clone();
          floor.y = 0.042;
          ring(
            4,
            floor,
            0.32 + u * (self ? 1 : 1.67),
            -Math.PI / 2,
            (1 - u) * (quiet ? 0.18 : self ? 0.48 : 0.34),
            tint,
          );
          poolLight.position.copy(floor);
          poolLight.position.y = 0.028;
          poolLight.scale.setScalar(2.8 + u * 1.6);
          poolLight.material.color.setHex(tint);
          poolLight.material.opacity = (1 - u) * (quiet ? 0.18 : 0.65);
          flashLight.position.copy(at);
          flashLight.color.setHex(tint);
          flashLight.intensity =
            (1 - u) ** 2 * (quiet ? 1.2 : signature ? 5.5 : 3.9);
        }
      }
      for (const actor of actors) {
        actor.uniforms.furnacePower.value = furnacePower.value;
        actor.uniforms.lightPower.value = flashLight.intensity * 0.44;
        actor.uniforms.lightCenter.value.copy(flashLight.position);
        actor.uniforms.lightTint.value.copy(flashLight.color);
      }
      // Keep the wet deck's specular highlight below the optical and metalwork effects.
      flashLight.intensity *= 0.29;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          spareParticles.push(p);
          const last = particles.pop();
          if (i < particles.length) particles[i] = last;
          continue;
        }
        p.p.addScaledVector(p.vel, dt);
        p.vel.y -= dt * 2.6;
      }
      particles.forEach((p, i) => {
        p.p.toArray(pos, i * 3);
        color.setHex(p.color).toArray(col, i * 3);
        sizes[i] = p.size * (1 - p.age / p.life);
      });
      pgeo.setDrawRange(0, particles.length);
      for (const attr of Object.values(pgeo.attributes))
        attr.needsUpdate = true;
      const selected = hover ?? snapshot?.target ?? "hull";
      mark.hidden = !allowed(selected);
      if (!mark.hidden) {
        const b = bounds(selected);
        mark.style.left = b.x - b.w / 2 + "px";
        mark.style.top = b.y - b.h / 2 + "px";
        mark.style.width = b.w + "px";
        mark.style.height = b.h + "px";
      }
      if (now - lastMirror > 1 / 24) {
        lastMirror = now;
        mirror.copy(camera);
        mirror.position.y = -camera.position.y;
        mirror.up.set(0, -1, 0);
        mirror.lookAt(focus.x, -focus.y, focus.z);
        mirror.updateMatrixWorld();
        mirrorVP.multiplyMatrices(
          mirror.projectionMatrix,
          mirror.matrixWorldInverse,
        );
        const hidden = [
          hall.floor,
          hall.sheen,
          hall.atmosphere.leaks,
          poolLight,
          activeRing,
          ...shadows,
        ];
        const previousVisibility = hidden.map((mesh) => mesh.visible);
        hidden.forEach((mesh) => (mesh.visible = false));
        const ratio = reflection.width / (viewWidth * renderer.getPixelRatio());
        actors.forEach((a) => (a.uniforms.pixels.value *= ratio));
        renderer.setRenderTarget(reflection);
        renderer.render(scene, mirror);
        renderer.setRenderTarget(null);
        actors.forEach((a) => (a.uniforms.pixels.value /= ratio));
        hidden.forEach((mesh, i) => (mesh.visible = previousVisibility[i]));
      }
      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        foundryBoot.frameReady();
      }
      frameID = requestAnimationFrame(animate);
    }
    stage.classList.add("live");
    field.hidden = false;
    resize();
    new ResizeObserver(resize).observe(field);
    const resume = () => {
      if (visible && !document.hidden && !frameID) {
        previous = performance.now() * 0.001;
        frameID = requestAnimationFrame(animate);
      }
    };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    }).observe(stage);
    document.addEventListener("visibilitychange", resume);
    field.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      cancelAnimationFrame(frameID);
      frameID = 0;
      visible = false;
      stage.classList.remove("live");
      field.hidden = true;
      mark.hidden = true;
      director = null;
      foundryBoot.fail();
    });
    resume();
  }
  start().catch((error) => {
    foundryBoot.fail();
    console.warn("Foundry arena could not initialize", error);
  });
})();

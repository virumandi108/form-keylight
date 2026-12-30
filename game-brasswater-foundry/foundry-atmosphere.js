/* All atmospheric sources are anchored to the painted gallery or the wet deck. */
window.buildFoundryAtmosphere = function (T, hall, gallery, wallMaterial) {
  const time = { value: 0 };
  const fire = { value: 1 };
  const lightTravel = new T.Vector3(-0.57, -0.57, 1);
  const furnace = new T.Vector3(0.37, 0.02, -11.67);

  // Light the molten stream and refract the air just above its mouth. Restrict
  // both to the furnace so the figures and the adjacent ironwork remain sharp.
  wallMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.plantTime = time;
    shader.uniforms.firePower = fire;
    shader.fragmentShader =
      "uniform float plantTime, firePower;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `vec2 wallUV = vUv;
       vec2 vent = (wallUV - vec2(.516,.465)) / vec2(.052,.18);
       float heat = exp(-dot(vent,vent)*1.35);
       wallUV.x += heat*(sin(wallUV.y*103.+plantTime*4.3)
                    + .38*sin(wallUV.y*191.-plantTime*5.1))*.0019;
       vec4 plate = texture2D(map,wallUV);
       float molten = smoothstep(.08,.43,plate.r-max(plate.g,plate.b)*.69);
       float source = exp(-pow(abs(wallUV.x-.515)/.062,2.))
                    * smoothstep(.18,.32,wallUV.y)*(1.-smoothstep(.48,.57,wallUV.y));
       float wakes = sin(wallUV.y*361.+plantTime*2.7
                        +1.8*sin(wallUV.x*71.+plantTime*.45));
       float water = (1.-smoothstep(.17,.27,wallUV.y))*smoothstep(.035,.35,plate.r);
       plate.rgb *= 1.+molten*source*(.18+.35*(firePower-1.))
                        +water*(.16*wakes+.10*(firePower-1.));
       diffuseColor *= plate;`,
      );
  };

  // Extract only the daylight in the five window openings. Mullions, wheels
  // and pipes in the matte cut holes into the same mask that casts the shafts.
  const windows = [
    [0.308, 0.341, 0.59, 0.86],
    [0.403, 0.438, 0.61, 0.89],
    [0.595, 0.644, 0.59, 0.92],
    [0.698, 0.758, 0.61, 0.94],
    [0.927, 0.998, 0.62, 0.972],
  ];
  const aperture = document.createElement("canvas");
  aperture.width = 896;
  aperture.height = 384;
  const ctx = aperture.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(gallery.image, 0, 0, aperture.width, aperture.height);
  const pixels = ctx.getImageData(0, 0, aperture.width, aperture.height);
  const maskPixels = ctx.createImageData(aperture.width, aperture.height);
  for (const [left, right, bottom, top] of windows) {
    for (
      let y = Math.ceil((1 - top) * aperture.height);
      y < (1 - bottom) * aperture.height;
      y++
    ) {
      for (
        let x = Math.ceil(left * aperture.width);
        x < right * aperture.width;
        x++
      ) {
        const k = 4 * (y * aperture.width + x);
        const brightness = Math.min(pixels.data[k + 1], pixels.data[k + 2]);
        const day = Math.max(0, Math.min(1, (brightness - 79) / 134));
        maskPixels.data[k] =
          maskPixels.data[k + 1] =
          maskPixels.data[k + 2] =
            255 * day;
        maskPixels.data[k + 3] = 255;
      }
    }
  }
  ctx.putImageData(maskPixels, 0, 0);
  const mask = new T.CanvasTexture(aperture);
  // March only inside the five sheared window volumes. The orthographic view
  // direction is recomputed for each camera, including the floor reflection.
  const pos = [],
    local = [],
    bounds = [],
    indices = [];
  const distance = 9.5;
  for (const [left, right, bottom, top] of windows) {
    const u0 = left - 0.009,
      v0 = bottom - 0.009,
      du = right - left + 0.018,
      dv = top - bottom + 0.018;
    const zWall = -11.7 + 3.2 * (left + right - 1) ** 2;
    const first = pos.length / 3;
    for (const z of [0, 1]) {
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const d = z * distance;
        pos.push(
          (u0 + du * x - 0.5) * 20.5 + d * lightTravel.x,
          (v0 + dv * y) * 8.7 - 3.4 + d * lightTravel.y,
          zWall + d,
        );
        local.push(x, y, z);
        bounds.push(u0, v0, du, dv);
      }
    }
    for (const [a, b, c, d] of [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ])
      indices.push(
        first + a,
        first + b,
        first + c,
        first + a,
        first + c,
        first + d,
      );
  }
  const rayGeo = new T.BufferGeometry();
  rayGeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  rayGeo.setAttribute("volumeCoord", new T.Float32BufferAttribute(local, 3));
  rayGeo.setAttribute("windowBounds", new T.Float32BufferAttribute(bounds, 4));
  rayGeo.setIndex(indices);
  const rayMat = new T.ShaderMaterial({
    uniforms: {
      aperture: { value: mask },
      slope: { value: lightTravel },
      lengthZ: { value: distance },
      plantTime: time,
      steps: { value: 20 },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 volumeCoord; attribute vec4 windowBounds;
      uniform vec3 slope; uniform float lengthZ;
      varying vec3 entry, march; varying vec4 rect;
      void main(){
        entry=volumeCoord; rect=windowBounds;
        vec3 viewRay=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        march=vec3((viewRay.xy-viewRay.z*slope.xy)/(vec2(20.5,8.7)*rect.zw),viewRay.z/lengthZ);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D aperture; uniform float plantTime,steps,lengthZ; uniform vec3 slope;
      varying vec3 entry,march; varying vec4 rect;
      void main(){
        vec3 remaining=mix(-entry,1.-entry,step(vec3(0.),march));
        vec3 distanceToFace=abs(remaining)/max(abs(march),vec3(.00001));
        float path=min(distanceToFace.x,min(distanceToFace.y,distanceToFace.z));
        float stride=path/steps, light=0.;
        for(int i=0;i<20;i++){
          if(float(i)>=steps) break;
          vec3 p=entry+march*((float(i)+.5)*stride);
          vec2 apertureUV=rect.xy+p.xy*rect.zw;
          float height=apertureUV.y*8.7-3.4+p.z*lengthZ*slope.y;
          float openPane=texture2D(aperture,apertureUV,1.5+p.z*2.4).r;
          float lowerEdge=smoothstep(-.48,.4,height);
          float fall=1.-smoothstep(.52,1.,p.z);
          light+=openPane*fall*lowerEdge;
        }
        float haze=.95+.05*sin(entry.x*2.+entry.y*2.+plantTime*.31);
        float energy=1.-exp(-light*stride*.64);
        gl_FragColor=vec4(.62,.84,.90,energy*.85*haze);
      }`,
  });
  const rays = new T.Mesh(rayGeo, rayMat);
  rays.renderOrder = -3;
  hall.add(rays);

  // A single point batch for rising clinker, suspended silver dust and water
  // thrown from the two distant outlets. Each seed animates entirely on GPU.
  const total = 228;
  const seeds = new Float32Array(total * 4),
    kinds = new Float32Array(total);
  let seed = 857;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < total; i++) {
    kinds[i] = i % 6 < 2 ? 0 : i % 6 < 5 ? 1 : 2;
    for (let j = 0; j < 4; j++) seeds[4 * i + j] = random();
  }
  const airGeo = new T.BufferGeometry();
  airGeo.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(total * 3), 3),
  );
  airGeo.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  airGeo.setAttribute("kind", new T.BufferAttribute(kinds, 1));
  const airMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      plantTime: time,
      pixelScale: { value: 80 },
      furnace: { value: furnace },
    },
    vertexShader: `attribute vec4 seed; attribute float kind; uniform float plantTime,pixelScale;
      uniform vec3 furnace; varying vec3 tint; varying float alpha,shape;
      void main(){
        float p=fract(seed.x+plantTime*(.13+seed.w*.17)), w=seed.y*6.283;
        vec3 at; float size; shape=kind;
        if(kind<.5){
          at=furnace+vec3((seed.z-.5)*.8 + sin(w+p*6.)*p*.43 - p*p*.63,
               p*(2.4+seed.y*2.2)-.37, p*(.9+seed.z)+.55);
          size=.036+seed.z*.043;
          tint=mix(vec3(1.,.22,.034),vec3(1.,.85,.46),1.-p*p);
        }else if(kind<1.5){
          at=vec3((seed.y-.5)*17.+sin(w+plantTime*.21)*.28,
            .15+p*5.6,-8.7+seed.z*9.9+sin(w+plantTime*.18)*.17);
          size=.021+.044*seed.w;
          tint=mix(vec3(.23,.47,.49),vec3(.69,.91,.93),seed.w);
        }else{
          p=fract(seed.x+plantTime*(.55+seed.w*.32));
          float side=seed.z>.5?1.:-1.;
          at=vec3(side>0.?4.05:-6.55,-1.05,-10.4);
          at+=vec3((seed.w-.5)*.66+side*.64*p,
            p*(1.-p)*(1.4+seed.y*2.8),.55+p*(.6+seed.w));
          size=.028+seed.y*.026; tint=vec3(.55,.9,.97);
        }
        alpha=smoothstep(0.,.13,p)*(1.-smoothstep(.64,1.,p));
        if(kind>.5 && kind<1.5)alpha*=.36+.35*seed.w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
        gl_PointSize=clamp(size*pixelScale,1.5,9.);
      }`,
    fragmentShader: `varying vec3 tint; varying float alpha,shape;
      void main(){vec2 p=gl_PointCoord-.5;
        p.x+=shape<.5?p.y*.28:0.;
        float d=length(p*vec2(shape<.5?2.75:2.,1.9));
        float a=1.-smoothstep(.13,1.,d);
        gl_FragColor=vec4(tint,alpha*a*a);}`,
  });
  const air = new T.Points(airGeo, airMat);
  air.frustumCulled = false;
  hall.add(air);

  // Intermittent condensation strikes the same deck point as its two ripples.
  const leaks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { plantTime: time },
      side: T.DoubleSide,
      vertexShader: `uniform float plantTime; varying vec2 xy; varying float phase,drop;
      void main(){vec4 leak=instanceMatrix[0]; vec4 timing=instanceMatrix[1];
        float p=fract(timing.x+plantTime*timing.y);
        vec3 at=leak.xyz; xy=uv-.5; drop=timing.z; phase=p;
        if(drop>.5){
          at.y+=3.7*(1.-pow(min(p/.5,1.),2.));
          vec4 mv=modelViewMatrix*vec4(at,1.);
          mv.xy+=position.xy*vec2(.025,.06+.27*p);
          gl_Position=projectionMatrix*mv;
        }else{
          float r=.04+sqrt(max(0.,p-.5)*2.)*leak.w;
          at.xz+=position.xy*r*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
        }}`,
      fragmentShader: `varying vec2 xy; varying float phase,drop;
      void main(){float d=length(xy)*2.;float a;
        if(drop>.5) a=(1.-smoothstep(.3,1.,d))*smoothstep(.12,.27,phase)*(1.-step(.5,phase));
        else{float u=max(0.,phase-.5)*2.; float ring=1.-smoothstep(.018,.065,abs(d-.91));
          float echo=(1.-smoothstep(.016,.049,abs(d-.64)))*smoothstep(.08,.35,u)*.56;
          a=(ring+echo)*smoothstep(0.,.09,u)*(1.-u)*(1.-u);}
        gl_FragColor=vec4(.58,.87,.95,a*.66);}`,
    }),
    12,
  );
  const leakLocations = [
    [-6.1, -2.85],
    [-1.05, -3.12],
    [5.8, -2.68],
    [-4.3, 3.6],
    [1.85, 3.25],
    [6.8, 1.04],
  ];
  leakLocations.forEach(([x, z], i) => {
    for (let type = 0; type < 2; type++) {
      const matrix = new T.Matrix4();
      matrix.elements.splice(
        0,
        8,
        x,
        0.035,
        z,
        0.41 + random() * 0.32,
        i * 0.193,
        0.24 + i * 0.023,
        type,
        0,
      );
      leaks.setMatrixAt(i * 2 + type, matrix);
    }
  });
  leaks.frustumCulled = false;
  leaks.material.forceSinglePass = true;
  hall.add(leaks);
  return {
    lightDirection: lightTravel.clone().normalize().negate(),
    resize(pixels, compact) {
      airMat.uniforms.pixelScale.value = pixels;
      airGeo.setDrawRange(0, compact ? 132 : total);
      rayMat.uniforms.steps.value = compact ? 12 : 20;
    },
    update(t, quiet) {
      time.value = t;
      fire.value =
        1 +
        0.095 * Math.sin(2.17 * t) +
        0.054 * Math.sin(4.81 * t + 0.8) +
        0.03 * Math.sin(7.7 * t);
      leaks.visible = air.visible = !quiet;
      return fire.value;
    },
    leaks,
  };
};

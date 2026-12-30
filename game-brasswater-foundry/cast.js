/* Oriented, textured surface splats, with a light two-joint skin on each sample. */
window.loadFoundryActor = async function (T, name, source) {
  const bytes = Uint8Array.from(atob(source.packed), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const data = new DataView(await new Response(stream).arrayBuffer());
  const count = source.count,
    positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 3),
    joints = new Float32Array(count * 3);
  let minX = Infinity,
    maxX = -Infinity;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      positions[i * 3 + k] = data.getInt16(i * 12 + k * 2, true) / 4096;
      normals[i * 3 + k] = data.getInt8(i * 12 + 6 + k) / 127;
      colors[i * 3 + k] = data.getUint8(i * 12 + 9 + k);
    }
    minX = Math.min(minX, positions[i * 3]);
    maxX = Math.max(maxX, positions[i * 3]);
  }
  const width = maxX - minX,
    h = source.height;
  // Joint guides in front-elevation coordinates. Their influence blends at elbows and hems.
  const guides = {
    wren: [
      [0.48, 0.54, 0.5, 0.69, 0.21],
      [0.52, 0.76, 0.55, 0.94, 0.12],
      [0.33, 0.68, 0.3, 0.53, 0.09],
      [0.36, 0.54, 0.87, 0.62, 0.057],
      [0.42, 0.42, 0.14, 0.095, 0.115],
      [0.53, 0.41, 0.65, 0.1, 0.11],
      [0.49, 0.55, 0.28, 0.25, 0.12],
    ],
    oda: [
      [0.46, 0.51, 0.5, 0.66, 0.2],
      [0.47, 0.68, 0.48, 0.84, 0.13],
      [0.37, 0.64, 0.22, 0.45, 0.1],
      [0.65, 0.19, 0.78, 0.87, 0.065],
      [0.46, 0.42, 0.28, 0.075, 0.1],
      [0.51, 0.44, 0.62, 0.08, 0.1],
      [0.46, 0.53, 0.31, 0.28, 0.15],
    ],
    tamsin: [
      [0.47, 0.51, 0.5, 0.69, 0.19],
      [0.52, 0.76, 0.53, 0.94, 0.15],
      [0.36, 0.67, 0.33, 0.54, 0.1],
      [0.36, 0.57, 0.88, 0.48, 0.09],
      [0.39, 0.42, 0.14, 0.08, 0.1],
      [0.53, 0.42, 0.69, 0.08, 0.1],
      [0.35, 0.78, 0.29, 0.88, 0.08],
    ],
    warden: [
      [0.44, 0.43, 0.56, 0.73, 0.42],
      [0.43, 0.61, 0.57, 0.91, 0.24],
      [0.25, 0.5, 0.08, 0.13, 0.16],
      [0.65, 0.48, 0.54, 0.12, 0.18],
      [0.77, 0.42, 0.9, 0.1, 0.13],
      [0.35, 0.38, 0.26, 0.1, 0.12],
      [0.54, 0.32, 0.48, 0.09, 0.1],
    ],
  };
  const anchors = guides[name];
  for (let i = 0; i < count; i++) {
    const x = (positions[i * 3] - minX) / width,
      y = positions[i * 3 + 1] / h;
    let best = 0,
      next = 0,
      first = Infinity,
      second = Infinity;
    for (let k = 0; k < anchors.length; k++) {
      const [x1, y1, x2, y2, r] = anchors[k],
        dx = x2 - x1,
        dy = y2 - y1;
      const t = Math.max(
        0,
        Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)),
      );
      const dist = ((x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2) / (r * r);
      if (dist < first) {
        second = first;
        next = best;
        first = dist;
        best = k;
      } else if (dist < second) {
        second = dist;
        next = k;
      }
    }
    // The shaft and head are one rigid object even where a free hand crosses them.
    joints[i * 3] = best;
    joints[i * 3 + 1] = next;
    joints[i * 3 + 2] =
      1 / (1 + Math.exp(Math.min(16, (second - first) * 3.7)));
  }
  const geometry = new T.BufferGeometry();
  for (const [key, attr] of [
    ["position", positions],
    ["normal", normals],
    ["binding", joints],
    ["color", colors],
  ])
    geometry.setAttribute(key, new T.BufferAttribute(attr, 3, key === "color"));
  geometry.computeBoundingSphere();
  const matrices = anchors.map(() => new T.Matrix4());
  const pivots = anchors.map(
    ([x, y]) => new T.Vector3(minX + x * width, y * h, 0),
  );
  const uniforms = {
    bones: { value: matrices },
    radius: { value: source.radius },
    pixels: { value: 80 },
    flash: { value: 0 },
    marked: { value: 0 },
    lightCenter: { value: new T.Vector3() },
    lightTint: { value: new T.Color() },
    lightPower: { value: 0 },
    furnacePower: { value: 1 },
    firebox: { value: 0 },
    fade: { value: 1 },
    broken: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexColors: true,
    vertexShader: `
      attribute vec3 binding;
      uniform mat4 bones[7];
      uniform float radius,pixels,flash,marked,fade,broken;
      uniform vec3 lightCenter,lightTint;
      uniform float lightPower, furnacePower, firebox;
      varying vec3 ink,conic;
      varying float size;
      void main(){
        mat4 skin=bones[int(binding.x)]*(1.-binding.z)+bones[int(binding.y)]*binding.z;
        vec4 local=skin*vec4(position,1.);
        float seed=fract(sin(dot(floor(position*6.),vec3(36.4,78.2,17.9)))*11823.83);
        local.xyz+=vec3((seed-.5)*1.5,seed*.9-broken*1.9,sin(seed*16.))*broken;
        vec4 mv=modelViewMatrix*local;
        gl_Position=projectionMatrix*mv;
        vec3 n=normalize(normalMatrix*mat3(skin)*normal);
        float s=radius*pixels;
        vec2 v=n.xy;
        float a=s*s*(1.-.66*v.x*v.x)+.20,b=-s*s*.66*v.x*v.y,c=s*s*(1.-.66*v.y*v.y)+.20;
        conic=vec3(c,-b,a)/max(.001,a*c-b*b);
        size=ceil(4.8*sqrt(s*s+.21))+1.;gl_PointSize=size;
        float key=smoothstep(-.7,.9,dot(n,normalize(vec3(-.40,.72,.55))));
        float rim=pow(1.-abs(n.z),3.);
        ink=color*(.81+.28*key)+rim*(vec3(.045,.029,.013)+marked*vec3(.40,.25,.045));
        vec3 worldN=normalize(mat3(modelMatrix)*mat3(skin)*normal);
        float brassEdge=max(0.,dot(worldN,normalize(vec3(.10,-.05,-1.))));
        float skylight=max(0.,dot(worldN,normalize(vec3(.57,.57,-1.))));
        ink+=rim*(vec3(.14,.052,.012)*brassEdge*furnacePower+vec3(.043,.094,.112)*skylight);
        if(firebox>.001){
          float grate=smoothstep(.25,.59,color.r-color.b)*smoothstep(.24,.61,color.g)
                     *(1.-smoothstep(.30,.55,color.b));
          ink+=vec3(.50,.21,.035)*firebox*grate;
        }
        if(lightPower>.005){
          vec3 ray=lightCenter-(modelMatrix*local).xyz;
          float d2=max(dot(ray,ray),.03);
          float facing=max(0.,dot(worldN,ray*inversesqrt(d2)));
          ink+=lightTint*lightPower*(.12+.65*facing+.19*rim)/(1.+1.15*d2);
        }
        ink=mix(ink,vec3(1.,.88,.65),flash)*fade;
        if(broken>seed*.72+.28 || fade<.01){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}
      }`,
    fragmentShader: `
      varying vec3 ink,conic; varying float size;
      void main(){
        vec2 d=(gl_PointCoord-.5)*size;d.y=-d.y;
        if(dot(d*d,conic.xz)+2.*d.x*d.y*conic.y>4.65)discard;
        gl_FragColor=vec4(ink,1.);
      }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  const root = new T.Group();
  root.add(points);
  const q = new T.Quaternion(),
    e = new T.Euler(),
    shift = new T.Vector3(),
    unit = new T.Vector3(1, 1, 1);
  function bone(i, rx, ry, rz, dy = 0) {
    const pivot = pivots[i];
    q.setFromEuler(e.set(rx, ry, rz));
    shift.copy(pivot).applyQuaternion(q).multiplyScalar(-1).add(pivot);
    shift.y += dy;
    matrices[i].compose(shift, q, unit);
  }
  const toolGuide = anchors[3];
  const toolTip = new T.Vector3(
    minX + toolGuide[2] * width,
    toolGuide[3] * h,
    0.16,
  );
  function weaponPoint(out) {
    return out
      .copy(toolTip)
      .applyMatrix4(matrices[3])
      .applyMatrix4(root.matrixWorld);
  }
  return { root, points, uniforms, bone, weaponPoint, width, height: h };
};

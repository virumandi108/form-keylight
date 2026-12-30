/* The lantern flames: not a sprite, a small box whose shader marches 28 steps through procedural noise
   to draw a flickering volume of fire, plus a point light that flickers with it.
   (Original note: a depth-tested flame volume inside each lantern, with a stone-occluded firebox.) */
export function createLanternFire(lantern, phase) {
  const bowlMaterial = new THREE.MeshStandardMaterial({ color: "#28201a", roughness: 0.8, metalness: 0.55 });
  const bowlProfile = [
    [0, 0],
    [0.075, 0],
    [0.115, 0.025],
    [0.135, 0.075],
    [0.115, 0.075],
    [0.095, 0.045],
    [0, 0.045],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 24), bowlMaterial);
  bowl.position.set(0, 1.01, 0.08);
  lantern.add(bowl);
  const coalMaterial = new THREE.MeshStandardMaterial({
    color: "#662211",
    emissive: "#eb4510",
    emissiveIntensity: 1.4,
    roughness: 1,
  });
  const coal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 8), coalMaterial);
  coal.scale.y = 0.2;
  coal.position.set(0, 1.065, 0.08);
  coal.userData.skipMask = true;
  lantern.add(coal);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    uniforms: { uTime: { value: 0 }, uPhase: { value: phase }, uEye: { value: new THREE.Vector3() } },
    vertexShader: `
 varying vec3 vLocal;void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 precision highp float;varying vec3 vLocal;uniform vec3 uEye;uniform float uTime;uniform float uPhase;
 float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){
  vec3 ray=normalize(vLocal-uEye);vec3 inv=1./(ray+vec3(.00001));vec3 a=(-.5-vLocal)*inv,b=(.5-vLocal)*inv;vec3 farHit=max(a,b);float distance=max(0.,min(farHit.x,min(farHit.y,farHit.z)));float stepSize=distance/28.;vec4 acc=vec4(0.);float time=uTime+uPhase;
  for(int i=0;i<28;i++){
   vec3 p=vLocal+ray*(float(i)+.5)*stepSize;float h=p.y+.5;
   vec3 flow=vec3(p.x*6.,h*4.-time*2.6,p.z*6.+uPhase);
   float n=noise(flow)*.67+noise(flow*2.03+4.1)*.33;
   vec2 lean=vec2(sin(h*7.5-time*3.1),cos(h*5.2-time*2.3+uPhase))*h*h*.14;
   float radius=(.31*pow(max(0.,1.-h),.72)+.015)*(1.+(n-.5)*.8);
   float r=length(p.xz-lean)/max(radius,.015);
   float shape=(1.-smoothstep(.3,1.1,r))*smoothstep(0.,.075,h)*(1.-smoothstep(.7,1.,h+(n-.5)*.28));
   shape*=smoothstep(.12,.55,n+(1.-h)*.35);
   float thermal=clamp((1.-r*.6)*(1.-h*.42),0.,1.);
   vec3 color=mix(vec3(1.7,.08,.002),vec3(4.4,1.3,.055),smoothstep(.2,.72,thermal));
   color=mix(color,vec3(7.,4.2,1.05),smoothstep(.72,.96,thermal));
   float alpha=1.-exp(-shape*stepSize*12.);acc.rgb+=(1.-acc.a)*alpha*color;acc.a+=(1.-acc.a)*alpha;
  }
  if(acc.a<.008)discard;gl_FragColor=vec4(acc.rgb/max(acc.a,.001),acc.a);
 }
 `,
  });
  const flame = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  flame.scale.set(0.46, 0.46, 0.42);
  flame.position.set(0, 1.29, 0.08);
  flame.userData.skipMask = true;
  flame.renderOrder = 1;
  lantern.add(flame);
  const light = new THREE.PointLight("#ff963a", 2, 3.5, 2);
  light.position.set(0, 1.26, 0.12);
  lantern.add(light);
  const eye = new THREE.Vector3();
  return {
    update(camera, time) {
      material.uniforms.uTime.value = time;
      eye.copy(camera.position);
      flame.worldToLocal(eye);
      material.uniforms.uEye.value.copy(eye);
      const flicker =
        0.83 +
        0.1 * Math.sin(time * 8.7 + phase) +
        0.06 * Math.sin(time * 17.3 + phase * 2) +
        0.04 * Math.sin(time * 29.1 + phase);
      light.intensity = 2.6 * flicker;
      coalMaterial.emissiveIntensity = 1.25 * flicker;
    },
    mask(hide) {
      flame.visible = coal.visible = !hide;
    },
  };
}

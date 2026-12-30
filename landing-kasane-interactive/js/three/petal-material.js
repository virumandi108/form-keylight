/* The sakura petal material: a standard material patched so light from behind shines through the petal
   (warm translucency) with a soft rim. Used by the trees, the falling petals and the page-wide petals.
   (Original note: thin floral tissue receives warm transmitted light from the same scene sun.) */
export function createPetalMaterial(map, vertexColors = false) {
  const bump = map.clone();
  bump.encoding = THREE.LinearEncoding;
  bump.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.018,
    vertexColors,
    roughness: 0.44,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec3 petalWorld;\n" + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
 vec4 pw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 pw=instanceMatrix*pw;
 #endif
 petalWorld=(modelMatrix*pw).xyz;`,
    );
    s.fragmentShader = "varying vec3 petalWorld;\n" + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
 vec3 petalSun=normalize((viewMatrix*vec4(.57,.46,-.68,0.)).xyz);
 float transmitted=pow(max(0.,dot(-normal,petalSun)),1.35);
 float thinness=smoothstep(.10,.86,vUv.y);
 float tissueMask=1.;
 #ifdef USE_COLOR
 tissueMask=smoothstep(.22,.78,min(vColor.r,min(vColor.g,vColor.b)));
 #endif
 float canopyLight=.65+1.35*smoothstep(-5.,10.,petalWorld.x)*smoothstep(0.,6.,petalWorld.y);
 float rim=pow(1.-abs(dot(normal,geometry.viewDir)),2.);
 reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.65,.88,.46)*transmitted*thinness*canopyLight*tissueMask;
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.12,.07,.065)*tissueMask;
 reflectedLight.directSpecular+=vec3(.24,.12,.055)*rim*transmitted*canopyLight*tissueMask;
 `,
    );
  };
  m.customProgramCacheKey = () => "sakura-tissue-v4";
  return m;
}

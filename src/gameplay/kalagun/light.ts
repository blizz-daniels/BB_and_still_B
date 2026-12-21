import { wet } from "./surfaces";
import * as T from "three";
import { CSM } from "three/addons/csm/CSM.js";
import type { DayNight } from "../../engine/tyron/day-night";

// Premultiplied linear radiance. Use one prefiltered panorama across the district;
// the moving directional source supplies the sharper specular lobe.
function horizon() {
  const pixels = new Uint8Array(256 * 128 * 4);
  for (let x = 0; x < 256; x++)
    for (let y = 0; y < 128; y++) {
      const u = y / 128,
        v = Math.max(0, u - 0.5) * 2;
      const col =
        u < 0.47
          ? [0.31, 0.185, 0.092]
          : u < 0.525 + 0.062 * Math.sin(Math.floor(x / 6) * 8)
            ? [0.17, 0.135, 0.095]
            : [0.86 - 0.74 * v, 0.83 - 0.52 * v, 0.79 - 0.12 * v];
      pixels.set([...col.map((c) => 255 * c), 255], 4 * (y * 256 + x));
    }
  const map = new T.DataTexture(pixels, 256, 128);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}
export function lighting(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
  tier: number,
  sky: DayNight,
) {
  const chunks = {
    lights_fragment_begin: T.ShaderChunk.lights_fragment_begin,
    lights_pars_begin: T.ShaderChunk.lights_pars_begin,
  };
  const csm =
    tier >= 3
      ? new CSM({
          camera,
          parent: scene,
          cascades: tier === 4 ? 3 : 2,
          maxFar: tier === 4 ? 92 : 69,
          shadowMapSize: sun.shadow.mapSize.x,
          shadowBias: -0.00018,
          lightMargin: 48,
        })
      : null;
  if (csm) {
    scene.remove(sun);
    for (const l of csm.lights) l.shadow.normalBias = 0.023;
  } else {
    const cam = sun.shadow.camera;
    const r = tier === 2 ? 23 : 16;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r;
    cam.updateProjectionMatrix();
    sun.shadow.bias = -0.00022;
    sun.shadow.normalBias = 0.03;
  }
  const probe = tier ? horizon() : null;
  if (probe) scene.environment = probe;
  let fov = -1,
    aspect = -1,
    far = -1;
  const hdr = tier >= 2 && renderer.extensions.has("EXT_color_buffer_float");
  const target = hdr
    ? new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(1, 1) })
    : null;
  const screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    colour: { value: target?.texture },
    depthBuf: { value: target?.depthTexture },
    pixel: { value: new T.Vector2() },
    light: { value: new T.Vector3() },
    nearFar: { value: new T.Vector2() },
    heat: { value: new T.Vector2() },
    sunset: { value: 0 },
    vp: { value: new T.Matrix4() },
    invProj: { value: camera.projectionMatrixInverse },
    cameraWorld: { value: camera.matrixWorld },
  };
  const post = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 st;
 uniform sampler2D colour,depthBuf;
 uniform vec2 pixel,nearFar,heat;
 uniform vec3 light;
 uniform float sunset;
 uniform mat4 invProj,cameraWorld,vp;
 ${wet}
 float zAt(vec2 uv){
   float d=texture2D(depthBuf,uv).x;
   return nearFar.x*nearFar.y/(nearFar.y+d*(nearFar.x-nearFar.y));
 }
 void main(){
   vec2 uv=st;
   float z=zAt(uv);
   if(z>10.&&z<nearFar.y-.4){
    vec4 v=invProj*vec4(st*2.-1.,1.,1.);
    vec3 p=(cameraWorld*vec4(v.xyz*(-z/v.z),1.)).xyz;
    float road=abs(p.z-399.+(p.x-210.)*.10976);
    uv.x+=.0017*heat.y*sin(uv.y*491.+heat.x*6.)*smoothstep(12.,39.,z)*(1.-smoothstep(.2,2.,p.y))*(1.-smoothstep(2.8,5.,road));
   }
   vec3 base=texture2D(colour,uv).rgb;
   if(z<48.){
     vec4 pv=invProj*vec4(st*2.-1.,1.,1.);
     vec3 p=(cameraWorld*vec4(pv.xyz*(-z/pv.z),1.)).xyz;
     float water=waterAt(p);
     float floorY=max(0.,1.-abs(p.x-272.)/12.)*.36;
     if(water>.02&&abs(p.y-floorY)<.05){
       vec3 ray=reflect(normalize(p-cameraWorld[3].xyz),vec3(0.,1.,0.));
       for(int j=1;j<=${tier > 2 ? 24 : 12};j++){
         float distK=.078*float(j*j);
         vec4 clip=vp*vec4(p+ray*distK,1.);
         vec2 pos=clip.xy/clip.w*.5+.5;
         if(min(pos.x,pos.y)<.01||max(pos.x,pos.y)>.99)break;
         float hit=clip.w-zAt(pos);
         if(hit>0.&&hit<.34+.17*distK){
           base=mix(base,texture2D(colour,pos).rgb,water*.56);break;
         }
       }
     }
   }
   float ao=0.;vec3 glow=vec3(0.);
   for(int i=0;i<${tier > 2 ? 8 : 5};i++){
     float a=float(i)*2.39996;
     vec2 d=vec2(cos(a),sin(a))*pixel;
     float dz=z-zAt(uv+d*clamp(49./z,1.,8.));
     ao+=smoothstep(.021,.15,dz)*(1.-smoothstep(.22,1.07,dz));
     glow+=max(texture2D(colour,uv+d*(3.+float(i))).rgb-1.18,0.);
   }
   base=base*(1.-ao*${tier > 2 ? ".039" : ".06"})+glow*${tier > 2 ? ".022" : ".03"};
   vec2 delta=light.xy-st;float len=length(delta);
   if(light.z>.005){
    float clear=0.;
    const int steps=${tier > 2 ? 16 : 9};
    for(int i=0;i<steps;i++){
      float f=float(i)/float(steps);
      clear+=step(.999994,texture2D(depthBuf,st+delta*f*.68).x)*(1.-f*.65);
    }
    float disc=step(.999994,texture2D(depthBuf,light.xy).x);
    vec2 ghost=st-(vec2(.5)-.56*(light.xy-.5));
    float flare=(.09*exp(-length(ghost)*25.)+.28*exp(-len*8.))*disc;
    base+=light.z*vec3(1.,.68,.31)*(flare+clear/float(steps)*.54*exp(-len*4.8));
   }
   base*=mix(vec3(1.,1.,1.),vec3(1.055,.997,.965),sunset);
   base*=1.055-.44*dot(st-.5,st-.5);
   gl_FragColor=vec4(base,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb=clamp((gl_FragColor.rgb-.45)*1.034+.45,0.,1.);
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  screen.add(quad);
  const dir = new T.Vector3(),
    screenSun = new T.Vector3();
  renderer.info.autoReset = false;
  let exposure = 1;
  return {
    csm,
    render(seconds: number, inside: boolean, reduce: boolean) {
      camera.updateMatrixWorld();
      scene.environmentIntensity = 0.041 + 0.28 * sky.daylight;
      if (csm) {
        if (fov !== camera.fov || aspect !== camera.aspect || far !== camera.far) {
          fov = camera.fov;
          aspect = camera.aspect;
          far = camera.far;
          csm.updateFrustums();
        }
        csm.lightDirection.subVectors(sun.target.position, sun.position).normalize();
        for (const l of csm.lights) {
          l.intensity = sun.intensity;
          l.color.copy(sun.color);
        }
        csm.update();
      }
      exposure = T.MathUtils.damp(exposure, (inside ? 1.21 : 0.94) + 0.14 * (1 - sky.daylight), 2.8, seconds);
      renderer.toneMappingExposure = exposure;
      renderer.info.reset();
      if (!target) {
        renderer.render(scene, camera);
        return;
      }
      const { width, height } = renderer.domElement;
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      const forward = camera.getWorldDirection(dir).dot(sky.sunDirection);
      screenSun.copy(camera.position).addScaledVector(sky.sunDirection, 30).project(camera);
      uniforms.light.value.set(
        0.5 + 0.5 * screenSun.x,
        0.5 + 0.5 * screenSun.y,
        reduce || forward < 0.3 || Math.abs(screenSun.x) > 1.06 || Math.abs(screenSun.y) > 1.06 ? 0 : sky.daylight,
      );
      uniforms.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      uniforms.nearFar.value.set(camera.near, camera.far);
      uniforms.sunset.value = 1 - Math.min(1, Math.abs(sky.sunDirection.y) * 2);
      uniforms.pixel.value.set(1 / width, 1 / height);
      uniforms.heat.value.set(sky.time * 2880, reduce ? 0 : T.MathUtils.smoothstep(sky.sunDirection.y, 0.64, 0.9));
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, lens);
    },
    dispose() {
      quad.geometry.dispose();
      post.dispose();
      target?.dispose();
      scene.environment = null;
      probe?.dispose();
      if (csm) {
        for (const light of csm.lights) light.shadow.dispose();
        csm.remove();
        csm.dispose();
        Object.assign(T.ShaderChunk, chunks);
      }
    },
  };
}

import * as T from "three";
import { createLead } from "../../gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../gameplay/characters/wardrobe-schema";
import { evening, skyline } from "./skyline";
import {
  graphicsPresets,
  type GraphicsPresetName,
} from "../../engine/rendering/graphics-presets";

// Pose independent copies of the two production rigs. No animation tracks
// or bind matrices are modified. World axes are +Y up and -Z toward Kala.
function cast(scene: T.Scene, sun: T.Vector3) {
  const standing = createLead("charles", defaultWardrobe.charles);
  const sitting = createLead("reggie", defaultWardrobe.reggie);
  for (const { root, body } of [standing, sitting]) {
    scene.add(root);
    body.material.customProgramCacheKey = () => "rooftop-rim";
    body.material.onBeforeCompile = (shader) => {
      shader.uniforms.sun = { value: sun };
      shader.fragmentShader =
        "uniform vec3 sun;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
       vec3 axis=mat3(viewMatrix)*sun;
       float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
       float hit=smoothstep(-.055,.55,dot(normal,axis));
       float sky=max(normal.y,0.);
       outgoingLight=vec3(.003,.0026,.008)+diffuseColor.rgb*.006
        + vec3(.007,.005,.014)*sky
        +vec3(1.,.287,.061)*(hit*.75+edge*.35*max(.1,normal.x+.45));
       #include <opaque_fragment>`,
        );
    };
  }
  const a = standing.rig.joint,
    b = sitting.rig.joint;
  standing.root.position.set(0.43, 0, -0.065);
  standing.root.rotation.y = -0.23;
  a("hipR").rotation.z = 0.09;
  a("hipL").rotation.z = -0.065;
  a("footR").rotation.y = -0.2;
  a("footL").rotation.y = 0.12;
  a("shoulderL").rotation.set(-0.17, 0, 0.28);
  a("elbowL").rotation.set(0.76, -0.04, 0.66);
  a("shoulderR").rotation.set(-0.04, 0.08, -0.31);
  a("elbowR").rotation.set(0.22, 0, -0.09);
  a("chest").rotation.z = -0.046;
  a("neck").rotation.x = 0.025;
  sitting.root.position.set(-0.6, 0.131 - b("pelvis").position.y, -0.19);
  sitting.root.rotation.y = 0.55;
  b("lowerSpine").rotation.x = 0.2;
  b("chest").rotation.x = -0.075;
  b("neck").rotation.x = -0.13;
  b("hipL").rotation.set(2.26, 0.61, 0.04, "YXZ");
  b("kneeL").rotation.x = -1.76;
  b("footL").rotation.x = -0.48;
  b("hipR").rotation.x = 1.55;
  b("kneeR").rotation.x = -1.46;
  b("shoulderR").rotation.set(-0.41, -0.1, -0.19);
  b("elbowR").rotation.set(-0.06, 0, 0.03);
  b("handR").rotation.x = -1.06;
  b("shoulderL").rotation.set(1.09, 0.07, 0.29, "YXZ");
  b("elbowL").rotation.set(-0.95, 0, 0.28);
  return (t: number) => {
    a("lowerSpine").rotation.x = 0.01 * Math.sin(t * 1.74);
    a("head").rotation.y = -0.28 + 0.13 * Math.sin(0.44 * t);
    b("head").rotation.y = -0.46 - 0.16 * Math.sin(0.34 * t);
    b("neck").rotation.x = -0.15 + 0.035 * Math.sin(0.65 * t);
    b("kneeR").rotation.x = -1.46 + 0.075 * Math.sin(1.3 * t);
  };
}

function roof(scene: T.Scene) {
  const geo = new T.BoxGeometry();
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec3 n,p;void main(){
     n=normal;p=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `varying vec3 n,p;
   void main(){
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     float stripe=1.-smoothstep(.0,.017,abs(fract(p.x*.93-.14)-.5));
     float top=max(0.,n.y);
     float d=abs(p.x-.43+p.z*.42);
     float shadow=(1.-smoothstep(.15,.28,d))+(1.-smoothstep(.23,.58,abs(p.x+.6+p.z*.42)));
     vec3 c=vec3(.054,.045,.096)+(.32*grain+.68)*vec3(.056,.044,.049);
     c+=vec3(.178,.074,.035)*exp(-abs(p.y)*4.);
     c+=top*vec3(.61,.29,.14)*(.79+grain*.21)*(1.-clamp(shadow,0.,.97));
     c*=1.-.39*stripe;
     if(n.x<-.5)c*=.49;
     if(p.y<-.20 && top<.5)c*=.44;
     if(p.z>.68)c*=.37;
     gl_FragColor=vec4(c,1.);
   }`,
  });
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    scene.add(m);
  };
  block(3.34, -0.09, 0.075, 9.7, 0.18, 1.11);
  block(3.39, -0.208, 0.08, 9.54, 0.065, 1);
  block(3.39, -0.69, 0.12, 9.5, 0.9, 0.86);
  block(3.36, -1.12, 1.27, 9.74, 0.11, 3.62);
  block(3.42, -4.64, 1.32, 9.51, 7, 3.4);
}

function birds(scene: T.Scene) {
  const group = new T.Group();
  scene.add(group);
  const shape = new T.BufferGeometry();
  shape.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, 0.36, 0.23, 0, 0.22, 0, 0.06, 0.36, 0.23, 0, 1, 0.13, 0, 0.22,
        0, 0.06,
      ],
      3,
    ),
  );
  const mat = new T.MeshBasicMaterial({
    color: 0x47263a,
    fog: false,
    side: T.DoubleSide,
  });
  const flock = Array.from({ length: 9 }, (_, i) => {
    const bird = new T.Group();
    group.add(bird);
    const wing = new T.Mesh(shape, mat),
      other = wing.clone();
    other.scale.x = -1;
    bird.add(wing, other);
    bird.scale.setScalar(0.55 + 0.38 * Math.sin(i * 29) ** 2);
    return { bird, wing, other };
  });
  return (t: number) =>
    flock.forEach(({ bird, wing, other }, i) => {
      bird.position.set(
        ((t * 1.52 + 74) % 198) - 99 + i * 2.7,
        9 + Math.sin(i * 6.82) * 3.3 + Math.sin(t * 0.7 + i) * 0.56,
        -69 - (i % 3) * 5,
      );
      wing.rotation.z =
        Math.sin(t * 5 + i * 12) * 0.55 * Math.max(0, Math.cos(t + i));
      other.rotation.z = -wing.rotation.z;
    });
}

export function rooftop(
  canvas: HTMLCanvasElement,
  quality: GraphicsPresetName,
  still: boolean,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "low-power",
    alpha: false,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.1, 1400);
  const { light, align } = evening(scene);
  const time = skyline(scene, light.sunDirection);
  const pose = cast(scene, light.sunDirection);
  const fly = birds(scene);
  roof(scene);
  let frame = 0,
    elapsed = 0,
    last = 0,
    shift = 0,
    pointer = 0,
    center = 0.612,
    zoom = 1,
    stopped = false;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const limit = graphicsPresets[quality].maxHeight;
  function draw() {
    const t = elapsed;
    camera.position.set(
      Math.sin(t * 0.19) * 0.114 + shift * 0.14,
      1.35 + Math.sin(t * 0.23) * 0.025,
      4.98 + 0.11 * Math.cos(t * 0.24),
    );
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = 1 - 2 * center;
    camera.projectionMatrix.elements[9] = -0.12;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    light.sky.position.copy(camera.position);
    light.sky.material.uniforms.elapsed!.value = t;
    time.value = t;
    pose(t);
    fly(t);
    renderer.render(scene, camera);
    if (canvas.dataset.ready !== "true") canvas.dataset.ready = "true";
  }
  function tick(now: number) {
    if (stopped || document.hidden || still || media.matches) return;
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / (limit <= 720 ? 22 : 30)) return;
    const dt = Math.min(0.1, (now - last) * 0.001);
    shift += (pointer - shift) * (1 - Math.exp(-dt * 3));
    elapsed += dt;
    last = now;
    draw();
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = performance.now();
    tick(last);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio, limit / h, 2200 / w);
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    const aspect = (camera.aspect = w / h);
    const narrow = aspect < 1.21;
    center = narrow ? 0.524 : 0.618;
    zoom = narrow
      ? Math.min(0.92, aspect * 1.03)
      : Math.min(1.12, aspect * 0.642);
    align((((narrow ? 0.83 : 0.82) - center) * aspect) / (1.207 * zoom));
    draw();
  }
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse")
      pointer = (e.clientX / window.innerWidth) * 2 - 1;
  };
  window.addEventListener("pointermove", move);
  document.addEventListener("visibilitychange", resume);
  media.addEventListener("change", resume);
  resize();
  resume();
  return {
    pause(value: boolean) {
      still = value;
      resume();
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pointermove", move);
      media.removeEventListener("change", resume);
      light.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      renderer.dispose();
    },
  };
}

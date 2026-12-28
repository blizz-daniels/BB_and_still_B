import { grit, finish } from "./surfaces";
import type { CSM } from "three/addons/csm/CSM.js";
import * as T from "three";
import type { DayNight } from "../../engine/tyron/day-night";
import { breeze } from "./breeze";
import { streetLamps } from "./streetscape";
import type { XZ } from "../../world/kalagun";

export function air(scene: T.Scene, sky: DayNight, tier: number, csm: CSM | null) {
  const moving = breeze(scene, tier);
  const grain = grit(),
    indirect = new T.TextureLoader().load("./kalagun/irradiance.webp");
  indirect.flipY = false;
  const signs = new Set<T.MeshBasicMaterial>();
  const haze = { value: new T.Vector4() };
  const fixtures = Array.from({ length: tier > 1 ? 3 : tier }, () => new T.PointLight(0xffb24e, 0, 13, 1.64));
  for (const lamp of fixtures) scene.add(lamp);
  const warm = new T.Color(0xffcc95),
    blue = new T.Color(0xb0cde1);
  const bind = (mat: T.Material) => {
    if (csm) {
      csm.setupMaterial(mat);
      mat.addEventListener("dispose", () => csm.shaders.delete(mat));
    }
    const canopy = mat.name === "Kalos canopy";
    const street = mat.name === "Kalagun street materials";
    const original = mat.onBeforeCompile;
    const originalKey = mat.customProgramCacheKey;
    // Some street materials are module singletons, shared across play sessions.
    // Detach this session's uniforms when the renderer releases them.
    function restore() {
      mat.onBeforeCompile = original;
      mat.customProgramCacheKey = originalKey;
      mat.removeEventListener("dispose",restore);
      seen.delete(mat);
    }
    mat.addEventListener("dispose",restore);
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () =>
      key + "-kala-" + (canopy || street || mat.name === "Masonry" || mat.name === "Laterite" ? mat.name : "base") + tier;
    mat.onBeforeCompile = function (shader, r) {
      original.call(this, shader, r);
      Object.assign(shader.uniforms, {
        kGrit: { value: grain },
        kBounce: { value: indirect },
        kWind: moving.wind,
        kAir: haze,
        kCloud: { value: sky.texture },
      });
      const prefix = "uniform vec4 kWind,kAir;varying vec3 kWorld;" + (street ? "varying float kFinish;" : "");
      shader.vertexShader =
        prefix +
        (street ? "attribute vec2 response;" : "") +
        "\n" +
        shader.vertexShader
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
       ${
         street
           ? `kFinish=response.y;
        float sway=kWind.x*2.45+dot(position.xz,vec2(.7,.36))+position.y;
        transformed.xz+=kWind.yz*kWind.w*response.x*(.49+.68*sin(sway)+.27*cos(2.4*sway));
        transformed.y+=sin(sway*2.25)*response.x*.16*kWind.w;`
           : canopy ? `
        #ifdef USE_INSTANCING
          float sway=kWind.x*2.45+dot(instanceMatrix[3].xz,vec2(.71,.34))+position.y;
          transformed.xz+=kWind.yz*kWind.w*length(position.xz)*.045*(.49+.68*sin(sway)+.27*cos(2.4*sway));
        #endif` : ""
       }`,
          )
          .replace(
            "#include <project_vertex>",
            `#include <project_vertex>
     #ifdef USE_INSTANCING
     kWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
     #else
     kWorld=(modelMatrix*vec4(transformed,1.)).xyz;
     #endif`,
          );
      shader.fragmentShader =
        prefix +
        "uniform sampler2D kCloud;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
     ${
       tier > 0
         ? `float shadeK=smoothstep(.43,.69,texture2D(kCloud,kWorld.xz*.009+vec2(.0035,.0012)*kAir.w).r);
      diffuseColor.rgb*=1.-.18*shadeK*kAir.y;`
         : ""
     }
    `,
          )
          .replace(
            "#include <fog_fragment>",
            `#ifdef USE_FOG
       float kd=fogDensity*vFogDepth*(.84 + .29*exp(-.37*max(kWorld.y,0.)));
       float mistK=(1.-exp(-kd*kd))+.15*kAir.x*exp(-.48*max(kWorld.y,0.))*smoothstep(5.,40.,vFogDepth);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(mistK,0.,1.));
     #endif`,
          );
      shader.fragmentShader = finish(shader.fragmentShader, mat.name, tier);
      if (street)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
       if(kFinish>2.5&&kFinish<3.5)totalEmissiveRadiance+=vec3(3.1,1.54,.38)*kAir.z;
       if(kFinish>1.5&&kFinish<2.5)totalEmissiveRadiance+=vec3(.68,.32,.085)*kAir.z*step(.18,fract(sin(floor(kWorld.x*.4)+floor(kWorld.z*.14))*564.5));`,
        );
    };
  };
  const seen = new WeakSet<T.Material>();
  function add(o: T.Object3D) {
    if (!(o instanceof T.Mesh)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.name === "Enamel sign") signs.add(m);
      if (seen.has(m) || !(m instanceof T.MeshLambertMaterial || m instanceof T.MeshStandardMaterial)) continue;
      seen.add(m);
      bind(m);
    }
  }
  scene.traverse(add);
  const visit = (e: { child: T.Object3D }) => e.child.traverse(add);
  scene.addEventListener("childadded", visit);
  const fog = scene.fog as T.FogExp2;
  return {
    refresh(root:T.Object3D = scene) {
      root.traverse(add);
    },
    dispose() {
      scene.removeEventListener("childadded", visit);
      moving.dispose();
      grain.dispose();
      indirect.dispose();
    },
    update(
      dt: number,
      camera: T.PerspectiveCamera,
      grid: boolean,
      car: XZ,
      speed: number,
      bus: T.Vector3,
      busSpeed: number,
      reduced: boolean,
      visibility = Math.max(32,camera.far-88),
    ) {
      const eye = camera.position,
        minute = sky.time * 1440,
        day = sky.daylight;
      const morning = Math.exp(-(((minute - 390) / 93) ** 2));
      const harmattan =
        (0.48 + 0.36 * Math.sin(minute * 0.017 + eye.x * 0.021) + 0.15 * Math.sin(eye.z * 0.12 + minute * 0.038)) * day;
      const gold = 1 - T.MathUtils.smoothstep(Math.abs(sky.sunDirection.y), 0.025, 0.32);
      fog.density = (0.68 + 0.24 * morning + 0.19 * harmattan + 0.11 * (1 - day)) / visibility;
      fog.color.lerp(blue, 0.19 * day).lerp(warm, (0.32 * harmattan + 0.5 * gold) * day);
      for (const m of signs) m.color.setScalar(0.28 + 0.68 * day + (grid ? sky.lanterns * 0.95 : 0));
      haze.value.set(morning, day, grid ? sky.lanterns : 0, minute * 2);
      moving.update(dt, eye, day, car, speed, bus, busSpeed, reduced);
      const nearby =
        grid && sky.lanterns > 0
          ? [...streetLamps].sort((a, b) => eye.distanceToSquared(a) - eye.distanceToSquared(b))
          : [];
      fixtures.forEach((lamp, i) => {
        const at = nearby[i];
        if (at) lamp.position.copy(at);
        lamp.intensity = at ? sky.lanterns * 64 : 0;
      });
    },
  };
}

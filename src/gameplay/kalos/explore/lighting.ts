import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { grandY, grandZ, grandX } from "./grand";

// The reflector is restricted to the terrazzo between the entrance and lift.
// Render the reflection at half scale and retain the floor pattern underneath.
export function polishedFloor() {
  const floor = new Reflector(new T.PlaneGeometry(41.6, 14.73), {
    textureWidth: 640,
    textureHeight: 360,
    multisample: 0,
    clipBias: 0.001,
    color: 0x808080,
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(grandX, grandY + 0.005, grandZ + 5.47);
  const material = floor.material as T.ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  material.fragmentShader = material.fragmentShader.replace(
    "blendOverlay( base.rgb, color ), 1.0",
    "base.rgb * vec3(1.,.93,.81), .215",
  );
  return floor;
}

export function warmInterior(root: T.Group) {
  const cache = new Map<T.Material, T.Material>();
  root.traverse((o) => {
    if (
      !(o instanceof T.InstancedMesh) ||
      !(o.material instanceof T.MeshLambertMaterial)
    )
      return;
    let mat = cache.get(o.material);
    if (!mat) {
      const base = o.material;
      mat = base.clone();
      const baseShader = base.onBeforeCompile.bind(base);
      mat.onBeforeCompile = (s, r) => {
        baseShader(s, r);
        s.fragmentShader = s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
      vec3 hue=vColor.rgb;
      if(hue.r>.99 && abs(hue.g-.888)<.014 && abs(hue.b-.402)<.014){
        outgoingLight=vec3(4.6,3.3,1.65);
      }else{
        vec3 viewRay=normalize(vViewPosition);
        float edge=pow(clamp(1.-dot(viewRay,normal),0.,1.),3.);
        if(hue.r>hue.g*1.45 && hue.g>.19 && hue.b<hue.g*.4)
          outgoingLight+=vec3(.49,.32,.155)*(edge+.36*pow(max(dot(normal,normalize(viewRay+vec3(-.6,.9,.23))),0.),22.));
        if(hue.b>hue.r*3. && hue.g>hue.r*2.)
          outgoingLight+=vec3(.066,.135,.18)*(.22+edge);
        outgoingLight+=hue*vec3(.11,.064,.038);
      }
      #include <opaque_fragment>`,
        );
      };
      cache.set(base, mat);
    }
    o.material = mat;
  });
}

// Tiled in metres so road aggregate and patches in the lawns don't swim
// when driving. The noise texture is shared by the island's terrain sheets.
export function streetFinish(scene: T.Scene) {
  const pixels = new Uint8Array(256 * 256);
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = Math.floor(
      127.5 + 127.5 * Math.sin(i * 71.37 + Math.sin(i * 0.037) * 371),
    );
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  grain.generateMipmaps = true;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.needsUpdate = true;
  const seen = new Set<T.Material>();
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.userData.ground || seen.has(o.material))
      return;
    seen.add(o.material);
    const mat = o.material as T.MeshLambertMaterial;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.westGrain = { value: grain };
      shader.vertexShader =
        "varying vec2 roadXY;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nroadXY=position.xz;",
        );
      shader.fragmentShader =
        "varying vec2 roadXY;uniform sampler2D westGrain;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    float aggregate=texture2D(westGrain,roadXY*.237).r-.5;
    float wear=texture2D(westGrain,roadXY*.012).r-.5;
    float variation=texture2D(westGrain,roadXY*.00071).r-.5;
    if(diffuseColor.g>diffuseColor.r){
     diffuseColor.rgb*=vec3(.72,.81,.79)+.34*variation+.19*wear+.26*aggregate;
    }else{
     diffuseColor.rgb*=.77+.20*variation+.12*wear+.37*aggregate;
    }
   `,
        );
    };
  });
  return () => grain.dispose();
}

// Sky highlights on the lacquer and glass of moving Creator vehicles.
export function coachwork() {
  const materials = new Map<T.Material, T.Material>();
  return (car: T.Group) =>
    car.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const base = o.material;
      if (
        !(
          base instanceof T.MeshStandardMaterial ||
          base instanceof T.MeshPhongMaterial
        )
      )
        return;
      if (!materials.has(base)) {
        const paint = base.clone();
        paint.onBeforeCompile = (s) => {
          s.fragmentShader = s.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
       vec3 vEye=normalize(vViewPosition);
       vec3 skyRay=inverseTransformDirection(reflect(-vEye,normal), viewMatrix);
       float horizon=smoothstep(-.11,.06,skyRay.y);
       float fresnel=pow(1.-max(0.,dot(normal,vEye)),3.);
       vec3 coat=mix(vec3(.17,.13,.096),mix(vec3(.94,.73,.49),vec3(.092,.29,.56),smoothstep(0.,.8,skyRay.y)),horizon);
       outgoingLight+=coat*(.045+.32*fresnel);
       outgoingLight+=vec3(1.,.78,.43)*pow(max(0.,dot(skyRay,normalize(vec3(-48.,57.,43.)))),85.)*.78;
       #include <opaque_fragment>`,
          );
        };
        materials.set(base, paint);
      }
      o.material = materials.get(base)!;
    });
}

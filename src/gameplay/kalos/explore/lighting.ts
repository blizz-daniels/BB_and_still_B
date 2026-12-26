import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { grandY, grandZ, grandX } from "./grand";

// A single linear-light scene buffer. Sample the depth already drawn by the
// main camera for small contact shadows instead of a second geometry pass.
const finish = `
uniform sampler2D image, depths;
uniform vec2 pixel;
uniform float nearClip,farClip;
varying vec2 uv0;
float distanceAt(vec2 uv){
 return nearClip*farClip/(farClip-texture2D(depths,uv).r*(farClip-nearClip));
}
float ridge(float v){return v/(1.+abs(v))*clamp(1.-abs(v)*.105,0.,1.);}
float crease(vec2 off,float z,float scale){
 return max(0.,ridge((z-distanceAt(uv0+off))*scale)+ridge((z-distanceAt(uv0-off))*scale)-.06);
}
float luma(vec3 v){return dot(v,vec3(.24,.63,.13));}
void main(){
 vec3 c=texture2D(image,uv0).rgb;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 a=texture2D(image,uv0+dx).rgb,b=texture2D(image,uv0-dx).rgb,
      e=texture2D(image,uv0+dy).rgb,f=texture2D(image,uv0-dy).rgb;
 // Filter along the edge rather than blurring lettering and fine inlays.
 float hor=abs(luma(a-b)),ver=abs(luma(e-f));
 if(max(hor,ver)>.065) {
   vec2 tangent=normalize(vec2(-luma(e-f),luma(a-b)))*pixel*.67;
   c=mix(c,.5*(texture2D(image,uv0+tangent).rgb+texture2D(image,uv0-tangent).rgb),.62);
 }
 float z=distanceAt(uv0);
 if(z<115.){
   float s=.86/(pixel.y*z),k=clamp(12./z, .38,1.4);
   float oc=crease(2.*dx,z,s*.5)+crease(2.*dy,z,s*.5);
   oc+=crease((dx+dy)*4.*k,z,s/(5.65*k))+crease((dx-dy)*4.*k,z,s/(5.65*k));
   oc+=crease(dx*10.*k,z,s/(10.*k))+crease(dy*10.*k,z,s/(10.*k));
   c*=1.-min(.54,oc*.115)*(1.-smoothstep(60.,115.,z));
 }
 vec3 glow=texture2D(image,uv0+dx*5.).rgb+texture2D(image,uv0-dx*5.).rgb
           +texture2D(image,uv0+dy*5.).rgb+texture2D(image,uv0-dy*5.).rgb;
 c+=max(vec3(0.),.25*glow-1.)*.058;
 c=max(vec3(0.),1.08*c-.012);
 c=(c*(1.8*c+.38))/(c*(1.68*c+.96)+.28);
 c=mix(vec3(luma(c)),c,1.16);
 vec2 q=uv0-.5;
 gl_FragColor=vec4(clamp(c*(1.-.44*dot(q,q)),0.,1.),1.);
 #include <colorspace_fragment>
}`;

// The reflector is restricted to the terrazzo between the entrance and lift.
// Render the reflection at half scale and retain the floor pattern underneath.
function polishedFloor() {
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

export function islandLighting(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  cam: T.PerspectiveCamera,
) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const pixel = new T.Vector2();
  const post = new T.ShaderMaterial({
    uniforms: {
      image: { value: buffer.texture },
      depths: { value: buffer.depthTexture },
      pixel: { value: pixel },
      nearClip: { value: cam.near },
      farClip: { value: cam.far },
    },
    vertexShader:
      "varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: finish,
    depthTest: false,
    depthWrite: false,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  screen.frustumCulled = false;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const floor = hdr ? polishedFloor() : undefined;
  if (floor) scene.add(floor);
  return {
    render() {
      const { width, height } = renderer.domElement;
      buffer.setSize(width, height);
      pixel.set(1 / width, 1 / height);
      const p = cam.position;
      if (floor)
        floor.visible =
          Math.abs(p.x - grandX) < 21 &&
          p.y < grandY + 6.6 &&
          p.z > grandZ - 6.1 &&
          p.z < grandZ + 16;
      renderer.setRenderTarget(buffer);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
    },
    dispose() {
      if (floor) {
        floor.removeFromParent();
        floor.dispose();
        floor.geometry.dispose();
      }
      buffer.dispose();
      screen.geometry.dispose();
      post.dispose();
    },
  };
}

// Only patch the island's copies of the batched materials, preserving guided rides.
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
      mat.onBeforeCompile = (s, r) => {
        base.onBeforeCompile(s, r);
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

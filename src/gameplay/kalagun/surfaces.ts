import * as T from "three";
import { SeededRandom } from "../../engine/tyron/random";

// RG encodes tangent slopes, B grain and A local cavity occlusion.
export function grit() {
  const random = new SeededRandom(4985);
  const data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = random.range(47, 209);
    data[i + 1] = random.range(47, 209);
    data[i + 2] = random.range(0, 256);
    data[i + 3] = random.next() < 0.085 ? 179 : 255;
  }
  const map = new T.DataTexture(data, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Both the material and the HDR pass evaluate this analytic rainwater mask in metres.
export const wet = `float waterAt(vec3 p){
 float along=p.z-399.+(p.x-210.)*.10976;
 vec2 q=vec2(p.x,along);
 float r=min(length((q-vec2(247.,2.13))*vec2(.51,1.98)),length((q-vec2(231.,-2.12))*vec2(.42,2.8)));
 r=min(r,length((q-vec2(274.,-1.96))*vec2(.67,1.78)));
 return 1.-smoothstep(.73,1.02,r+.142*sin(6.*p.x+4.*p.z)+.055*cos(p.x*13.));
}`;
export function finish(source: string, kind: string, tier: number) {
  const ground = kind === "Laterite",
    street = kind === "Kalagun street materials";
  if (!street && !ground && kind !== "Masonry") return source;
  const textures = `uniform sampler2D kGrit,kBounce;\n`;
  const detail = ground
    ? `
    vec2 groundUV=(kWorld.xz-vec2(201.,332.))/vec2(144.,128.);
    vec3 indirect=texture2D(kBounce,groundUV).rgb;
    diffuseColor.rgb*=indirect;
    vec4 gritK=texture2D(kGrit,kWorld.xz*.21);
    float wetK=waterAt(kWorld);
    diffuseColor.rgb*=mix(.875+gritK.b*.25,.53,wetK)*gritK.a;
 `
    : `
    vec2 wall=vec2(kWorld.x+kWorld.z*.82,kWorld.y);
    vec4 gritK=texture2D(kGrit,wall*.14);
    float stains=texture2D(kCloud,wall*vec2(.19,.043)).r*.74+.26*gritK.b;
    diffuseColor.rgb*=mix(.915+gritK.b*.16,.69,smoothstep(.61,.82,stains))*(1.-.21*exp(-3.*max(kWorld.y,0.)));
    ${
      street
        ? `if(kFinish>.5 && kFinish<1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.245,.067,.021),smoothstep(.64,.8,stains));
    if(kFinish>1.5&&kFinish<2.5)diffuseColor.rgb*=.55;`
        : `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.402,.284),.72*smoothstep(.716,.86,stains));`
    }
 `;
  return (
    textures +
    (ground ? wet : "") +
    source
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + detail)
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
 ${ground ? "roughnessFactor=mix(.78+gritK.b*.21,.107,wetK);" : street ? "roughnessFactor=kFinish<.5?.82:kFinish<1.5?.29+stains*.21:.145;" : ""}`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
 ${ground ? "metalnessFactor=.26*wetK;" : street ? "metalnessFactor=kFinish<.5?0.:kFinish<1.5?.56:.18;" : ""}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 ${ground && tier > 0 ? "normal=normalize(normal+mat3(viewMatrix)*vec3(gritK.r-.5,0.,gritK.g-.5)*mix(.145,.048,wetK));" : ""}`,
      )
  );
}

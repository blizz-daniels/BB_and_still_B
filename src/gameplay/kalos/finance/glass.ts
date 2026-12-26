import * as T from 'three';
import { cube } from '../street';
import type { Plot } from '../civic/land';
// One box per setback, with panes measured in metres. Fade the grid in
// perspective before individual window frames fall below pixel size.
export function towers(scene: T.Scene) {
  const parts: { matrix: T.Matrix4; col: T.Color }[] = [];
  function add(p: Plot, bottom: number, h: number, w: number, d: number, col: string, x = 0, z = 0) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    const matrix = new T.Matrix4()
      .makeRotationY(p.yaw)
      .scale(new T.Vector3(w, h, d))
      .setPosition(p.x + c * x + s * z, bottom + h / 2, p.z + c * z - s * x);
    parts.push({ matrix, col: new T.Color(col) });
  }
  function finish() {
    const material = new T.ShaderMaterial({
      vertexShader: `
 varying vec3 point,side,tint;
 varying vec2 tile;
 void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 point=p.xyz;
 side=normalize(mat3(instanceMatrix)*normal);
 tint=instanceColor;
 tile=uv*vec2(mix(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz),abs(normal.x))/2.32,length(instanceMatrix[1].xyz)/3.85);
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
      fragmentShader: `
 varying vec3 point,side,tint;
 varying vec2 tile;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787)); q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
 void main(){
 vec3 view=normalize(point-cameraPosition);
 vec3 r=reflect(view,side);
 vec2 cell=floor(tile);
 vec2 f=abs(fract(tile)-.5);
 vec2 aa=clamp(fwidth(tile)*.55,vec2(.002),vec2(.32));
 float fade=1.-smoothstep(.12,.58,max(aa.x,aa.y));
 float light=dot(side,normalize(vec3(-.52,.64,.44)))*.28+.74;
 float block=floor((r.x+r.z*1.72+point.x*.0014)*10.);
 float buildings=1.-smoothstep(-.018,.028,r.y+.12+point.y*.0032-hash(vec2(block,3.))*.52);
 vec3 sky=mix(vec3(.97,.72,.48),vec3(.21,.55,.82),smoothstep(-.2,.48,r.y));
 float shine=pow(max(0.,dot(r,normalize(vec3(-.61,.45,.65)))),14.);
 vec3 color=mix(tint,sky,.29+.18*r.y)+shine*vec3(.72,.51,.28);
 color*=light*(1.-buildings*.48)*(.82+.3*hash(cell)*fade);
 if(hash(cell+35.)>.916)color=mix(color,vec3(1.,.67,.31),.53*fade);
 vec2 panel=smoothstep(vec2(.474,.416)-aa,vec2(.474,.416)+aa,f);
 color=mix(color,vec3(.028,.061,.088),panel.y*fade*.86);
 color=mix(color,vec3(.55,.56,.54),panel.x*fade*.66);
 color*=.6+.4*smoothstep(1.,16.,point.y);
 if(side.y>.5)color=vec3(.54,.48,.4);
 vec3 delta=point-cameraPosition;
 color=mix(vec3(1.,.79,.56),color,exp(-dot(delta,delta)*.0000048));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    });
    const mesh = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach(({ matrix, col }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, col);
    });
    mesh.castShadow = true;
    scene.add(mesh);
  }
  return { add, finish };
}

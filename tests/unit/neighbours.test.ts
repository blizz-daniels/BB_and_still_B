import {it,expect} from "vitest";
import {neighbours,neighbourAssets,routine} from "../../src/gameplay/kalagun/neighbours";
import {validateDefinition,validId} from "../../src/engine/assets/asset-definition";
import {roadSurface,inYard,sites,distance} from "../../src/world/kalagun";
import {inStore,inGarage} from "../../src/gameplay/kalagun/journey";
import {createCitizen} from "../../src/gameplay/kalagos/citizen-model";
import {disposeMeshScene} from "../../src/engine/rendering/dispose-scene";
it("maintains 50 distinct editable street identities and working skinned meshes",()=>{
 expect(new Set(neighbours.map(n=>n.number)).size).toBe(50);
 expect(new Set(neighbours.map(n=>n.name)).size).toBe(50);
 expect(new Set(neighbours.map(n=>JSON.stringify(n.appearance))).size).toBe(50);
 for(const [i,n] of neighbours.entries()){
   const entry=neighbourAssets[i]!;
   expect(entry.id).toBe(n.assetId);expect(validId(entry.id)).toBe(true);
   expect(validateDefinition(entry.revisions[0]!.data)).toEqual([]);
   const a=createCitizen(n,0);
   a.animate(.4,1,true);expect(a.root.userData.motion).toBe("Talk");
   a.dispose();disposeMeshScene(a.root);
 }
});
it("reconstructs routes from the clock and keeps work paths out of the road and interiors",()=>{
 const bad=new Set<number>();
 for(const n of neighbours){
   expect(routine(n,720)).toEqual(routine(n,2160));expect(routine(n,720).active).toBe(true);
   expect(routine(n,100).active).toBe(false);
   for(let i=0;i<=20;i++){
     const p={x:n.x+(n.tx-n.x)*i/20,z:n.z+(n.tz-n.z)*i/20};
     if(roadSurface(p)||inYard(p)||inStore(p)||inGarage(p)||distance(p,sites.repair)<1.4)bad.add(n.number);
   }
 }
 expect([...bad]).toEqual([]);
});

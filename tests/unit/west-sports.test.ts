import {it,expect} from "vitest";
import {sportsCentres,canopyTrees,publicSpaces,onWest,contains,intersects,allParcels,pavedRects} from "../../src/gameplay/kalos/explore/parcelPlan";
import {blocksRoad} from "../../src/gameplay/kalos/blocks";
import {navigatorFor} from "../../src/gameplay/kalos/explore/navigation";
it("keeps new canopy clear of courts, entrances and paved routes",()=>{
 console.info("sports survey",sportsCentres.length,canopyTrees.length);
 expect(canopyTrees.length).toBeGreaterThan(4000);
 expect(canopyTrees.every(q=>onWest(q)&&!blocksRoad(q.x,q.z,6)&&!publicSpaces.some(s=>contains(s.rect,q,2)||contains(s.path,q,2)))).toBe(true);
 expect(canopyTrees.every(q=>!pavedRects.some(p=>Math.abs(q.x-p.x)<p.w+p.d+2&&contains(p,q,1)))).toBe(true);
});
it("connects sports grounds to the street network",()=>{
 expect(sportsCentres.length).toBeGreaterThan(3);
 for(const s of sportsCentres){
 expect(allParcels.some(p=>intersects(p.plot,s.rect)||intersects(p.plot,s.path))).toBe(false);
 const trip=navigatorFor(false,s.door)({x:928,z:4144});
 expect(trip?.points.at(-1)).toEqual(s.door);
 }
});

import { beachDestinations } from "./beachPlan";
import { grandParcel, worldPoint, publicSpaces } from "./parcelPlan";
import { navigatorFor } from "./navigation";
import { graph, distance } from "./patrol";
import { address, directory, type Point } from "./places";
import { stops } from "./flow";
import { westShore } from "../roads";

export const destinations = [
  ...beachDestinations,
  ...directory,
  ...publicSpaces.map(s=>({code:s.code,name:s.name,category:s.kind==="sports"||s.kind==="court"?"Sports":"Parks & gardens",door:s.door})),
  {code:"grand",category:"Landmarks",name:"Kalos Grand",door:worldPoint(grandParcel,0,13)},
  ...stops.map(s => ({code:"stop-"+s.id, category:"Bus stops", name:s.name+" stop", door:{x:s.x,z:s.z}})),
];
export type Guide = { points: Point[]; metres: number; driving: boolean };
export function onIsland(p: Point) {
  let inside = false;
  for (let i=1;i<westShore.length;i++) {
    const [x,z] = westShore[i-1]!, [u,v] = westShore[i]!;
    if ((z>p.z)!==(v>p.z) && p.x < x+(u-x)*(p.z-z)/(v-z)) inside = !inside;
  }
  return inside;
}

type Clear = (a:Point,b:Point,driving:boolean)=>boolean;
export function navigation(clear: Clear) {
  const nodes = graph().filter(onIsland);
  const open = new Set(nodes);
  for (const n of nodes) n.edges = n.edges.filter(e => open.has(e));
  let last: {start:Point; id:string; drive:boolean; guide?:Guide} | undefined;
  let fallback:{id:string;drive:boolean;route:ReturnType<typeof navigatorFor>}|undefined;
  const nearby = (p:Point) => nodes.filter(n=>Math.abs(n.x-p.x)<85 && distance(n,p)<85)
    .sort((a,b)=>distance(a,p)-distance(b,p));
  function plan(start:Point, id:string, drive:boolean): Guide | undefined {
    const destination = destinations.find(d=>d.code===id);
    const end = destination?.door;
    if (!end || !onIsland(start) || !onIsland(end)) return;
    const finish = (points:Point[]) => ({
      points:points.map(({x,z})=>({x,z})),
      metres:Math.round(points.reduce((s,p,i)=>s+(i?distance(p,points[i-1]!):0),0)),
      driving:drive,
    });
    if (!drive && distance(start,end)<35 && clear(start,end,false)) return finish([start,end]);
    const lodge = beachDestinations.find(d=>d.code===id)?.lodge;
    if (lodge) {
      const court = worldPoint(lodge,0,4);
      const entry = worldPoint(lodge.drive,0,lodge.drive.d/2);
      const tail = drive ? [] : id.startsWith("WI-LODGE-") ? [end] : [worldPoint(lodge,0,-13.6),end];
      if (distance(start,court)<lodge.drive.d && clear(start,court,drive))
        return finish([start,court,...tail]);
      if(!fallback || fallback.id!==id || fallback.drive!==drive)
        fallback={id,drive,route:navigatorFor(false,entry)};
      const route=fallback.route(start);
      if(route) return finish([...route.points,court,...tail]);
    }
    const building = directory.find(p=>p.code===id);
    const park=publicSpaces.find(s=>s.code===id);
    const porch = park?park.connector:building
      ? address(building,0,building.parcel?.fenced?building.parcel.front+1.0:building.l/2+5.65) : id==="grand"?worldPoint(grandParcel,0,grandParcel.front+1):end;
    // For surveyed rear sites the open gate and path are guaranteed by the
    // layout. A closed interior door/temporary ray contact must not erase the
    // player's entire road route; the final marker stays at the entrance.
    const surveyed=id.startsWith("WI-H-")||!!park||id.startsWith("WI-COAST-");
    function surveyedRoute(): Guide|undefined {
      if(!surveyed)return;
      if(!fallback||fallback.id!==id||fallback.drive!==drive)
        fallback={id,drive,route:navigatorFor(false,drive?porch:end!)};
      const route=fallback.route(start);
      return route?finish(route.points):undefined;
    }
    const target = nearby(porch).find(n=>clear(n,porch,false));
    if (porch !== end && !clear(porch,end,false)) return surveyedRoute();
    const first = nearby(start).find(n=>clear(start,n,drive));
    if (!first || !target) return surveyedRoute();
    // Retry after removing obstructed links, testing only the selected route.
    const blocked = new Set<string>();
    const edge = (a:Point,b:Point)=>[a.x,a.z,b.x,b.z].join("/");
    for(let attempt=0;attempt<5;attempt++) {
      for(const n of nodes) { n.cost=Infinity; n.next=undefined; }
      target.cost=0;
      const queue=[target];
      for(let i=0;i<queue.length;i++) {
        const a=queue[i]!;
        for(const n of a.edges) {
          const cost = a.cost+distance(a,n);
          if (cost>=n.cost || (blocked.size && blocked.has(edge(n,a)))) continue;
          n.cost=cost; n.next=a; queue.push(n);
        }
      }
      if (!Number.isFinite(first.cost)) return surveyedRoute();
      const route: Point[] = [start,first];
      for(let a=first;a.next;a=a.next) {
        if (!clear(a,a.next,drive)) {
          blocked.add(edge(a,a.next));
          break;
        }
        route.push(a.next);
      }
      if (route.at(-1)===target) {
        if (!drive) { if (porch !== end) route.push(porch); route.push(end); }
        return finish(route);
      }
    }
    return surveyedRoute();
  }
  return (start:Point,id:string,drive:boolean) => {
    if (last && last.id===id && last.drive===drive && distance(start,last.start)<5) return last.guide;
    last={start:{...start},id,drive,guide:plan(start,id,drive)};
    return last.guide;
  };
}

import city from '../city.json';
import { capitalTypes } from '../capital-types';
import { points, marks, pose, sample, crossings, district } from '../trip';
import frontages from './frontages.json';

// The backdrop lots share the street renderer's seed and hotel exclusion.
// Frontage anchors are surveyed separately for the six streamed Grand Court
// chunks so the map can open without keeping every mesh resident.
export function atlasData(meters: number) {
  let seed = 190;
  const all = city.lots.filter(row => Math.abs(row[1]! - 4110) >= 108).map(row => {
    const [x,z,w,l] = row;
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return {x,z,w,l,h:7+seed/4294967296*35,r:0,paint:'#c9b394'};
  });
  const hotel = {x:928,z:4088,w:42,l:26,h:28.35,r:0,paint:'#eec28d',trim:'#96502a',label:'Kalos Grand'};
  const shops = frontages.map(([x,z,r,key]) => {
    const k=capitalTypes.find(item=>item.id===key)!;
    return {x,z,r,k,w:k.width,l:k.depth,h:k.floors*k.rise,paint:k.paint,trim:k.trim};
  });
  const roads=city.roads.filter(road=>road.v.some(([x,z])=>x!<1850 && z!>2750 && z!<5250))
    .map((road,i)=>({...road,name:i<5?'Connector '+i:'West Island • '+(i<11?'Avenue '+i:'Street '+(i-6))}));
  const ride=points.slice(0,5).map(({x,z})=>[x,z]);
  const green=[],stalls=[];
  for(let m=38;m<739;m+=12){
    const {x,z,part}=sample(m);
    for(const side of [-1,1]){
      green.push([x+side*11.7*Math.cos(part.yaw),z-side*11.7*Math.sin(part.yaw),1,true]);
    }
  }
  for(let m=40;m<731;m+=64){
    for(const side of [-1,1]){
      const {x,z,part}=sample(m+side*8);
      stalls.push([x+side*12*Math.cos(part.yaw),z-side*12*Math.sin(part.yaw),side]);
    }
  }
  return {
    all:[...all,hotel,...shops],green,shops:stalls,roads,ride,outline:city.island,
    crossing:crossings.map(m=>{const {x,z}=sample(m);return [x,z]}),
    here:meters<=marks[2]! ? pose(meters):null,
    district:district(meters),
  };
}

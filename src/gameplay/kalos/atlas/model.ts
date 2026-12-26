import {stationAt} from '../../../world/emergency';
import { tourDistrict, tourPose } from '../journey';
import { corners } from '../junctions';
import { capitalTypes } from '../capital-types';
import { points, knots, marks, pose, sample, crossings, district } from '../trip';
import { lots, stalls, blocksRoad, offset } from '../blocks';
import { elevation, networks, westShore, oldBoundary, type XY } from '../roads';

const round=(n:number)=>Math.round(n*100)/100;
const coords=([x,z]:XY)=>[round(x),round(z)];
export function atlasData(meters:number,old=false,tour=false){
  const start=old?marks[4]!:0,end=old?marks[10]!:marks[2]!;
  const area=tour?tourDistrict(meters):district(meters);
  const covered=tour?area!=='University Hill':meters<=marks[10]!;
  const here=covered && (meters>=marks[3]!)===old?(tour?tourPose:pose)(meters):null;
  // Upper Bank lots have distance measured from the turn, not the hotel.
  const all=lots.filter(b=>{
    if(b.campus)return false;
    if(b.upper)return old;
    return b.at>=0?b.at>=start&&b.at<end:(b.x>1900)===old;
  })
    .map(({x,z,w,l,h,r,paint,trim,id})=>{
      const site=stationAt(x,z);
      if(site)return {x:round(x),z:round(z),w,l,h:round(h),r:-r,paint,trim,k:{use:site.name,family:'Emergency services',floors:site.kind==='fire'?2:site.kind==='hospital'?[0,4,3,6][site.area]!:2}};
      const {use,family,rise}=capitalTypes[id]!;
      return {x:round(x),z:round(z),w,l,h:round(h),r:-r,paint,trim,k:{use,family,floors:Math.round(h/rise)}};
    });
  const hotel={x:928,z:4088,w:42,l:26,h:28.35,r:0,paint:'#eec28d',trim:'#96502a',label:'Kalos Grand'};
  const roads=networks.filter(r=>r.district===(old?'old':'west'))
    .map(({w,v,name})=>({w,v:v.map(coords),name}));
  const line=(i:number,j:number)=>points.slice(knots[i],knots[j]!+1).map(({x,z})=>[round(x),round(z)]);
  const ride=old?line(4,10):line(0,2);
  const bridge=line(2,4);
  const fillets=corners.filter(poly=>(poly[0]![0]>1900)===old).map(poly=>poly.map(coords));
  const green=[];
  for(let m=38;m<end;m+=12){
    if(m<start||old&&m%36!==2)continue;
    for(const side of [-1,1]){
      const [x,z]=offset(m,side*(sample(m).part.width/2+4.7));
      if(!blocksRoad(x,z,3))green.push([round(x),round(z),1,!old]);
    }
  }
  const shops=stalls.filter(({s})=>s>=start&&s<end).map(({x,z,side})=>[round(x),round(z),side]);
  // Sample the same terrain as the WebGL mesh. Offline files only need a
  // small regular height grid, independent of Three.js and any network.
  const origin=old?1840:0;
  const heights=Array.from({length:65},(_,i)=>Array.from({length:73},(_,j)=>round(elevation(origin+i*40,2400+j*40))));
  return {
    old,origin,heights,all:old?all:[hotel,...all],green,shops,roads,ride,bridge,fillets,
    outline:(old?oldBoundary:westShore.slice(0,-1)).map(coords),
    distance:Math.round(end-start),
    crossing:crossings.filter(m=>m>=start&&m<end).map(m=>{
      const {x,z,part}=sample(m);return [x,z,part.yaw,part.width];
    }),here,district:area,
  };
}
export function atlasPack(meters:number,tour=false){
  return {west:atlasData(meters,false,tour),old:atlasData(meters,true,tour),initial:meters>=marks[3]!?'old':'west'};
}

import * as campus from './campus';
import * as main from './trip';

export type Stop = 'hotel' | 'old' | 'bank' | 'gate' | 'crossing' | 'stadium' | 'senate' | 'park';
export const junction=main.marks[9]!;
export const tourLength=junction+campus.end;
const radius=11;
const before=main.sample(junction-radius), meet=campus.sample(0), after=campus.sample(radius);

// Round the Upper Bank left turn inside the junction. Both surveys have a
// lane offset, so join their centrelines first and apply the offset only once.
function centre(s:number) {
  if(s<=junction-radius)return main.sample(s);
  if(s>=junction+radius)return campus.sample(s-junction);
  const f=(s-junction+radius)/(2*radius),g=1-f;
  return {x:g*g*before.x+2*f*g*meet.x+f*f*after.x,z:g*g*before.z+2*f*g*meet.z+f*f*after.z};
}
export function tourPose(s:number) {
  if(s<=junction-radius-3)return main.pose(s);
  if(s>=junction+radius+3)return campus.pose(s-junction);
  const p=centre(s),a=centre(s-3),b=centre(s+3);
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  return {x:p.x-1.8*Math.cos(yaw),z:p.z+1.8*Math.sin(yaw),yaw};
}
export const targets={
  hotel:0,old:main.marks[4]!+6,bank:junction-52,gate:junction+campus.gate-52,
  crossing:junction+campus.halt-32,stadium:junction+campus.stadium-164,senate:tourLength-160,park:0
};
export function tourDistrict(s:number){
  if(s<junction)return main.district(s);
  return campus.inOld(s-junction)?'Old Town':'University Hill';
}
export class Journey extends main.Trip {
  tour=true;
  private frame=0;
  get upper(){return this.tour && this.s>=junction}
  get local(){return this.upper?this.s-junction:this.s}
  get seconds(){return this.upper?this.frame/60:this.elapsed}
  get length(){return this.tour?tourLength:main.total}
  get pose(){return this.tour?tourPose:main.pose}
  get district(){return this.tour?tourDistrict(this.s):main.district(this.s)}
  get label(){
    if(this.s>=this.length)return this.tour?'Arrived · Senate House':'Arrived · Mega Park';
    if(this.s<27)return 'Kalos Grand Hotel';
    if(!this.upper){
      if(main.market(this.s))return 'Old Town · Brass Market';
      if(this.tour&&this.s>junction-110)return 'Old Town · Upper Bank';
      return this.district;
    }
    const s=this.local,m=campus.marks;
    const area=this.district+' · ';
    if(s<m[7]!-80)return area+'Upper Bank';
    if(s<m[10]!)return area+'University Road';
    if(s<campus.gate+66)return area+'University Gate';
    if(s<m[13]!)return area+'College Avenue';
    if(Math.abs(s-campus.halt)<28)return area+'Class change';
    if(s<m[17]!)return area+'Student Halls';
    if(s<campus.stadium-210)return area+'Union Road';
    if(s<campus.stadium+210)return area+'Hill Stadium';
    if(s<m[26]!)return area+'Stadium East';
    return area+(s<campus.end-206?'Science Crescent':'Senate House');
  }
  // The game uses a single fixed 60 Hz clock, including the ten-second
  // pedestrian stop. Seeking follows the same clock as uninterrupted travel.
  tick(){
    if(this.s>=this.length)return;
    if(!this.tour){super.advance(1/60);return}
    if(this.upper){
      this.frame++;
      this.s=junction+campus.run.d[this.frame]!;
      this.speed=campus.run.v[this.frame]!;
      this.elapsed+=1/60;
      return;
    }
    const distance=junction-this.s;
    if(distance>54){super.advance(1/60);return}
    const desired=Math.min(main.sample(this.s).part.speed,Math.sqrt(3.6**2+3.6*Math.max(0,distance-radius)));
    const old=this.speed;
    this.speed+=Math.max(-2.6/60,Math.min(1.85/60,desired-old));
    this.s=Math.min(junction,this.s+(old+this.speed)/120);
    this.elapsed+=1/60;
  }
  jump(stop:Stop){
    this.s=this.elapsed=this.speed=this.frame=0;
    this.tour=stop!=='park';
    const target=targets[stop];
    while(this.s<target && this.elapsed<1500)this.tick();
  }
}

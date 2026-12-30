import { MathUtils, Vector3 as V, type Group } from "three";

const {smoothstep: ease} = MathUtils;
type Swing = { index:number; to:V; start:number; duration:number };

// World-space sole marks. The ground under the support foot stays fixed
// while the other foot catches up with travel or a change of heading.
export class RingStep {
  private marks: V[] = [];
  private swing?: Swing;
  private last = -1;
  private centre = new V();
  private velocity = new V();
  private previous = -1;
  private heading = 0;

  clear() {
    this.last = -1;
    this.swing = undefined;
    this.velocity.setScalar(0);
    this.previous = -1;
  }

  sample(root: Group, now: number, ankle: number, entry: number, enabled: boolean) {
    const home = [new V(-.15,ankle,-.20-entry),new V(.14,ankle,.22)];
    if (!enabled) {
      this.clear();
      return home;
    }
    const centre=root.getWorldPosition(new V());
    const goals=home.map(p=>root.localToWorld(p.clone()));
    const dt=now-this.last;
    // During a quick pivot the planted marks from the previous stance
    // would pull the knees across one another. Replant with the new heading.
    const turn = root.rotation.y - this.heading;
    this.heading = root.rotation.y;
    const pivot = dt > 0 && Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn))) > dt * 4;
    if(this.last<0 || dt>.14 || dt<0 || pivot || centre.distanceTo(this.centre)>.5) {
      this.clear();
      this.marks=goals.map(p=>p.clone());
    } else if(dt>0) {
      const v=centre.clone().sub(this.centre).setY(0).multiplyScalar(1/dt);
      this.velocity.lerp(v,1-Math.exp(-dt*18));
    }
    this.last=now;
    this.centre.copy(centre);
    if(this.swing && now>=this.swing.start+this.swing.duration) {
      this.previous=this.swing.index;
      this.marks[this.previous]!.copy(this.swing.to);
      this.swing=undefined;
    }
    if(!this.swing) {
      const speed=this.velocity.length();
      const gap=goals.map((g,i)=>g.clone().sub(this.marks[i]!).setY(0).length());
      const i=gap[0]!>gap[1]! ? 0 : 1;
      const j=this.previous===i && gap[1-i]!>.08 ? 1-i : i;
      if(gap[j]!>(speed>.18 || entry>.02 ? .046 : .076)) {
        const duration=.167-.062*ease(speed,.25,1.5);
        const to=goals[j]!.clone().addScaledVector(this.velocity,duration*.9);
        this.swing={index:j,to,start:now,duration};
      }
    }
    return this.marks.map((p,i)=>{
      const s=this.swing;
      const t=s?.index===i ? MathUtils.clamp((now-s.start)/s.duration,0,1) : 0;
      const q=root.worldToLocal(p.clone().lerp(s?.to??p,ease(t,0,1)));
      q.y=ankle+.055*Math.sin(Math.PI*t)**2;
      return q;
    });
  }
}

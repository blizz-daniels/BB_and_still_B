import { expect, it } from "vitest";
import { Vector3 } from "three";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { westActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { seconds } from "../../src/gameplay/kalagun/cast/source-time";
import { PoseLayer } from "../../src/gameplay/kalos/explore/pose";
import { Combination } from "../../src/gameplay/kalos/explore/combat";
import { playSlash, slash } from "../../src/gameplay/kalos/explore/weapon-melee";

it.runIf(westActive).each(["charles","reggie"] as const)(
  "checks %s's captured jog for alternating heel lift and a continuous loop", lead => {
    const {root} = createLead(lead, defaultWardrobe[lead]);
    const stage = perform(root,0);
    const point = (name:string) => root.worldToLocal(root.getObjectByName(name)!.getWorldPosition(new Vector3()));
    const dt = seconds("Walk")/48;
    stage.reset();
    const samples = [];
    for (let i=0; i<=144; i++) {
      root.position.z -= 2.35*dt;
      stage.update(dt,2.35,true,undefined,(i%48)/48,false,{
        x:0,z:-2.35,control:{x:0,z:-2.35,aim:0,gaze:0},
      });
      if(i>=96) samples.push([point("footL"),point("footR"),point("pelvis")]);
    }
    for(const side of [0,1]){
      const heights=samples.map(row=>row[side]!.y);
      expect(Math.max(...heights)-Math.min(...heights)).toBeGreaterThan(.12);
      const peak=heights.indexOf(Math.max(...heights));
      expect(samples[peak]![1-side]!.y).toBeLessThan(heights[peak]!-.10);
    }
    for(const k of [0,1,2])
      expect(samples[0]![k]!.distanceTo(samples[48]![k]!)).toBeLessThan(.001);
    stage.dispose();
  },
);

it.runIf(westActive).each([24,30,60,120])(
  "keeps each sword take at source speed through impact at %i Hz", hz => {
    const {root} = createLead("charles",defaultWardrobe.charles);
    const layer = new PoseLayer();
    for (const move of ["Swing","Baton"] as const) {
      const cut = slash(move)!;
      const combo = new Combination();
      combo.move = move;
      let hits = 0;
      for (let i=0; i/hz<cut.span/30; i++) {
        combo.time = i/hz;
        playSlash(root,layer,cut,combo.t);
        if (combo.t>.25 && combo.t<.67) {
          expect(root.userData.motionTake).toBe(move==="Swing" ? "BatSlash" : "BatonSlash");
          expect(root.userData.takeSeconds).toBeCloseTo(cut.start/30+i/hz,5);
        }
        if (combo.active) hits++;
        layer.restore();
      }
      expect(hits).toBeGreaterThan(0);
    }
  },
);

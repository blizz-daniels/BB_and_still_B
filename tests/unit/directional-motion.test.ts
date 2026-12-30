import {
  FootfallClock,
  strideGait,
} from "../../src/engine/tyron/FootfallClock";
import { it, expect } from "vitest";
import { Vector3, MathUtils } from "three";
import {
  direction,
  localVelocity,
  travelIntent,
  gaitWeights,
  strideRate,
} from "../../src/gameplay/kalagun/cast/direction";
import { stride } from "../../src/gameplay/kalagun/cast/stride";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import {
  defaultWardrobe,
  protagonistIds,
} from "../../src/gameplay/characters/wardrobe-schema";

it("recovers eight camera-relative directions after yaw and normalizes mixed controls", () => {
  const labels = [
    "forward",
    "forward-right",
    "right",
    "back-right",
    "back",
    "back-left",
    "left",
    "forward-left",
  ];
  for (const yaw of [-6.24, -2.36, 0, 1.3, Math.PI, 11.9]) {
    labels.forEach((name, i) => {
      const theta = (i * Math.PI) / 4;
      const travel = travelIntent(
        Math.round(Math.sin(theta)),
        Math.round(Math.cos(theta)),
        yaw,
        false,
        true,
      );
      const { right, forward } = localVelocity(travel, yaw);
      expect(direction(right, forward)).toBe(name);
      expect(Math.hypot(right, forward)).toBeLessThanOrEqual(5.30001);
      expect(right * Math.cos(theta) - forward * Math.sin(theta)).toBeCloseTo(
        0,
      );
    });
    const analog = travelIntent(0, 0.5, yaw, false, false);
    expect(Math.hypot(analog.x, analog.z)).toBeCloseTo(2.35 / 2);
    expect(direction(0, 0.04)).toBe("idle");
  }
});
it("brakes through zero on a reversal and discards blocked momentum", () => {
  const s = stride(() => {});
  const move = (x: number) =>
    s.advance(1 / 60, { x, z: 0, jump: false }, true).x;
  for (let i = 0; i < 30; i++) move(4);
  expect(move(-4)).toBeGreaterThan(3);
  for (let i = 0; i < 12; i++) move(-4);
  expect(move(-4)).toBeLessThan(0);
  s.resolved(0, 0, true);
  expect(move(0)).toBe(0);
});
it("keeps gait weights normalized and the contact clock continuous through sprint and recovery", () => {
  const { root } = createLead("charles", defaultWardrobe.charles);
  const anim = perform(root, 0.96);
  for (let i = 0; i < 240; i++) {
    const speed = 0.35 + 5 * Math.sin((Math.PI * i) / 240);
    const { walk, jog, run } = gaitWeights(speed);
    expect(walk + jog + run).toBeCloseTo(1);
    expect(Math.min(walk, jog, run)).toBeGreaterThanOrEqual(0);
    const before = root.userData.stridePhase;
    anim.update(1 / 60, speed, true, undefined, undefined, false, {
      x: 0,
      z: -speed,
    });
    expect(
      MathUtils.euclideanModulo(root.userData.stridePhase - before, 3),
    ).toBeCloseTo(strideRate(speed) / 60, 6);
  }
  const phase = root.userData.stridePhase;
  anim.update(1 / 60, 0, true, "Reach");
  anim.update(1 / 60, 1.4, true, undefined, undefined, false, { x: 1.4, z: 0 });
  expect(root.userData.motion).toBe("Stroll");
  expect(root.userData.stridePhase).toBeCloseTo(
    (phase + strideRate(1.4) / 60) % 3,
  );
  anim.dispose();
});
for (const id of protagonistIds) {
  it(
    id +
      " leads with the correct side at the same phase, including after changing outfit",
    () => {
      const model = createLead(id, defaultWardrobe[id]);
      const { root } = model;
      const anim = perform(root, 0);
      const pelvis = root.getObjectByName("pelvis")!;
      const foot = root.getObjectByName("footL")!;
      const yaw: number[] = [],
        ankles: number[] = [];
      for (const side of [-1, 1]) {
        anim.reset();
        model.dress({
          outfit: side === 1 ? "alternate" : "signature",
          accessory: false,
        });
        for (let i = 0; i < 35; i++) {
          root.position.x += (side * 4) / 60;
          anim.update(1 / 60, 4, true, undefined, (i * 0.03) % 1, false, {
            x: side * 4,
            z: 0,
            terrain: () => 0,
          });
        }
        yaw.push(pelvis.rotation.y);
        const p = foot.getWorldPosition(new Vector3());
        expect(p.y).toBeGreaterThan(0.065);
        expect(p.y).toBeLessThan(0.16);
        ankles.push(p.x - root.position.x);
      }
      expect(yaw[0]! - yaw[1]!).toBeGreaterThan(0.4);
      expect(ankles[1]! - ankles[0]!).toBeGreaterThan(0.1);
      anim.dispose();
    },
  );
}
it("locks the supporting foot in world space on a raised surface and releases it during a jump", () => {
  const { root } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  const foot = root.getObjectByName("footL")!;
  const velocity = { x: 0, z: -1.4, terrain: () => 0.065 };
  let start = new Vector3();
  for (let i = 0; i < 78; i++) {
    root.position.z += velocity.z / 60;
    actor.update(1 / 60, 1.4, true, undefined, (i % 60) / 60, false, velocity);
    const p = foot.getWorldPosition(new Vector3());
    if (i === 62) start = p;
    if (i >= 63) {
      expect(p.y).toBeCloseTo(0.065 + 0.095 * 176 / 178, 3);
      expect(Math.abs(p.z - start.z)).toBeLessThan(0.018);
    }
  }
  actor.update(1 / 60, 1.4, false, undefined, undefined, false, velocity);
  expect(root.userData.motion).toBe("Jump");
  actor.dispose();
});

it("keeps the ankle path continuous when a left sprint reverses within a few ticks", () => {
  const { root } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  const foot = root.getObjectByName("footL")!;
  // Fixed 20 Hz samples across a reversal at the Grand. The contact clock
  // crosses a full cycle before the first brake tick.
  const samples = [
    [-4, 0.83],
    [-4, 0.93],
    [-4, 0.031],
    [-3.16, 0.106],
    [-1.98, 0.156],
    [-0.77, 0.168],
    [0.26, 0.184],
    [0.96, 0.222],
    [1.66, 0.28],
    [2.36, 0.35],
  ] as const;
  for (let i = 0; i < 20; i++)
    actor.update(0.05, 4, true, undefined, 0.73, false, { x: -4, z: 0 });
  let previous: Vector3 | undefined;
  for (const [x, contact] of samples) {
    root.position.x += x * 0.05;
    actor.update(0.05, Math.abs(x), true, undefined, contact, false, {
      x,
      z: 0,
    });
    const ankle = foot.getWorldPosition(new Vector3()).sub(root.position);
    if (previous && Math.abs(x) < 1.7)
      expect(ankle.distanceTo(previous)).toBeLessThan(0.16);
    previous = ankle;
  }
  expect(root.userData.direction).toBe("right");
  actor.dispose();
});
it("schedules Kalagun footsteps on the same blended contact clock", () => {
  const clock = new FootfallClock();
  let phase = 0.89;
  const markers: string[] = [];
  for (let i = 0; i < 180; i++) {
    const speed = 1.4 + 3.9 * Math.sin((i * Math.PI) / 180);
    const cadence = strideRate(speed);
    const event = clock.advance(strideGait(speed), 1 / 60, 1, cadence);
    if (event) markers.push(event.foot);
    phase = (phase + cadence / 60) % 1;
    expect(clock.phase).toBeCloseTo(phase, 6);
  }
  expect(markers.length).toBeGreaterThan(6);
  expect(markers.every((m, i) => m === (i % 2 ? "right" : "left"))).toBe(true);
});

import { contacts } from "../../src/gameplay/kalos/explore/contact";
import { Group } from "three";
it.each(protagonistIds)("holds %s's idle ankle relative to the rising Grand lift", id => {
  const {root} = createLead(id, defaultWardrobe[id]);
  const actor = perform(root,0), ik = contacts(root), cab = new Group();
  const feet = ["L","R"].map(side => root.getObjectByName("foot"+side)!);
  const starts: Vector3[] = [];
  let peak = 0, hover = 0, penetration = 0;
  for (let i=0;i<325;i++) {
    ik.reset();
    root.position.y = cab.position.y = 9*(1-Math.cos(Math.PI*i/324));
    root.position.z = cab.position.z = 0.01*i;
    root.position.x = Math.sin(i / 40) * 0.035; // lateral weight shift
    actor.update(1/60,0,true);
    ik.ground(()=>cab.position.y,cab);
    feet.forEach((foot,j)=>{
      const p = cab.worldToLocal(foot.getWorldPosition(new Vector3()));
      if (i===30) starts[j]=p;
      if (i>30) {
        peak=Math.max(peak,p.distanceTo(starts[j]!));
        hover=Math.max(hover,p.y-root.userData.fit.ankle);
        penetration=Math.max(penetration,root.userData.fit.ankle-p.y);
      }
    });
  }
  console.log(id,{peak,hover,penetration});
  expect(peak).toBeLessThan(0.02);
  expect(hover).toBeLessThan(0.02);
  expect(penetration).toBeLessThan(0.01);
  actor.dispose();
});

it("tilts the planted shoe over a grade without treating the stair edge as a slope", () => {
  function rise(height: (z:number)=>number) {
    const {root} = createLead("charles", defaultWardrobe.charles);
    const actor = perform(root,0);
    const foot = root.getObjectByName("footL")!;
    const velocity = {x:0,z:-1.4,terrain: (_x:number,z:number)=>height(z)};
    for (let i=0;i<=66;i++) {
      root.position.z = (66-i)*1.4/60;
      root.position.y = height(root.position.z);
      actor.update(1/60,1.4,true,undefined,(i%60)/60,false,velocity);
    }
    const y = foot.localToWorld(new Vector3(0,0,-0.15)).y - foot.localToWorld(new Vector3(0,0,0.08)).y;
    actor.dispose();
    return y;
  }
  expect(rise(z=>-z*0.2)).toBeCloseTo(0.045,2);
  expect(rise(z=>z < -0.22 ? 0.16 : 0)).toBeCloseTo(0,2);
});

it("shortens slow analog steps and steps out on the free side after stopping", () => {
  expect(strideRate(0)).toBe(0);
  expect(strideRate(0.52)).toBeGreaterThan(0.56);
  expect(strideRate(1.4)).toBeCloseTo(30/31);
  expect(strideRate(0.52)).toBeCloseTo(strideRate(1.4));
  const feet = new FootfallClock();
  feet.advance("walk", 0.2, 1, 1);
  feet.stop(true);
  feet.stop(true);
  expect(feet.advance("walk", 0.13, 1, 1)?.foot).toBe("right");
  feet.stop(true);
  expect(feet.advance("jog", 0.13, 1, 1)?.foot).toBe("left");
  feet.stop();
  expect(feet.advance("walk", 0.13, 1, 1)?.foot).toBe("left");
});

it.each(protagonistIds)("keeps %s upright from rest through short steps and a walk", id => {
  const {root, body} = createLead(id, defaultWardrobe[id]);
  const anim = perform(root, 0);
  const clock = new FootfallClock();
  const ankle = 0.095 * (id === "charles" ? 176 : 184) / 178;
  const fit = root.userData.fit;
  expect(fit.ankle).toBeCloseTo(ankle, 6);
  const legs = ["L","R"].map(side => ["hip","knee","foot"].map(
    joint => root.getObjectByName(joint + side)!,
  ));
  const rest = body.skeleton.bones.map(b => b.position.clone());
  const bend = (i:number) => {
    const [h,k,f] = legs[i]!.map(b => b.getWorldPosition(new Vector3()));
    return MathUtils.radToDeg(k!.clone().sub(h!).angleTo(f!.sub(k!)));
  };
  for (let i = -60; i < 240; i++) {
    const speed = i < 0 ? 0 : i < 120 ? Math.min((i + 1) / 6, 0.53) : 1.4;
    if (speed > 0.3) clock.advance("walk", 1/60, 1, strideRate(speed));
    root.position.z -= speed / 60;
    anim.update(1/60, speed, true, undefined, speed > 0.3 ? clock.phase : undefined, false, {
      x: 0, z: -speed, control: { x: 0, z: i < 0 ? 0 : i < 120 ? -0.53 : -1.4, aim: 0, gaze: 0 },
      terrain: () => 0,
    });
    if (i < -1) continue;
    if (i < 120) expect(Math.min(bend(0), bend(1))).toBeLessThan(30);
    if (i === -1) {
      for (const leg of legs) {
        const foot = leg[2]!.getWorldPosition(new Vector3());
        expect(foot.y).toBeCloseTo(ankle, 3);
        expect(Math.abs(foot.x)).toBeCloseTo(fit.stance, 3);
      }
    }
    if (i >= 0 && i < 10)
      expect(Math.abs(legs[1]![2]!.getWorldPosition(new Vector3()).z)).toBeLessThan(0.006);
    // Only assisted short steps lock the planted ankle. Full walks use the FBX track.
    if (i >= 120 && root.userData.sourceRun) {
      expect(root.userData.motionTake).toBe(id==="charles"?"Stroll":"QuickWalk");
      expect(root.userData.direction).toBe("forward");
    } else if (i > 15 && clock.phase % 0.5 > 0.15 && clock.phase % 0.5 < 0.23) {
      const loaded = clock.phase < 0.5 ? 0 : 1;
      expect(bend(loaded)).toBeLessThan(27);
      expect(legs[loaded]![2]!.getWorldPosition(new Vector3()).y).toBeCloseTo(ankle, 3);
    }
  }
  body.skeleton.bones.forEach((b, i) => expect(b.position.distanceTo(rest[i]!)).toBeLessThan(1e-7));
  anim.dispose();
});

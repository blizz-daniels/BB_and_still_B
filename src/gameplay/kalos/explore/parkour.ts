import { seconds, interval, once } from "../../kalagun/cast/source-time";
import { type BufferGeometry, type SkinnedMesh, Group, MathUtils, Quaternion, Vector3 as V } from "three";
import type { Route } from "./traversal";
import { PoseLayer, reach } from "./pose";
import { solve } from "./contact";
import { characterFootOffset as feet } from "../../../engine/physics/physics-world";
import type { RigFit } from "../../kalagun/cast/stance";

const { smoothstep: ease, lerp, clamp } = MathUtils;

// Durations come from retained source intervals. Approach and landing
// distances are planned separately. Overlapping takes both run at 1x.
export function routeSeconds(kind: Route["kind"], reggie = false) {
  if (kind === "Slide") return seconds("FeetFirst");
  if (kind === "Roll") return seconds(reggie ? "RollToRun" : "ForwardRoll");
  if (kind === "Step over") return interval("RunningLeap", 7, 40);
  if (kind === "Speed vault")
    return interval("BoxPass", 6, 26) + interval("RunningLeap", 24, 40);
  return interval("WallDrive", 8, 37) + interval("RunningLeap", 24, 40);
}

export function routeSamples(kind: Route["kind"], elapsed: number, reggie: boolean) {
  if (kind === "Slide" || kind === "Roll") {
    const name = kind === "Slide" ? "FeetFirst" : reggie ? "RollToRun" : "ForwardRoll";
    return [{ name, phase: once(name,elapsed), weight: 1, mirror: false }];
  }
  if (kind === "Step over")
    return [{name:"RunningLeap", phase:once("RunningLeap",elapsed,7/42,40/42), weight:1, mirror:reggie}];
  const box = kind === "Speed vault";
  const name = box ? "BoxPass" : "WallDrive";
  const entry = box ? 6 : 8, cut = box ? 26 : 37, end = box ? 32 : 51;
  const first = interval(name, entry, cut);
  const last = interval(name, entry, end);
  const count = box ? 106 : 54;
  const samples = [];
  if (elapsed < last)
    samples.push({ name, phase:once(name,elapsed,entry/count,end/count), weight:1, mirror:box ? !reggie : reggie });
  if (elapsed >= first)
    samples.push({ name:"RunningLeap", phase:once("RunningLeap",elapsed-first,24/42,40/42),
      weight:ease(elapsed, first, last), mirror:reggie });
  return samples;
}

// Only the collision route translates the player. Each take is sampled in
// increasing frame order. The body offset is relative to the current surface.
export function parkour(g: Group, p: Route, layer: PoseLayer) {
  const t = clamp(p.time / p.duration, 0, 1);
  const w = ease(t, 0, 0.14) * (1 - ease(t, 0.86, 1));
  if (!w) return;
  const bone = (name: string) => g.getObjectByName(name)!;
  const pos = (name: string) => bone(name).getWorldPosition(new V());
  const sway = bone("sway"), fit: RigFit = g.userData.fit;
  const reggie = g.userData.assetId === "CHR-REGGIE-001";
  const body = layer.body;
  for (const sample of routeSamples(p.kind,p.time,reggie))
    body.sample(g,sample.name,sample.phase,w*sample.weight,sample.mirror);
  if (p.kind === "Slide" || p.kind === "Roll") {
    sway.position.y *= lerp(1, fit.leg / 0.7564, w);
    // During inversion it is the back or shoulder, not a shoe, that
    // supports the character. Account for the Creator's head volume too.
    let floor = Math.min(pos("pelvis").y - 0.125, pos("chest").y - 0.145,
      bone("head").localToWorld(new V(0, 0.13, 0)).y - 0.145);
    for (const side of ["L","R"]) {
      const foot = bone("foot"+side);
      floor = Math.min(floor, pos("knee"+side).y-0.084, pos("elbow"+side).y-0.06,
        pos("hand"+side).y-0.04,
        ...[-0.175,0.08].map(z => foot.localToWorld(new V(0,-fit.ankle,z)).y));
    }
    sway.position.y += clamp(g.position.y - floor, -0.05, 0.31) * w;
    keepAboveFloor(g, g.position.y);
    return;
  }

  const step = p.kind === "Step over", box = p.kind === "Speed vault";
  const mantle = p.kind === "Mantle", wall = !box && !step;
  const ground = p.from.y - feet, finish = p.to.y - feet;
  const edge = p.edge.y, height = edge - ground;
  const across = new V(-p.dir.z, 0, p.dir.x);
  const sign = reggie ? -1 : 1;
  const support = sign > 0 ? "R" : "L";
  const landing = ease(t, 0.67, 0.91);
  const rise = ease(t, 0.035, 0.51);
  const stand = bone("pelvis").position.y;
  const landingBend = (mantle ? 0.065 : 0.12) * Math.sin(Math.PI * ease(t, 0.78, 1));
  let y = lerp(ground, finish, landing) + stand - landingBend;
  if (wall) {
    // Enter with an overhead catch, pull to the wrists, tuck, then step up.
    const grab = edge - 0.52;
    const pull = lerp(grab, edge + 0.58, ease(t,0.29,0.69));
    const exit = finish + stand - landingBend;
    y = lerp(lerp(ground+stand, pull, ease(t,0.035,0.29)), exit,
      mantle ? ease(t,0.68,0.94) : ease(t,0.705,0.94));
  } else if (box) {
    // The box source turns around after frame 32. Exit on the forward
    // landing of the running jump before that turn can enter the pose.
    y = lerp(y, edge + 0.49, rise * (1-ease(t,0.56,0.90)));
  } else {

    y += (height * 0.71 + 0.055) * Math.sin(Math.PI * ease(t,0.025,0.91));
  }
  sway.position.y = lerp(sway.position.y, y - g.position.y - stand, w);
  sway.position.z *= 1-w;

  // Prevent a leading shoe from entering the face of a wall. Lift it
  // over the lip once the thigh has risen far enough to cross.
  const frame = g.getWorldQuaternion(new Quaternion());
  for (const side of ["L","R"]) {
    const foot = bone("foot"+side), hip = bone("hip"+side);
    const s = side === "R" ? 1 : -1;
    const ankle = pos("foot"+side), target = ankle.clone();
    const distance = target.clone().sub(p.edge).dot(p.dir);
    const lead = side !== support;
    const lift = wall ? (lead ? 0.47 : 0.56) : (lead ? 0.11 : 0.26);
    const tuck = ease(t, lift, lift + (wall ? 0.16 : 0.18)) *
      (1 - ease(t, lead ? 0.65 : 0.73, lead ? 0.83 : 0.89));
    const toe = foot.localToWorld(new V(0, -fit.ankle, -0.17));
    const sole = Math.min(toe.y, foot.localToWorld(new V(0, -fit.ankle, 0.07)).y);
    const base = lerp(ground, finish, landing);
    const clearance = Math.max(0.095, ankle.y - sole);
    if (wall && t < lift + 0.14 && ankle.y < edge + clearance)
      target.addScaledVector(p.dir, -Math.max(0, distance + 0.19));
    if (box || step) {
      const forward = (lead ? 0.26 : -0.31) * tuck;
      const local = target.clone().sub(g.position).dot(p.dir);
      target.addScaledVector(p.dir, (forward - local) * tuck * 0.65);
      if (box) target.addScaledVector(across, -sign * 0.16 * tuck);
    }
    target.y = Math.max(target.y, base + clearance,
      lerp(ground,edge+0.058,tuck) + clearance);
    if (wall) {
      const onTop = ease(t, lead ? 0.46 : 0.53, lead ? 0.64 : 0.68);
      const plant = mantle ? 1 : 1-ease(t,0.72,0.84);
      target.y = Math.max(target.y,lerp(ground,edge+0.035,onTop*plant)+clearance);
      if (t < 0.65 && target.y < edge+clearance)
        target.addScaledVector(p.dir,-Math.max(0,target.clone().sub(p.edge).dot(p.dir)+0.24));
    }
    // Unfold under the hips once on the far side. Don't extend the
    // captured trailing leg back through the rail on the downbeat.
    if (t > 0.62) {
      const place = ease(t,0.62,0.79);
      const ahead = target.clone().sub(g.position).dot(p.dir);
      target.addScaledVector(p.dir,(clamp(ahead,-0.18,0.24)-ahead)*place);
    }
    if (t > 0.74 && (lead || mantle))
      target.y = lerp(target.y, finish + fit.ankle, ease(t,0.74,0.9));
    // Open the knees during the catch so they clear the vertical face.
    const spread = wall ? 0.28 + 0.68*ease(t,0.14,0.3)*(1-ease(t,0.48,0.64)) : 0.28;
    const pole = new V(s*spread - (box ? sign*0.54*tuck : 0), 0.15, -1).applyQuaternion(frame);
    solve(hip, bone("knee"+side), foot, target, pole, w);
    const shoe = foot.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(frame);
    foot.quaternion.slerp(shoe, w * (0.38*tuck + 0.87*ease(t,0.75,0.9)));
  }
  if (t < 0.22 || t > 0.77) keepAboveFloor(g,t < 0.22 ? ground : finish);
  if (step) return;
  const contact = wall ? ease(t,0.14,0.28)*(1-ease(t,0.57,0.72))
    : ease(t,0.09,0.23)*(1-ease(t,0.47,0.62));
  for (const side of ["L","R"]) {
    if (box && side !== support) continue;
    const hand = p.edge.clone().addScaledVector(across,(side === "R"?1:-1)*0.225);
    // Set the wrist just outside the lip so the forearm clears it.
    if (wall) hand.addScaledVector(p.dir, -0.055);
    hand.y += wall ? 0.071 : 0.054;
    reach(g,side,hand,contact);
    const wrist = bone("hand"+side);
    const palm = wrist.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(frame);
    palm.multiply(new Quaternion().setFromAxisAngle(new V(1,0,0),1.5));
    wrist.quaternion.slerp(palm, contact);
  }
}

// Sample a small support hull per bone, including actual footwear, hands
// and hair. Cache indices by geometry so changing outfits rebuilds the fit.
const hulls = new WeakMap<BufferGeometry, number[]>();
function keepAboveFloor(g: Group, floor: number) {
  const body = g.getObjectByName("sway") as SkinnedMesh;
  const geo = body.geometry;
  let hull = hulls.get(geo);
  if (!hull) {
    const point = geo.getAttribute("position"), index = geo.getAttribute("skinIndex");
    const seen = new Set<number>();
    for (const [x,y,z] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
        [0,-1,1],[0,-1,-1],[0,1,1],[0,1,-1]] as const) {
      const peaks: number[] = [], ids: number[] = [];
      for (let i=0;i<point.count;i++) {
        const k=index.getX(i);
        const d=point.getX(i)*x+point.getY(i)*y+point.getZ(i)*z;
        if(d>(peaks[k]??-Infinity)){peaks[k]=d;ids[k]=i;}
      }
      ids.forEach(id=>seen.add(id));
    }
    hull = [...seen];
    hulls.set(geo,hull);
  }
  g.updateWorldMatrix(true,true);
  body.updateMatrixWorld(true);
  const point = new V();
  let min = Infinity;
  for (const i of hull) min=Math.min(min,body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld).y);
  if (min < floor) body.position.y += Math.min(0.12,floor-min);
}

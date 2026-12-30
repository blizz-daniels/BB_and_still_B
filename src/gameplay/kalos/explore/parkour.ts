import { seconds, interval, once } from "../../kalagun/cast/source-time";
import { type BufferGeometry, type SkinnedMesh, Group, MathUtils, Quaternion, Vector3 as V } from "three";
import type { Route } from "./traversal";
import { PoseLayer, reach } from "./pose";
import { solve } from "./contact";
import { characterFootOffset as feet } from "../../../engine/physics/physics-world";
import type { RigFit } from "../../kalagun/cast/stance";

const { smoothstep: ease, lerp, clamp } = MathUtils;

// The matched lift and landing share an identical apex. WallDrive ends
// folded over the lip, so start the next take during its last six frames.
export function join(kind: Route["kind"]) {
  return kind === "Speed vault" ? seconds("VaultLift") : interval("WallDrive",0,48);
}
export function routeSeconds(kind: Route["kind"], reggie = false, stopping = false) {
  if (kind === "Slide") return seconds("FeetFirst");
  if (kind === "Roll") return seconds(reggie ? "RollToRun" : "ForwardRoll");
  if (kind === "Step over") return seconds("RunningLeap");
  return join(kind) + seconds(kind === "Mantle" ? "TopOut" : stopping ? "StandLanding" : "RunLanding");
}

// Release the capsule after impact compression. The rest of the captured
// run-out plays under live steering and normal collision detection.
export function crossingSeconds(kind: Route["kind"], reggie = false) {
  return kind === "Speed vault" || kind === "Fence climb"
    ? join(kind) + interval("RunLanding",0,16) : routeSeconds(kind,reggie);
}
export function routeSamples(kind: Route["kind"], elapsed: number, reggie: boolean, stopping = false) {
  if (kind === "Slide" || kind === "Roll" || kind === "Step over") {
    const name = kind === "Step over" ? "RunningLeap" : kind === "Slide" ? "FeetFirst"
      : reggie ? "RollToRun" : "ForwardRoll";
    return [{ name, phase: once(name,elapsed), weight: 1, mirror: reggie && kind==="Step over" }];
  }
  const box = kind === "Speed vault", name = box ? "VaultLift" : "WallDrive";
  const next = kind === "Mantle" ? "TopOut" : stopping ? "StandLanding" : "RunLanding";
  const first = join(kind), last = seconds(name);
  const samples = [];
  if (elapsed < last)
    samples.push({name, phase:once(name,elapsed), weight:1, mirror:reggie});
  if (elapsed >= first)
    samples.push({name:next, phase:once(next,elapsed-first),
      weight:box ? 1 : ease(elapsed,first,last), mirror:reggie});
  return samples;
}

export function runOut(g: Group, layer: PoseLayer, time: number, weight: number, stopping: boolean) {
  const name = stopping ? "StandLanding" : "RunLanding";
  const w = weight * (1-ease(time,seconds(name)-.23,seconds(name)));
  if (w <= 0) return;
  layer.body.sample(g,name,once(name,time),w,g.userData.assetId==="CHR-REGGIE-001");
  const sway = g.getObjectByName("sway")!;
  sway.position.z *= 1-w;
  keepAboveFloor(g,g.position.y);
}

// Contact marks in the source takes. The remap drives only obstacle
// clearance and the motor path. Animation clocks always use p.time.
export function crossingPhase(p: Route) {
  const wall = p.kind === "Fence climb" || p.kind === "Mantle";
  const f = 30*p.time;
  if (p.kind === "Slide" || p.kind === "Roll") return Math.min(1,p.time/p.duration);
  const marks: [number,number][] = wall
    ? [[0,0],[16,.27],[33,.5],[45,.66],[52,.74],[p.kind==="Mantle"?68:58,.9],[30*p.duration,1]]
    : p.kind === "Speed vault"
      ? [[0,0],[17,.2],[24,.35],[32,.54],[36,.73],[42,.9],[30*p.duration,1]]
      : [[0,0],[9,.22],[20,.52],[26,.73],[31,.9],[30*p.duration,1]];
  for(let i=1;i<marks.length;i++) {
    const [a,u]=marks[i-1]!, [b,v]=marks[i]!;
    if (f<=b) return lerp(u,v,clamp((f-a)/(b-a),0,1));
  }
  return 1;
}

// Only the collision route translates the player. Each take is sampled in
// increasing frame order. The body offset is relative to the current surface.
export function parkour(g: Group, p: Route, layer: PoseLayer) {
  const reggie = g.userData.assetId === "CHR-REGGIE-001";
  const t = crossingPhase(p);
  const end = routeSeconds(p.kind,reggie,p.stopping);
  const w = ease(p.time,0,.135) * (1-ease(p.time,end-.2,end));
  if (!w) return;
  const bone = (name: string) => g.getObjectByName(name)!;
  const pos = (name: string) => bone(name).getWorldPosition(new V());
  const sway = bone("sway"), fit: RigFit = g.userData.fit;
  const body = layer.body;
  for (const sample of routeSamples(p.kind,p.time,reggie,p.stopping))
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
  const landing = ease(t, 0.74, 0.9);
  const stand = bone("pelvis").position.y;
  const f = p.time*30;
  const source = stand+sway.position.y;
  // Use the captured compression and rise once the feet are over the
  // landing. Only the airborne height depends on the measured obstacle.
  let y: number;
  if (wall) {
    const grab = edge - .48;
    const pull = lerp(grab,edge+.55,ease(f,17,42));
    y = lerp(ground+stand,pull,ease(f,4,17));
    if (mantle) y = lerp(y,finish+source,ease(f,48,55));
    else {
      const down = clamp((f-45)/13,0,1);
      y = lerp(y,finish+source,down*down);
    }
  } else if (box) {
    const rise = ease(f,16,31);
    const down = clamp((f-32)/10,0,1);
    y = lerp(lerp(ground,finish,landing)+source, edge+.59,rise*(1-down*down));
  } else {
    y = lerp(ground,finish,landing)+source +
      (height*.71+.038)*Math.sin(Math.PI*ease(f,9,31));
  }
  sway.position.y = lerp(sway.position.y, y - g.position.y - stand, w);
  sway.position.z *= 1-w;

  // Prevent a leading shoe from entering the face of a wall. Lift it
  // over the lip once the thigh has risen far enough to cross.
  const fitWeight = w*(1-ease(t,.765,.92));
  const frame = g.getWorldQuaternion(new Quaternion());
  for (const side of ["L","R"]) {
    const foot = bone("foot"+side), hip = bone("hip"+side);
    const s = side === "R" ? 1 : -1;
    const ankle = pos("foot"+side), target = ankle.clone();
    const distance = target.clone().sub(p.edge).dot(p.dir);
    const lead = wall ? side !== support : side === support;
    const lift = wall ? (lead ? 0.47 : 0.56) : (lead ? 0.135 : 0.27);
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
    if (!wall && t < .48) {
      // The knee and toe have to stay outside the face until the shoe
      // clears it. Release gradually as the leg passes above the edge.
      const over = ease(target.y-clearance-edge,-.015,.05);
      const forward = target.clone().sub(p.edge).dot(p.dir);
      target.addScaledVector(p.dir, -Math.max(0,forward+.24)*(1-over));
    }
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
    solve(hip, bone("knee"+side), foot, target, pole, fitWeight);
    const shoe = foot.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(frame);
    foot.quaternion.slerp(shoe, fitWeight * (0.38*tuck + 0.87*ease(t,0.75,0.9)));
  }
  if (t < 0.22 || t > 0.77) keepAboveFloor(g,t < 0.22 ? ground : finish);
  if (step) return;
  const brace = wall ? ease(t,0.14,0.28)*(1-ease(t,0.57,0.72))
    : ease(t,0.29,0.43)*(1-ease(t,0.51,0.66));
  for (const side of ["L","R"]) {
    const contact = box && side !== support
      ? ease(t,.025,.085)*(1-ease(t,.27,.39)) : brace;
    if (contact <= 0) continue;
    const hand = p.edge.clone().addScaledVector(across,(side === "R"?1:-1)*0.225);
    // Set the wrist just outside the lip so the forearm clears it.
    hand.addScaledVector(p.dir, wall ? -.055 : side !== support ? -.16 : -.07);
    hand.y += wall ? .071 : side !== support ? .12 : .082;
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

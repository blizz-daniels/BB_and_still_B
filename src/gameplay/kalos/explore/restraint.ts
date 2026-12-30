import * as T from "three";
import { accent } from "../../kalagun/cast/layers";
import { once } from "../../kalagun/cast/source-time";
import { solve } from "./contact";
import type { PoseLayer } from "./pose";

const V = T.Vector3;
const sides = ["R", "L"] as const;
const s = T.MathUtils.smoothstep;

export function handsUp(g: T.Group, pose: PoseLayer, t: number) {
  accent(g, pose.saved, "HandsUp", once("HandsUp", t), s(t, 0, .22));
}

// Attach each band independently. The short link only appears when both
// wrists are together. No geometry is left on a released or unloaded actor.
export class Restraint {
  private root = new T.Group();
  private metal = new T.MeshStandardMaterial({ color: 0xc5d4de, roughness: .32, metalness: .32 });
  private band = new T.TorusGeometry(.045, .009, 7, 20);
  private link = new T.BoxGeometry(.024, .022, 1);
  private bridge = new T.Mesh(this.link, this.metal);
  private cuffs = sides.map(() => new T.Mesh(this.band, this.metal));
  constructor(g: T.Group) {
    this.root.name = "Patrol cuffs";
    this.root.add(...this.cuffs, this.bridge);
    g.add(this.root);
  }
  hide() {
    this.root.visible = false;
  }
  dispose() {
    this.root.removeFromParent();
    this.band.dispose();
    this.link.dispose();
    this.metal.dispose();
  }
  apply(g: T.Group, pose: PoseLayer, upright: boolean, t: number) {
    const point = (name: string) => g.worldToLocal(g.getObjectByName(name)!.getWorldPosition(new V()));
    const hips = point("pelvis");
    pose.arms(g);
    for (const [i, side] of sides.entries()) {
      const sign = i === 0 ? 1 : -1;
      const weight = s(t, i * .27, .83 + i * .27);
      const goal = upright
        ? hips.clone().add(new V(.073 * sign, .025, .215))
        : new V(-.075, .315, -.225 + sign * .07);
      // Guide the elbows around the outside of the torso during the turn.
      const arc = Math.sin(Math.PI * weight);
      if (upright) goal.x += sign * .37 * arc;
      else goal.y += .21 * arc;
      const pole = upright ? new V(sign, -.45, .8) : new V(-.5, .75, sign);
      solve(g.getObjectByName("shoulder" + side)!, g.getObjectByName("elbow" + side)!,
        g.getObjectByName("hand" + side)!, g.localToWorld(goal),
        pole.applyQuaternion(g.getWorldQuaternion(new T.Quaternion())), weight);
      const ring = this.cuffs[i]!;
      ring.visible = weight >= .999;
      ring.position.copy(point("hand" + side));
      const axis = point("elbow" + side).sub(ring.position).normalize();
      ring.position.addScaledVector(axis, .02);
      ring.quaternion.setFromUnitVectors(new V(0, 0, 1), axis);
    }
    this.root.visible = this.cuffs[0]!.visible;
    const start = this.cuffs[0]!.position, end = this.cuffs[1]!.position;
    const length = start.distanceTo(end);
    this.bridge.visible = this.cuffs[1]!.visible && length < .21;
    this.bridge.position.copy(start).lerp(end, .5);
    this.bridge.scale.z = length;
    this.bridge.quaternion.setFromUnitVectors(new V(0, 0, 1), end.clone().sub(start).normalize());
  }
}

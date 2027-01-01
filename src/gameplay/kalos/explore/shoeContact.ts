import { Vector3, type Object3D } from "three";
import type { Footfall } from "../../../engine/tyron/FootfallClock";

// The animation mixer seeds a clip with the stride phase, then runs each
// take independently. Read the final blended pose after foot IK instead.
export function shoeContacts(root: Object3D) {
  const legs = (["left", "right"] as const).map((foot) => ({
    foot,
    bone: root.getObjectByName(foot === "left" ? "footL" : "footR")!,
    point: new Vector3(),
    lifted: false,
  }));
  let elapsed = Infinity;
  let last: "left" | "right" | undefined;
  return (
    dt: number,
    moving: boolean,
    emit: (hit: Footfall, point: Vector3) => void,
    speed: number,
  ) => {
    elapsed += dt;
    if (!moving) last = undefined;
    for (const leg of legs) {
      if (!moving) {
        leg.lifted = false;
        continue;
      }
      const point = leg.bone.getWorldPosition(leg.point);
      point.y -= root.userData.fit.ankle * root.scale.y;
      const height = point.y - root.position.y;
      // Hysteresis ignores rocking on a planted shoe and idle ankle jitter.
      if (height > 0.024) leg.lifted = true;
      if (!leg.lifted || height > 0.014) continue;
      leg.lifted = false;
      // A clip blend can lift the same planted heel twice. Allow resync after a missed stride.
      if (elapsed < 0.14 || (last === leg.foot && elapsed < 1.25)) continue;
      last = leg.foot;
      elapsed = 0;
      emit(
        {
          foot: leg.foot,
          strength: Math.min(
            1.1,
            0.56 +
              Math.min(speed, 1.5) * 0.21 +
              Math.max(0, speed - 1.5) * 0.06,
          ),
        },
        point,
      );
    }
  };
}

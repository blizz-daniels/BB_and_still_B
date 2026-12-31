import * as T from "three";
import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { FullPose } from "../../kalagun/cast/full-pose";
import { kalaMotion } from "../../kalagun/cast/kalos-rig";
import type { Chase } from "./pursuit";

const uri = import.meta.glob("/.kala-cache/standoff.local.bin", {
  query: "?url&inline",
  import: "default",
  eager: true,
})["/.kala-cache/standoff.local.bin"] as string | undefined;
const ids = {
  CrouchIdle: 397,
  CrouchAim: 398,
  LowLeft: 385,
  LowRight: 386,
  ShoulderAim: 387,
  WeaponKick: 388,
  ArmedRun: 345,
  ArmedWalk: 344,
};
type Role = keyof typeof ids;
const role = (name: Role) => "Standoff" + name;
export const capturedCover = !!uri;
if (uri) {
  const raw = unzlibSync(
    Uint8Array.from(atob(uri.split(",")[1]!), (c) => c.charCodeAt(0)),
  );
  const pack = JSON.parse(new TextDecoder().decode(raw));
  if (pack.version !== 1) throw Error("Unexpected standoff motion version");
  for (const name of Object.keys(ids) as Role[]) {
    const clip = pack.takes[name];
    if (
      clip?.id !== ids[name] ||
      !Number.isInteger(clip.frames) ||
      clip.frames < 1 ||
      !(clip.length > 0) ||
      atob(clip.keys).length !== (clip.frames + 1) * 182
    )
      throw Error("Invalid standoff capture " + name);
    kalaMotion.body.clips[role(name)] = clip;
    kalaMotion.sources[role(name)] = [clip.id];
  }
}
type Actor = Chase["people"][number];
// Local phase only. The pursuit owns position, visibility, firing and custody.
export class StandoffPose {
  private pose = new FullPose();
  private clock = 0;
  private rise = 0;
  private fire = 1;
  private motion = 0;
  private lastFlash = 0;
  private previous?: T.Vector3;
  private side: Role = "LowLeft";
  restore() {
    this.pose.restore();
  }
  sample(g: T.Group, a: Actor, dt: number, speed: number, ready: boolean) {
    if (!capturedCover || !ready) {
      this.previous = undefined;
      this.rise = this.motion = this.lastFlash = 0;
      this.fire = 1;
      return false;
    }
    const previous = (this.previous ??= g.position.clone());
    const lateral =
      (g.position.x - previous.x) * Math.cos(g.rotation.y) -
      (g.position.z - previous.z) * Math.sin(g.rotation.y);
    previous.copy(g.position);
    if (Math.abs(lateral) > 0.002)
      this.side = lateral < 0 ? "LowLeft" : "LowRight";
    this.clock += dt;
    this.fire =
      a.flash > this.lastFlash ? Math.max(0, 0.105 - a.flash) : this.fire + dt;
    this.lastFlash = a.flash;
    const duration = (n: Role) => kalaMotion.body.clips[role(n)]!.length;
    const kick = this.fire / duration("WeaponKick");
    const presenting =
      a.aim >= 0 || kick < 1 || (!a.crouch && a.role === "peek");
    this.rise = T.MathUtils.damp(
      this.rise,
      presenting ? 1 : 0,
      presenting ? 12 : 9,
      dt,
    );
    this.motion = T.MathUtils.damp(
      this.motion,
      speed > 0.35 && !presenting && !a.crouch ? 1 : 0,
      14,
      dt,
    );
    const play = (
      n: Role,
      w: number,
      phase = (this.clock / duration(n)) % 1,
      lower = 1,
    ) => this.pose.sample(g, role(n), phase, w, false, lower);
    play("CrouchIdle", 1);
    play("CrouchAim", Math.min(1, this.rise * 2.8));
    const travel =
      a.role === "flank" ||
      (a.role === "seek cover" && Math.abs(lateral) < dt * 0.33);
    play(
      travel ? (speed > 2.6 ? "ArmedRun" : "ArmedWalk") : this.side,
      this.motion,
    );
    play("ShoulderAim", this.rise);
    if (kick < 1)
      play(
        "WeaponKick",
        0.93 * Math.sin(Math.PI * (0.18 + 0.82 * kick)),
        kick,
        0,
      );
    // Correct for individual limb proportions and the changing knee bend.
    const foot = (side: string) => {
      const b = g.getObjectByName("foot" + side)!;
      return Math.min(
        ...[0.026, -0.143].map(
          (z) => b.localToWorld(new T.Vector3(0, -0.091, z)).y,
        ),
      );
    };
    g.position.y += g.position.y - Math.min(foot("L"), foot("R"));
    return true;
  }
}

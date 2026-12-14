import { MathUtils, PerspectiveCamera, Vector3 } from "three";

type Obstruction = (origin: Vector3, direction: Vector3, distance: number) => number | undefined;

export class FollowCamera {
  readonly view = new PerspectiveCamera(58, 1, 0.12, 50);
  private readonly anchor = new Vector3();
  private readonly target = new Vector3();
  private readonly offset = new Vector3();
  private readonly ray = new Vector3();
  private radius = 0;
  yaw = 0;
  private pitch = 0.24;
  private distance = 5.2;

  orbit(intent: { yaw: number; pitch: number; zoom: number }, sensitivity: number): void {
    this.yaw = MathUtils.euclideanModulo(this.yaw - intent.yaw * sensitivity, Math.PI * 2);
    this.pitch = MathUtils.clamp(this.pitch + intent.pitch * sensitivity, 0.08, 0.85);
    this.distance = MathUtils.clamp(this.distance + intent.zoom, 2.5, 9);
  }

  frame(yaw: number, pitch: number, distance: number): void {
    this.yaw = MathUtils.euclideanModulo(yaw, Math.PI * 2);
    this.pitch = MathUtils.clamp(pitch, 0.08, 0.85);
    this.distance = MathUtils.clamp(distance, 2.5, 9);
  }

  reset(distance = 5.2): void {
    this.frame(0, 0.24, distance);
    this.radius = 0;
  }

  place(subject: Vector3, seconds: number, shoulder: number, reducedMotion: boolean, obstruct: Obstruction,
    maxDistance = Infinity): boolean {
    this.target.copy(subject).y += 0.58;
    if (reducedMotion || this.radius === 0) this.anchor.copy(this.target);
    else this.anchor.lerp(this.target, 1 - Math.exp(-18 * seconds));

    const x = Math.sin(this.yaw);
    const z = Math.cos(this.yaw);
    const distance = Math.min(this.distance, maxDistance);
    const horizontal = Math.cos(this.pitch) * distance;
    this.offset.set(x * horizontal + z * shoulder, Math.sin(this.pitch) * distance, z * horizontal - x * shoulder);
    const length = this.offset.length();
    this.ray.copy(this.offset).divideScalar(length);
    // Cast from the actual subject so smoothing cannot carry the ray origin behind an obstacle.
    const hit = obstruct(this.target, this.ray, length);
    const clear = hit === undefined ? length : Math.max(0.18, hit - 0.25);
    this.radius = reducedMotion || this.radius === 0
      ? clear
      : Math.min(clear, MathUtils.damp(this.radius, clear, 8, seconds));
    this.view.position.copy(hit === undefined ? this.anchor : this.target).addScaledVector(this.ray, this.radius);
    this.view.lookAt(this.anchor);
    return hit !== undefined;
  }
}

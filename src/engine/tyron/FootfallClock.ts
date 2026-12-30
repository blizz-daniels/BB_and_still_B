// Adapted from blizz-daniels/tyron_myths_and_mythologies at 14a5022, apps/game/src/gameplay/FootfallClock.ts.
export type Foot = "left" | "right" | "both";
export type Gait = "walk" | "jog" | "sprint";

export function strideGait(speed: number): Gait {
  return speed < 2 ? "walk" : speed < 3.9 ? "jog" : "sprint";
}

export interface Footfall {
  foot: Foot;
  strength: number;
}

// Tyron jog and sprint start on the left stride. The mixer samples this same phase.
const clips = {
  walk: { duration: 1.035, left: 0, right: 0.5 },
  jog: { duration: 0.68, left: 0, right: 0.5 },
  sprint: { duration: 0.59, left: 0, right: 0.5 },
} as const;

const wrap = (phase: number): number => ((phase % 1) + 1) % 1;

export class FootfallClock {
  public phase = 0;
  private gait?: Gait;
  private leadRight = false;

  // A blended stride can supply the exact cadence while impact volume still follows speed.
  public advance(gait: Gait, delta: number, speedRatio: number, cyclesPerSecond?: number): Footfall | undefined {
    const increment = delta * (cyclesPerSecond ?? speedRatio / clips[gait].duration);
    const next = clips[gait];
    if (!this.gait) {
      this.phase = wrap((this.leadRight ? next.right : next.left) - 0.11);
    } else if (this.gait !== gait) {
      const old = clips[this.gait];
      const fromLeft = wrap(this.phase - old.left);
      const oldLeftInterval = old.right - old.left;
      const newLeftInterval = next.right - next.left;
      // Keep the same support foot and stride progress when switching speed.
      this.phase =
        fromLeft < oldLeftInterval
          ? next.left + (fromLeft / oldLeftInterval) * newLeftInterval
          : wrap(next.right + ((fromLeft - oldLeftInterval) / (1 - oldLeftInterval)) * (1 - newLeftInterval));
    }
    this.gait = gait;

    const hitLeft = this.crosses(next.left, increment);
    const hitRight = this.crosses(next.right, increment);
    this.phase = wrap(this.phase + increment);
    if (!hitLeft && !hitRight) return undefined;
    return {
      foot: hitLeft ? "left" : "right",
      strength: Math.min(1.1, 0.56 + speedRatio * (gait === "sprint" ? 0.48 : 0.32)),
    };
  }

  public stop(rememberSupport = false): void {
    // The other shoe steps out of a grounded stop. Repeated idle ticks
    // preserve that choice. Airborne and seated transitions clear it.
    if (!rememberSupport) this.leadRight = false;
    else if (this.gait) this.leadRight = wrap(this.phase + 0.08) < 0.5;
    this.gait = undefined;
  }

  private crosses(marker: number, increment: number): boolean {
    const distance = wrap(marker - this.phase);
    return distance > 1e-8 && distance <= increment;
  }
}

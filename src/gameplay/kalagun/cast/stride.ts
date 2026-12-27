import type { CharacterMotion } from "../../../engine/physics/physics-world";
import type { Reaction } from "./performance";

export function stride(react: (name: Reaction) => void) {
  let x = 0,
    z = 0,
    lock = 0,
    cooldown = 0;
  const reset = () => {
    x = z = lock = cooldown = 0;
  };
  return {
    reset,
    get recoiling() {
      return lock > 0;
    },
    // A moving chassis can also hit the inactive friend. Keep all displacement in Rapier.
    strike(vx: number, vz: number) {
      const speed = Math.hypot(vx, vz);
      if (speed < 2.4 || cooldown > 0) return;
      const down = speed > 5;
      react(down ? "Down" : "Flinch");
      lock = down ? 2.82 : 0.34;
      cooldown = lock + 0.6;
      const scale = Math.min(0.68, 6 / speed);
      x = vx * scale;
      z = vz * scale;
    },
    advance(dt: number, command: CharacterMotion, ground: boolean): CharacterMotion {
      lock = Math.max(0, lock - dt);
      cooldown = Math.max(0, cooldown - dt);
      const tx = lock ? 0 : command.x,
        tz = lock ? 0 : command.z;
      const speed = Math.hypot(x, z),
        goal = Math.hypot(tx, tz);
      const dx = tx - x,
        dz = tz - z;
      const angle = Math.atan2(z * tx - x * tz, x * tx + z * tz);
      if (ground && !lock && !cooldown) {
        if (speed > 3.85 && !goal) {
          react("Stop");
          cooldown = 0.45;
        } else if (speed > 1.4 && goal && Math.abs(angle) > 0.98) {
          react(speed > 3.8 ? (angle > 0 ? "BankL" : "BankR") : angle > 0 ? "TurnL" : "TurnR");
          cooldown = 0.55;
        }
      }
      // Brake against the previous heading first. Accelerate normally once the velocity changes sign.
      const reversing = x * tx + z * tz < 0;
      const force = !ground ? 4.5 : lock ? 13 : !goal ? 19 : reversing ? 24 : goal < speed ? 17 : 14;
      const f = Math.min(1, (force * dt) / Math.max(1e-6, Math.hypot(dx, dz)));
      x += dx * f;
      z += dz * f;
      // Clear leftover sprint momentum as soon as the player enters a room.
      if (command.limit !== undefined && ground && !lock) {
        const size = Math.hypot(x, z);
        if (size > command.limit) {
          x *= command.limit / size;
          z *= command.limit / size;
        }
      }
      return { x, z, jump: command.jump && !lock };
    },
    resolved(vx: number, vz: number, ground: boolean) {
      const loss = Math.hypot(x - vx, z - vz);
      if (ground && !lock && loss > 2.15 && cooldown < 0.3) {
        react(loss > 3.65 ? "Brace" : "Flinch");
        cooldown = 1.05;
      }
      // Drop blocked momentum so pushing a wall cannot repeatedly trigger a reaction.
      if (loss > 0.18 && Math.hypot(vx, vz) < Math.hypot(x, z)) {
        x = vx;
        z = vz;
      }
    },
  };
}

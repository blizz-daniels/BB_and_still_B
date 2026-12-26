import { Vector3 as V } from 'three';
import { elevation } from '../../../world/kalagun';
import { X, Z, entry, hold, town, gate, river, pose, total, offset } from './route';
export function shot(s: number, portrait: boolean, spot: (a: number, b: number, c: number) => V) {
  const at = (u: number, h: number, d = 0) => {
    const p = offset(u, d);
    return new V(p.x, h + (p.x > X ? elevation(p.x - X, p.z - Z) : 0), p.z);
  };
  const see = (eye: V, aim: V, fov = 55) => ({ eye, aim, fov: fov + (portrait ? 15 : 0) });
  if (s < 18) return see(new V(7240 + s * 0.42, 36, 1558), new V(7202 + s, 5, 1503), 60);
  if ((s > 410 && s < 581) || (s > 1810 && s < 2090) || (s > 2540 && s < 2680))
    return see(spot(-36, 31, 7), at(s + 34, 3), 56);
  if (s > 3030 && s < 3150) return see(spot(-13, 6, 1), new V(7920, 7, 3986), 61);
  if (s > 3360 && s < 3630) return see(spot(-23, 19, -2), at(s + 22, 3), 55);
  if (s > entry - 96 && s < entry + 70) return see(spot(-54, 43, 16), at(s + 61, 2));
  if (s > hold - 96 && s < hold + 30)
    return see(spot(-11, 3.3, 0), at(s + 19, s < hold - 19 ? 6.85 : 3.6, -6.94), 57);
  if (s > entry + 386 && s < entry + 655) return see(spot(-9, 3.6, 0.22), at(s + 41, 4, -5.7), 66);
  if (s > entry + 714 && s < entry + 794) return see(spot(-16, 9, 4), at(entry + 790, 4, -24), 63);
  if (s > river - 36 && s < river + 113) return see(at(s - 48, 31, 38), at(s + 12, 1, -7), 53);
  if (s > river + 222 && s < river + 417) return see(spot(-7.3, 2.48, 1.8), at(s + 42, 4, -5), 64);
  if (s > river + 489 && s < river + 555) return see(spot(-15, 8, 3), at(river + 554, 2.4, -23), 62);
  if (s > town - 23 && s < town + 19) return see(spot(-11, 3.7, 0), at(s + 17, 2.64, -2.72), 58);
  if (s > town - 112 && s < town - 20) return see(spot(-14, 4.7, 0.4), at(town, 5.81, -1), 62);
  if (s > town + 52 && s < town + 191) return see(spot(-16, 11, -1), at(s + 13, 2), 62);
  if (s > total - 24) {
    const k = Math.max(0, Math.min(1, (s - total + 24) / 22)),
      u = k * k * (3 - 2 * k);
    const a = pose(s + 6);
    return see(
      spot(-9, 4, 0).lerp(new V(gate[0] + 4.85, 4.73, gate[1] + 15.26), u),
      new V(a.x, 1.32, a.z).lerp(new V(gate[0] - 0.7, 2.22, gate[1] - 1.5), u),
      59 - 10 * u,
    );
  }
  if (s > total - 122) return see(spot(-8, 3.65, 0), at(s + 7, 1.44), 62);
  if (s >= entry && s < town) return see(spot(-14, 5, 0.3), at(s + 44, 3.7, -6), 57);
  return see(spot(-11, 4.82, 0.6), at(s + 12, 1.89), 58);
}

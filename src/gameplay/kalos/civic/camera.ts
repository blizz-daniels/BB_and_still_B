import * as T from 'three';
import { elevation } from '../roads';
type Spot = (ahead: number, y: number, left: number) => T.Vector3;
export function civicShot(s: number, portrait: boolean, spot: Spot) {
  const shot = (eye: T.Vector3, x: number, y: number, z: number, fov = 49) => ({
    eye,
    aim: new T.Vector3(x, y + elevation(x, z), z),
    fov: portrait ? Math.min(83, fov + 21) : fov,
  });
  if (s > 532 && s < 583) return { eye: spot(-8, 3.9, 0), aim: spot(38, 6, 0), fov: portrait ? 72 : 48 };
  if (s > 742 && s < 899) return shot(spot(-36, 46, -16), 4140, 0, 2563, 57);
  if (s >= 974 && s < 1141)
    return { eye: spot(-24, 14, -6), aim: spot(40, 8, portrait ? 5 : 16), fov: portrait ? 76 : 57 };
  if (s > 1202 && s < 1350) return shot(spot(-29, 10, 8), 4538, 10, 2630, 58);
  if (s > 1500 && s < 1660) return shot(spot(-32, 18, 7), 4877, 11, 2511);
  if (s > 1750 && s < 1995) return shot(spot(-10, 17, 12), 4992, 22, 2461, 51);
  if (s > 2077 && s < 2180) return shot(spot(-17, 13, 4), 5120, 5, 2496);
  if (s > 2390 && s < 2524) return shot(spot(-39, 43, -5), 5450, 0, 2557, 61);
  if (s > 2865 && s < 2970) return shot(spot(-30, 7, 4), 5515, 5, 2088, 56);
  if (s > 3210 && s < 3430) return { eye: spot(-25, 20, 5), aim: spot(30, 3, -7), fov: portrait ? 77 : 61 };
  if (s > 3880 && s < 4000) return shot(spot(-26, 9, -5), 5056, 6, 1912, 56);
  if (s > 4120 && s < 4185) {
    // Frame both posts even on a narrow display while the car waits at the barrier.
    const center = portrait ? 2.48 : 0;
    return {
      eye: spot(portrait ? -19 : -10, 3.8, center),
      aim: spot(18, 4.7, center),
      fov: portrait ? 78 : 58,
    };
  }
  if (s > 4243) {
    const u = Math.min(1, (s - 4243) / 197);
    return shot(
      new T.Vector3(4992 + Math.sin(u * Math.PI) * 6, 6 + u * 18, 2190 + u * 135),
      4992,
      19 + 4 * u,
      2467,
      43,
    );
  }
  return { eye: spot(-11, 5.4, 1.4), aim: spot(16, 2.15, 0), fov: portrait ? 69 : 55 };
}

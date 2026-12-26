import * as T from 'three';
export function estateShot(
  s: number,
  portrait: boolean,
  spot: (a: number, h: number, d: number) => T.Vector3,
) {
  const view = (eye: T.Vector3, aim: T.Vector3, fov = 58) => ({ eye, aim, fov: fov + (portrait ? 15 : 0) });
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  if (s < 153) return view(spot(-27, 15, 1), spot(53, 9, 0));
  if (s > 292 && s < 361) return view(spot(-16, 4, -0.4), v(7030, 6.18, 2675), 60);
  if (s > 484 && s < 552) return view(spot(-10, 5, 1), spot(24, 7.5, 14));
  if (s > 602 && s < 680) return view(spot(-12, 4, -1), v(7066, 6, 2335));
  if (s > 723 && s < 818) return view(spot(-13, 5, 0), v(6996, 4, 2254));
  if (s > 967 && s < 1178) return view(v(7110 - (s - 972) * 0.42, 86, 2053), v(7024, 4, 1976), 62);
  if (s > 1230 && s < 1391) return view(spot(-12, 4.3, 1), v(6791, 4, 1947));
  if (s > 1448 && s < 1585) return view(spot(-25, 25, -1), spot(24, 3, -31), 64);
  if (s > 1660 && s < 1785) return view(spot(-9, 6, 3), v(6395, 4, 1945), 54);
  if (s > 2140 && s < 2222) return view(spot(-15, 3.73, -0.34), v(6320, 4.1, 1596), 59);
  if (s > 2300 && s < 2430) return view(spot(-11, 4.67, 0), v(6288, 3.46, 1430), 67);
  if (s > 2645 && s < 2830) return view(spot(-32, 34, 12), spot(56, 5, 2), 62);
  if (s > 2880 && s < 3030) return view(spot(-11, 4, -1), spot(26, 4, 14), 62);
  if (s > 3264 && s < 3420) return view(spot(-11, 3.76, -1), v(6875, 4, 1272), 66);
  if (s > 3484 && s < 3700) return view(spot(-15, 22, 0.5), v(7140, 4, 1384), 64);
  if (s >= 3700) {
    const f = Math.max(0, (s - 3745) / 103);
    return view(spot(-17 - f * 48, 5 + f * 64, -2 - f * 49), v(7151, 6, 1483 - 30 * f), 66);
  }
  return view(spot(-12.5, 4.36, -0.32), spot(25, 3.4, 0), 61);
}

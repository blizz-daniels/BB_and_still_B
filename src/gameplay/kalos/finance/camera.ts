import * as T from 'three';
export function financeShot(
  s: number,
  portrait: boolean,
  spot: (ahead: number, y: number, left: number) => T.Vector3,
) {
  const view = (eye: T.Vector3, aim: T.Vector3, fov = 58) => ({ eye, aim, fov: portrait ? fov + 16 : fov });
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  if (s < 122) return view(spot(-21, 11, -1.75), spot(56, 6, 0));
  if (s > 650 && s < 793) return view(spot(-18, 33, 3), spot(68, 18, 0));
  if (s > 1260 && s < 1530) return view(spot(-10, 3.26, -0.54), spot(20, 3.78, 0), 61);
  if (s > 1644 && s < 1748) return view(v(6357, 9, 3498 + (s - 1644) * 0.66), v(6410, 12, 3546), 69);
  if (s > 1848 && s < 1970) return view(spot(-13, 7, -1), spot(37, 7, 0));
  if (s > 2020 && s < 2164) return view(v(6168 - (s - 2020) * 0.69, 6, 3660), v(6084, 8, 3613), 66);
  if (s > 2400 && s < 2490) return view(spot(-11, 4.3, -2.5), v(5998, 19, 3423), 68);
  if (s > 2690 && s < 2915) return view(spot(-12, 3.42, -0.46), spot(35, 6.28, 0), 62);
  if (s >= 2915 && s < 3066) return view(spot(-28, 17, -3), spot(85, 23, 0), 67);
  if (s >= 3066 && s < 3340) return view(spot(-12, 4.73, 0.24), spot(42, 6.1, 0), 63);
  if (s > 3665 && s < 3990) return view(spot(-12, 3.81, 0), spot(34, 7, 0), 67);
  if (s > 4395 && s < 4650)
    return view(v(7270 + (s - 4395) * 0.28, 123, 3855 + (s - 4395) * 0.29), v(7467, 1, 4000), 64);
  if (s >= 4650 && s < 4842) return view(spot(-11, 3.11, -0.6), spot(18, 3.65, 0), 66);
  if (s > 5122) return view(v(7795 + (s - 5122) * 0.8, 10 + (s - 5122) * 0.044, 4034), v(7919, 10, 3971), 65);
  return view(spot(-12.5, 5.07, -0.75), spot(27, 3.44, 0), 60);
}

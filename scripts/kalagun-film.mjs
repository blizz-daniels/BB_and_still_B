// Eye and look-at keyframes in world metres. Only the review camera is directed.
// The shuttle, residents, characters, wind and light continue to tick in the scene.
export const cuts = [
  ["sky", [251, 390], [223, 19, 416], [235, 13.5, 414], [260, 3, 391], [266, 2.9, 389], 992, 12, 49],
  ["stop", [229, 401], [232.7, 1.68, 406], [230.2, 1.64, 404], [225, 1.72, 398], [225.7, 1.7, 398], 511, 0, 49],
  ["market", [239, 391], [237.4, 1.62, 391.2], [242, 1.66, 391.8], [251, 1.68, 398], [253, 1.59, 399], 925, 0, 44],
  ["shop", [227, 407], [226.75, 1.62, 400.6], [225.65, 1.74, 401.3], [223, 1.8, 406], [222.6, 1.82, 406], 751, 0, 45],
  ["garage", [258, 430], [252, 1.48, 425], [255.5, 1.8, 425.5], [258, 1.62, 435], [258, 1.86, 435], 958, 0, 50],
  ["van", [259, 388], [251, 1.31, 391], [274, 1.36, 388.8], [243, 1.26, 395], [271, 1.31, 392.2], 829, 15, 48],
  ["park", [315, 361], [313.6, 1.88, 363], [316.5, 1.76, 361.8], [317.1, 1.43, 353], [318, 1.56, 353], 698, 0, 49],
  ["sun", [242, 391], [231, 1.6, 396], [237, 1.32, 395.5], [268, 4, 393], [274, 3.46, 392], 1054, 11, 55],
  ["night", [245, 391], [257, 3.8, 400], [259, 2.86, 399.5], [238, 1.14, 396], [249, 1.27, 394], 1123, 1, 46],
  ["close", [250, 391], [264, 9, 383], [271, 18, 377], [238, 2, 398], [240, 2, 399], 1099, 0, 50],
];
export async function shoot(frame, scout = false) {
  let serial = 0;
  const fps = +(process.env.FPS || 18),
    frames = +(process.env.FRAMES || 54);
  for (const [label, focus, start, end, from, to, time, bus, fov] of cuts) {
    if (process.env.SHOTS && !process.env.SHOTS.split(",").includes(label)) {
      serial += frames;
      continue;
    }
    const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const make = (t) => ({ focus, eye: lerp(start, end, t), aim: lerp(from, to, t), time, bus, fov });
    await frame(label + "-load", make(0), 1 / fps, true, false);
    for (let j = 0; j < (scout ? 3 : frames); j++) {
      const t = scout ? j / 2 : j / (frames - 1);
      const shot = make(t);
      if (scout && bus) shot.bus += ((t * frames) / fps) * 7.5;
      await frame(scout ? label + j : String(serial++).padStart(5, "0"), shot, 1 / fps, scout);
    }
    console.log(label, "done", serial, new Date().toISOString());
  }
}

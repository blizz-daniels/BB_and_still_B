// Original short contact effects. A dry transient, a band of compressed
// fabric noise and a fast descending thump share the same attack.
const impacts = {
  guard: [160, .027, .21, .14, .14],
  jab: [126, .037, .36, .34, .26],
  cross: [103, .044, .45, .39, .31],
  heavy: [81, .062, .55, .43, .38],
  tumble: [67, .087, .44, .13, .46],
} as const;
export type ImpactCue = keyof typeof impacts;
export const impactRate = 24000;
export function impactSamples(name: ImpactCue) {
  const [pitch, decay, bass, snap, body] = impacts[name];
  const wave = new Float32Array(Math.ceil(impactRate * decay * 6));
  let phase = 0, low = 0, mid = 0, seed = pitch * 137;
  for (let i = 0; i < wave.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const t = i / impactRate, n = seed / 2147483648 - 1;
    low += .057 * (n - low);
    mid += .39 * (n - mid);
    phase += 2 * Math.PI * pitch * (.73 + 1.64 * Math.exp(-t / .015)) / impactRate;
    const thud = bass * Math.sin(phase) * Math.exp(-t / decay);
    const crack = snap * (n - mid) * Math.exp(-t / .009);
    const fabric = body * (mid + low) * Math.exp(-t / (decay * .79));
    wave[i] = Math.tanh((thud + crack + fabric) * 1.45) *
      Math.min(1, i / 13, (wave.length - i) / 60);
  }
  return wave;
}

// Standalone public bank. No downloads, sample files or external audio tools.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const rate = 24000;
const wave = (cycles: number) => Math.sin(2 * Math.PI * cycles);
const fade = (x: number) => Math.max(0, Math.min(1, x));
const hit = (t: number, decay: number) => fade(t * 540) * Math.exp(-decay * Math.max(0, t));

export function ensureSoundBank(dir = "public/kalagun/audio") {
  mkdirSync(dir, { recursive: true });
  function render(name: string, seconds: number, sound: (t: number, bass: number, mid: number, air: number) => number) {
    const file = join(dir, name + ".wav");
    if (existsSync(file)) return; // Respect locally authored replacements.
    let seed = 137;
    for (const ch of name) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
    const n = Math.round(seconds * rate);
    const pcm = new Float32Array(n);
    let bass = 0, mid = 0, peak = 0.01;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      bass += 0.051 * (noise - bass);
      mid += 0.33 * (noise - mid);
      const value = sound(i / rate, 4 * bass, mid - bass, noise - mid);
      pcm[i] = value * fade(Math.min(i, n - 1 - i) / 108);
      peak = Math.max(peak, Math.abs(value));
    }
    const buf = Buffer.alloc(44 + n * 2);
    buf.write("RIFF", 0);
    buf.writeUInt32LE(buf.length - 8, 4);
    buf.write("WAVEfmt ", 8);
    buf.writeUInt32LE(16, 16);
    buf.writeUInt16LE(1, 20);
    buf.writeUInt16LE(1, 22);
    buf.writeUInt32LE(rate, 24);
    buf.writeUInt32LE(rate * 2, 28);
    buf.writeUInt16LE(2, 32);
    buf.writeUInt16LE(16, 34);
    buf.write("data", 36);
    buf.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(pcm[i]! * 24000 / peak), 44 + 2 * i);
    writeFileSync(file, buf);
  }
  // Heel, weight transfer and toe scrape, with a different cavity resonance for each floor.
  const surfaces = {
    grass: [95, .24, .53, 19], stone: [179, .9, .17, 34], board: [114, 1.1, .08, 22],
    tile: [262, .88, .24, 37], grit: [128, .5, .6, 25], wet: [143, .28, .43, 16], mud: [71, .23, .08, 13],
  } as const;
  for (const [material, [tone, click, scrape, decay]] of Object.entries(surfaces)) {
    for (let i = 0; i < 3; i++) render(material + i, .44, (t, low, mid, high) => {
      const u = t - .076 - i * .012;
      const impact = hit(t, decay) + .65 * hit(u, decay + 4);
      const ring = wave(t * (tone + 4 * i) + .48 * (1 - Math.exp(-65 * t)));
      const grit = material === "grit" ? 1 + .7 * wave(t * 86) * wave(t * 41) : 1;
      const water = material === "wet" || material === "mud" ? hit(u - .024, 19) * (.42 * wave(202*u + 990*u*u) + .73 * mid) : 0;
      return impact * (low * .9 + mid * click + .38 * ring) + hit(u, 15) * scrape * (high + mid) * grit + water;
    });
  }
  for (const [name, hz] of Object.entries({idle:30, pull:60, mid:110, high:180, gen:50, bus:37})) {
    render(name, 2, (t, low, mid) => {
      const phase = hz * t + .035 * wave(4 * t) + .012 * wave(10.5 * t);
      return .65 * wave(phase) + .39 * wave(2*phase) + .21 * wave(3*phase) + .1 * wave(5*phase) +
        .26 * wave(hz * .5 * t) + (.22 * low + .1 * mid) * (1 + .64 * wave(phase));
    });
  }
  render("air", 3, (t,l,m) => (.8*l + .38*m) * (.86 + .14*wave(t/3)));
  render("roll", 2, (t,l,m) => (l + .24*m) * (.82 + .18*wave(12*t)));
  render("skid", 2, (t,l,m,h) => .4*m + .25*h + (.24 + .07*l)*wave(890*t + .8*wave(14*t)) + .17*wave(1394*t));
  render("city", 13, (t,l,m) => (.57+.15*wave(3*t/13))*(l+.27*m) + .095*wave(t*56+wave(t/13)) +
    hit(t-7.2,4)*.19*(wave(390*t)+wave(468*t)));
  render("birds", 9, (t,l) => {
    const u=(t+.45)%3, v=u%.21;
    return .015*l + (u<.63 ? hit(v,18)*wave((1850+135*Math.floor(t/3))*v+2400*v*v) : 0);
  });
  render("night", 8, (t,l,m) => .14*l + .06*m + (t%2<.78 ? .31*hit(t%.09,52)*wave(t*3540) : 0));
  for (const name of ["start", "stop"]) render(name, 1.05, (t,l,m) => {
    const k = name === "start" ? 1 : -1;
    const f = (k===1 ? 12 : 48)*t + k*17*t*t;
    return fade((1.05-t)*6) * (.35*wave(f)+.23*wave(2*f)+(.52*l+.33*m)*(.65+.35*wave(f)));
  });
  render("horn", .58, t => fade((.57-t)*12) * (wave(391*t)+.77*wave(493*t)+.33*wave(782*t)));
  render("splash", .73, (t,l,m,h) => hit(t,8)*l + hit(t-.048,6)*(m+h*.41));
  render("cloth", .4, (t,l,m,h) => fade(t*14)*hit(t,11)*(.28*l + m + .37*h));
  render("cash", .4, t => hit(t,17)*wave(1046*t)+hit(t-.074,17)*wave(1568*t));
  render("shop", .96, t => hit(t,6)*wave(659*t)+hit(t-.22,5)*wave(523*t));
  for (const [name, hz] of Object.entries({shift:161,bump:68,crash:62,gate:291,"car-door":83,open:187,close:92,land:70,switch:768})) {
    const hard = name==="gate" || name==="crash";
    render(name, hard ? .94 : .5, (t,l,m,h) => {
      const clack=hit(t,39)+.65*hit(t-(name === "switch" ? .025 : .085),30);
      return clack*(l+.86*m+(hard ? .95 : .17)*h) + hit(t,hard ? 8 : 18)*(.46*wave(hz*t)+.23*wave(hz*2.3*t)+.51*l);
    });
  }
}

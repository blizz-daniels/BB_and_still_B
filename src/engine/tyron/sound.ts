import { impactSamples, impactRate, type ImpactCue } from "./impact-sound";
import { contactMix } from "./kalos-fx";
import type { Footfall } from "./FootfallClock";
import type { XZ } from "../../world/kalagun";
import type { Motor } from "../../gameplay/vehicles/vehicle-physics";

declare const __KALAGUN_CONTACTS__: boolean;
const privateSteps = typeof __KALAGUN_CONTACTS__ !== "undefined" && __KALAGUN_CONTACTS__;
const extra = ["soft", "metal", "sand"] as const;
const floors = ["grass", "stone", "board", "tile", "grit", "wet", "mud"] as const;
export type Ground = (typeof floors)[number] | (typeof extra)[number];
function shoe(ground: Ground, i: number) {
  return ground + (i % 2);
}
const footsteps = [...floors, ...extra].flatMap((g) => [0, 1].map((i) => g + i));
const revs = [
  ["idle", 900],
  ["pull", 1800],
  ["mid", 3300],
  ["high", 5400],
] as const;
const engines = [...revs.map(([name]) => name), "roll", "air", "skid"];
const vehicles = ["horn", "start", "stop", "splash", "shift", "bump", "crash"];
const district = ["city", "birds", "night", "gen", "bus", "rain"];

// A seeded wash plus individual drops. Generated once for each audio context.
export function rainBed() {
  const samples=new Float32Array(24000*3);
  let seed=23, low=0, drop=0;
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    low+=.32*(noise-low);
    drop=Math.abs(noise)>.998?.48:drop*.918;
    samples[i]=(low*.48+noise*(.09+drop))*Math.min(1,i/256,(samples.length-1-i)/256);
  }
  return samples;
}
const unit = (v: number) => Math.max(0, Math.min(1, v));
type Channel = { src: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode };
type State = Motor["telemetry"];
// Equal-power adjacent pairs. RPM, not speed, is the pitch reference.
export function revMix(rpm: number) {
  return revs.map(([name, center], i) => {
    const other = revs[i + (rpm < center ? -1 : 1)]?.[1];
    const k = other === undefined ? 0 : unit((rpm - center) / (other - center));
    return { name, level: Math.cos((k * Math.PI) / 2), rate: Math.max(0.49, Math.min(2, rpm / center)) };
  });
}
export class StreetSound {
  private readonly master: GainNode;
  private readonly effects: GainNode;
  private wetShoe?: Channel;
  private readonly outside: BiquadFilterNode;
  private readonly loops = new Map<string, Channel>();
  private readonly samples = new Map<string, AudioBuffer>();
  private readonly voices = new Set<AudioBufferSourceNode>();
  private readonly last = new Map<string, number>();
  private readonly speech = new Map<string, Promise<AudioBuffer>>();
  readonly ready: Promise<void>;
  private dialogue?: AudioBufferSourceNode;
  private revision = 0;

  private driving = false;
  private gear = 1;
  private puddle = false;
  private rough = false;
  private collision = false;
  private disposed = false;
  private step = 0;
  private nextShop = 0;
  private generator?: XZ;
  private location: XZ = { x: 0, z: 0 };
  private yaw = 0;
  contacts = 0;
  constructor(
    driveOnly = false,
    private readonly context: AudioContext = new AudioContext(),
  ) {
    const c = context;
    this.master = c.createGain();
    this.master.gain.value = driveOnly ? 0.72 : 0;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -7;
    limiter.ratio.value = 10;
    limiter.knee.value = 5;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    this.master.connect(limiter).connect(c.destination);
    this.effects = c.createGain();
    this.effects.connect(this.master);
    this.outside = c.createBiquadFilter();
    this.outside.type = "lowpass";
    this.outside.frequency.value = 10500;
    this.outside.Q.value = -6;
    this.outside.connect(this.effects);
    const loops = driveOnly ? engines : [...engines, ...district];
    const single = driveOnly
      ? vehicles
      : [...vehicles, "gate", "car-door", "cash", "switch", "open", "close", "land", "cloth", "shop", ...footsteps];
    const bank = contactMix();
    this.ready = Promise.all(
      [...single, ...loops].map(async (name) => {
        try {
          let buffer: AudioBuffer | undefined;
          if (privateSteps && footsteps.includes(name)) {
            try { buffer = await this.decode("contacts/" + name + ".wav"); }
            catch { /* a missing override falls back to the compiled mix */ }
          }
          const wave = name==="rain"?rainBed():bank.get(name);
          if (!buffer && wave) {
            buffer = c.createBuffer(1, wave.length, 24000);
            buffer.copyToChannel(wave, 0);
          }
          buffer ??= await this.decode("audio/" + name + ".wav");
          if (this.disposed) return;
          if (loops.includes(name)) {
            const channel = this.channel(buffer, this.outside);
            channel.gain.gain.value = 0;
            channel.src.loop = true;
            channel.src.start();
            this.loops.set(name, channel);
          } else this.samples.set(name, buffer);
        } catch {
          /* One damaged asset must not interrupt gameplay. */
        }
      }),
    ).then(() => {});
  }
  private async decode(path: string) {
    const response = await fetch("./kalagun/" + path);
    if (!response.ok) throw Error(path);
    return this.context.decodeAudioData(await response.arrayBuffer());
  }
  unlock() {
    if (!this.disposed && this.context.state === "suspended") void this.context.resume().catch(() => {});
  }
  pause(paused: boolean) {
    if (this.disposed) return;
    if (paused) void this.context.suspend().catch(() => {});
    else this.unlock();
  }
  private channel(buffer: AudioBuffer, bus: AudioNode) {
    const src = this.context.createBufferSource(),
      gain = this.context.createGain(),
      pan = this.context.createStereoPanner();
    src.buffer = buffer;
    src.connect(gain).connect(pan).connect(bus);
    return { src, gain, pan };
  }
  private automate(param: AudioParam, to: number, smooth = 0.054) {
    param.setTargetAtTime(to, this.context.currentTime, smooth);
  }
  private bed(name: string, level: number, rate = 1, pan = 0, smooth = 0.06) {
    const loop = this.loops.get(name);
    if (!loop) return;
    this.automate(loop.gain.gain, level, smooth);
    this.automate(loop.src.playbackRate, rate, 0.035);
    this.automate(loop.pan.pan, pan, 0.095);
  }
  private play(buffer: AudioBuffer, volume: number, pan: number, rate: number, bus: AudioNode, wetShoe = false) {
    const v = this.channel(buffer, bus);
    if (wetShoe) this.wetShoe = v;
    v.gain.gain.value = volume;
    v.pan.pan.value = pan;
    v.src.playbackRate.value = rate;
    this.voices.add(v.src);
    v.src.onended = () => {
      if (this.wetShoe === v) this.wetShoe = undefined;
      this.voices.delete(v.src);
      v.src.disconnect();
      v.gain.disconnect();
      v.pan.disconnect();
      if (v.src === this.dialogue) {
        this.dialogue = undefined;
        this.automate(this.effects.gain, 1, 0.25);
      }
    };
    v.src.start();
    return v.src;
  }
  private hit(name: string, level: number, pan = 0, rate = 1, interval = 0.09, bus: AudioNode = this.effects) {
    const buffer = this.samples.get(name),
      now = this.context.currentTime;
    if (
      !buffer ||
      this.disposed ||
      this.context.state !== "running" ||
      this.voices.size >= 10 ||
      level < 0.002 ||
      now - (this.last.get(name) ?? -1) < interval
    )
      return false;
    this.last.set(name, now);
    this.play(buffer, level, pan, rate, bus, name === "wet0" || name === "wet1");
    return true;
  }
  private endSplash() {
    if (!this.wetShoe) return;
    this.automate(this.wetShoe.gain.gain, 0, .008);
    this.wetShoe = undefined;
  }
  footstep({ foot, strength }: Footfall, ground: Ground) {
    this.endSplash();
    const i = this.step++,
      pan = foot === "left" ? -0.14 : 0.14;
    if (
      this.hit(shoe(ground, i), strength * (ground === "soft" ? 0.38 : 0.58), pan, 0.955 + 0.075 * Math.random(), 0.068)
    )
      this.contacts++;
    if (strength > 0.91 && i % 2 === 0) this.hit("cloth", 0.14, pan, 1.16, 0.3);
  }
  land(strength: number) {
    this.hit("land", 0.35 + unit(strength) * 0.47, 0, 0.89, 0.32);
  }
  private near(at: XZ, range: number) {
    const x = at.x - this.location.x,
      z = at.z - this.location.z,
      d = Math.hypot(x, z);
    return {
      amp: unit(1 - d / range) ** 2,
      pan: ((x * Math.cos(this.yaw) - z * Math.sin(this.yaw)) / Math.max(3, d)) * 0.78,
    };
  }
  door(at: XZ, open: boolean, gate: boolean) {
    const { amp, pan } = this.near(at, 15);
    this.hit(gate ? "gate" : open ? "open" : "close", amp * (open ? 0.62 : 0.52), pan, open ? 1.21 : 0.96);
    if (gate && !open) this.hit("close", 0.45 * amp, pan, 0.77);
  }
  horn() {
    this.hit("horn", 0.49, 0, 1, 0.43);
  }
  board(shuttle: boolean) {
    this.hit("car-door", 0.57, 0, shuttle ? 0.78 : 1, 0.38);
  }
  impact(cue: ImpactCue) {
    if (this.disposed || this.context.state !== "running") return;
    let buffer = this.samples.get(cue);
    if (!buffer) {
      const wave = impactSamples(cue);
      buffer = this.context.createBuffer(1, wave.length, impactRate);
      buffer.copyToChannel(wave, 0);
      this.samples.set(cue, buffer);
    }
    // The combat controller already emits one event per confirmed hit.
    // Do not share the shoe landing cooldown or the ambient voice cap.
    this.play(buffer, .83, 0, 1, this.effects);
  }
  interact(event: "cash" | "switch" | "cloth" | "land") {
    this.hit(event, 0.37, 0, 1.04, 0.2);
  }
  passerby(at: XZ, foot: number, grass: boolean) {
    if (this.voices.size >= 5) return;
    const v = this.near(at, 7);
    this.hit(shoe(grass ? "grass" : "stone", foot), 0.22 * v.amp, v.pan, 0.84 + foot * 0.086, 0.085, this.outside);
  }
  async speak(cue?: string) {
    this.dialogue?.stop();
    this.dialogue = undefined;
    const ticket = ++this.revision;
    this.automate(this.effects.gain, 1, 0.2);
    if (!cue) return;
    try {
      if (!this.speech.has(cue)) this.speech.set(cue, this.decode(cue + ".ogg"));
      const clip = await this.speech.get(cue)!;
      if (ticket === this.revision) {
        this.automate(this.effects.gain, 0.34, 0.035);
        this.dialogue = this.play(clip, 0.96, 0, 1, this.master);
      }
    } catch {
      this.speech.delete(cue);
    }
  }
  drive(h: State, on: boolean, amp = 1, pan = 0) {
    const strike = (name: string, level: number, rate = 1) =>
      this.hit(name, amp * level, pan, rate, 0.18, this.outside);
    if (on !== this.driving) {
      if (this.samples.has(on ? "start" : "stop") && this.context.state === "running") {
        strike(on ? "start" : "stop", 0.57);
        this.driving = on;
      }
      this.gear = h.gear;
    }
    if (on && this.gear !== h.gear) strike("shift", 0.38, h.gear < 0 ? 0.8 : 1.04);
    this.gear = h.gear;
    const power = on ? amp * (0.31 + 0.32 * unit(h.throttle)) * (h.shifting ? 0.61 : 1) : 0;
    for (const layer of revMix(h.rpm)) this.bed(layer.name, power * layer.level, layer.rate, pan, 0.038);
    const wheels = h.wheels.filter((w) => w.ground);
    const skid = Math.max(0, ...wheels.map((w) => Math.abs(w.slip))),
      v = unit(h.speed / 26);
    const grit = wheels.some((w) => w.rolling > 0.042),
      wet = wheels.some((w) => w.surface === "wet"),
      rough = wheels.some((w) => w.surface === "pothole" || w.surface === "bump");
    const ground = wheels.length ? amp : 0;
    this.bed("roll", ground * (grit ? 0.33 : 0.158) * Math.sqrt(v), 0.62 + v * 0.8, pan);
    this.bed("air", amp * 0.18 * v * v, 0.83 + v * 0.36, pan);
    this.bed(
      "skid",
      ground * (grit ? 0.17 : 0.38) * unit((skid - 0.19) * 2.6 + (h.braking > 500 ? 0.18 : 0)) * unit(v * 4),
      0.81 + unit(skid) * 0.28,
      pan,
    );
    if (wet && !this.puddle && h.speed > 1) strike("splash", 0.34 + v * 0.4, 1.12);
    this.puddle = wet;
    const hit = h.impact > 1.2;
    if (hit && !this.collision) strike("crash", 0.31 + unit(h.impact / 10) * 0.65, 0.85);
    this.collision = hit;
    const uneven = rough || h.shock > 2.25;
    if (!hit && uneven && !this.rough && h.speed > 1.7) strike("bump", 0.23 + v * 0.31, 0.8 + v * 0.34);
    this.rough = uneven;
  }
  // The island has no campaign generator or scripted shuttle. Its active
  // driver supplies the same wheel, impact and RPM telemetry as Free Drive.
  streetField(listener:XZ,yaw:number,rain:number,traffic:XZ|undefined,plant:XZ|undefined,inside:boolean){
    this.location=listener;
    this.yaw=yaw;
    const source=traffic&&this.near(traffic,28),motor=plant&&this.near(plant,18);
    const wall=inside?.34:1;
    this.bed("rain",unit(rain)*wall*.32,.97,0,.38);
    this.bed("gen",(motor?.amp??0)*.18*wall,.92,motor?.pan,.18);
    this.bed("city",wall*(.072+.19*(source?.amp??0)),1,source?.pan??0,.14);
  }
  island(volume: number, inside: boolean, evening: boolean, car?: State, busSpeed?: number, openWindow = 0) {
    if (inside) this.endSplash();
    this.automate(this.master.gain, unit(volume), 0.025);
    this.automate(this.outside.frequency, inside ? 990 + 7200 * unit(openWindow) : 10600, 0.13);
    const wall = inside ? 0.32 + 0.5 * unit(openWindow) : 1;

    this.bed("birds", evening ? 0 : wall * 0.065, 0.92, 0.43, 0.4);
    this.bed("night", evening ? wall * 0.11 : 0, 1, -0.46, 0.4);
    this.bed("bus", busSpeed === undefined ? 0 : 0.38, 0.79 + unit((busSpeed ?? 0) / 13) * 0.89);
    if (car) this.drive(car, true);
    else if (this.driving) {
      for (const layer of engines) this.bed(layer, 0);
      this.hit("stop", 0.48);
      this.driving = this.puddle = this.collision = this.rough = false;
    }
  }
  update(
    p: XZ,
    yaw: number,
    indoor: boolean,
    volume: number,
    gen: XZ | undefined,
    bus: XZ,
    speed: number,
    car: XZ,
    h: State,
    on: boolean,
    minute: number,
    store: XZ,
    works: XZ,
  ) {
    this.location = { ...p };
    this.yaw = yaw;
    const now = this.context.currentTime;
    this.automate(this.master.gain, unit(volume), 0.025);
    this.automate(this.outside.frequency, indoor ? 990 : 10600, 0.13);
    const wall = indoor ? 0.32 : 1;
    this.bed("rain",0);
    const localTime = minute % 1440;
    const daylight = unit(Math.min(localTime - 330, 1150 - localTime) / 55);
    this.bed("city", wall * (0.055 + daylight * 0.051), 1, -0.18, 0.4);
    this.bed("birds", wall * daylight * 0.088, 0.92, 0.43, 0.4);
    this.bed("night", wall * (1 - daylight) * 0.139, 1, -0.46, 0.4);
    const workshop = this.near(works, 18),
      counter = this.near(store, 10);
    if (localTime >= 420 && localTime < 1200 && now > this.nextShop && (workshop.amp > 0.04 || counter.amp > 0.05)) {
      if (workshop.amp > 0.04) this.hit("shift", workshop.amp * 0.42, workshop.pan, 0.68 + Math.random() * 0.36);
      else this.hit("shop", counter.amp * 0.22, counter.pan, 0.94 + Math.random() * 0.18);
      this.nextShop = now + 4 + Math.random() * 7;
    }
    const g = this.near(gen ?? this.generator ?? p, 30),
      b = this.near(bus, 41),
      c = this.near(car, 36);
    if (!!gen !== !!this.generator)
      this.hit(gen ? "start" : "stop", wall * g.amp * 0.48, g.pan, 0.74, 0.16, this.outside);
    this.generator = gen;
    this.bed("gen", gen ? wall * g.amp * 0.43 : 0, 1 + 0.008 * Math.sin(now * 9), g.pan, 0.16);
    this.bed("bus", wall * b.amp * 0.42, 0.79 + unit(Math.abs(speed) / 13) * 0.89, b.pan);
    this.drive(h, on, wall * c.amp, c.pan);
  }
  get sources() {
    return this.voices.size + this.loops.size;
  }
  dispose() {
    this.revision++;
    this.disposed = true;
    for (const v of this.loops.values()) v.src.stop();
    this.loops.clear();
    this.samples.clear();
    this.speech.clear();
    void this.context.close();
  }
}

// Contact variation, distance falloff, stereo direction and motor pitch adapted from
// apps/game/src/audio/GameAudio.ts (Tyron 14a5022). Context is owned by this visit.
import type { Footfall } from "./FootfallClock";
import type { XZ } from "../../world/kalagun";

export class StreetSound {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly clips = new Map<string, Promise<AudioBuffer>>();
  private readonly voices = new Set<AudioBufferSourceNode>();
  private step = 0;
  private dialogue?: AudioBufferSourceNode;
  private revision = 0;
  private running = false;
  private motor(hz: number) {
    const source = this.context.createOscillator(),
      level = this.context.createGain(),
      pan = this.context.createStereoPanner();
    source.frequency.value = hz;
    source.type = "triangle";
    level.gain.value = 0;
    source.connect(level).connect(pan).connect(this.master);
    source.start();
    return { source, level, pan };
  }
  private readonly gen = this.motor(72);
  private readonly bus = this.motor(49);
  private readonly car = this.motor(58);
  constructor() {
    this.master.connect(this.context.destination);
    for (const kind of ["stone", "grass"])
      for (let i = 1; i <= 3; i++) void this.load(kind + "-" + i + ".wav").catch(() => {});
  }
  private load(file: string) {
    if (!this.clips.has(file))
      this.clips.set(
        file,
        fetch("./kalagun/" + file)
          .then((r) => r.arrayBuffer())
          .then((b) => this.context.decodeAudioData(b)),
      );
    return this.clips.get(file)!;
  }
  unlock() {
    if (this.context.state === "suspended") void this.context.resume();
  }
  pause(paused: boolean) {
    if (paused && this.context.state === "running") void this.context.suspend();
    else if (!paused) this.unlock();
  }
  private play(buffer: AudioBuffer, volume: number, pan: number, rate = 1) {
    const src = this.context.createBufferSource(),
      gain = this.context.createGain(),
      p = this.context.createStereoPanner();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    p.pan.value = pan;
    src.connect(gain).connect(p).connect(this.master);
    src.start();
    this.voices.add(src);
    src.onended = () => this.voices.delete(src);
    return src;
  }
  public contacts = 0;
  async footstep({ foot, strength }: Footfall, grass: boolean) {
    const i = this.step++ % 3;
    const start = performance.now();
    try {
      const clip = await this.load((grass ? "grass" : "stone") + "-" + (i + 1) + ".wav");
      if (this.context.state !== "running" || this.voices.size > 6 || performance.now() - start > 75) return;
      this.play(clip, strength * (grass ? 0.48 : 0.37), foot === "left" ? -0.13 : 0.13, 0.94 + i * 0.064);
      this.contacts++;
    } catch {
      /* Movement stays available if the local audio pack is damaged. */
    }
  }
  async speak(cue?: string) {
    this.dialogue?.stop();
    this.dialogue = undefined;
    const ticket = ++this.revision;
    if (!cue) return;
    try {
      const clip = await this.load(cue + ".ogg");
      if (ticket === this.revision) this.dialogue = this.play(clip, 0.94, 0);
    } catch {
      /* Subtitles remain available. */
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
    carSpeed: number,
  ) {
    const time = this.context.currentTime;
    this.master.gain.setTargetAtTime(volume, time, 0.02);
    const emit = (motor: typeof this.bus, at: XZ | undefined, level: number, hz: number) => {
      const x = (at?.x ?? 0) - p.x,
        z = (at?.z ?? 0) - p.z,
        d = Math.hypot(x, z);
      motor.pan.pan.setTargetAtTime(((x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(5, d)) * 0.64, time, 0.1);
      motor.level.gain.setTargetAtTime(at ? level * Math.max(0, 1 - d / 28) ** 2 * (indoor ? 0.5 : 1) : 0, time, 0.1);
      motor.source.frequency.setTargetAtTime(hz, time, 0.1);
    };
    emit(this.gen, gen, 0.19, 73 + Math.sin(time * 15) * 2);
    if (!this.running && gen) {
      this.gen.source.frequency.cancelScheduledValues(time);
      this.gen.source.frequency.setValueAtTime(32, time);
      this.gen.source.frequency.exponentialRampToValueAtTime(92, time + 0.18);
      this.gen.source.frequency.setTargetAtTime(73, time + 0.18, 0.08);
    }
    this.running = !!gen;
    emit(this.bus, bus, 0.07, 48 + speed * 3.4);
    emit(this.car, car, carSpeed > 0.25 ? 0.065 : 0, 55 + carSpeed * 3.4);
  }
  get sources() {
    return this.voices.size + 3;
  }
  dispose() {
    this.revision++;
    void this.context.close();
  }
}

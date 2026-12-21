import * as T from "three";
import type { Motor } from "./vehicle-physics";
type State = Motor["telemetry"];
const { clamp } = T.MathUtils;
export function motorSound() {
  const audio = new AudioContext();
  const output = audio.createGain();
  output.gain.value = 0.24;
  output.connect(audio.destination);
  function channel(wave: OscillatorType | "noise", frequency: number, shape: BiquadFilterType = "lowpass") {
    const gain = audio.createGain(),
      filter = audio.createBiquadFilter();
    filter.type = shape;
    filter.frequency.value = frequency;
    gain.gain.value = 0;
    gain.connect(filter).connect(output);
    const source = wave === "noise" ? audio.createBufferSource() : audio.createOscillator();
    if (source instanceof AudioBufferSourceNode) {
      const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate),
        values = buffer.getChannelData(0);
      for (let i = 0; i < values.length; i++) values[i] = 2 * Math.random() - 1;
      source.buffer = buffer;
      source.loop = true;
    } else source.type = wave as OscillatorType;
    source.connect(gain);
    source.start();
    return (level: number, hz = 0) => {
      gain.gain.setTargetAtTime(level, audio.currentTime, 0.037);
      if (source instanceof OscillatorNode) source.frequency.setTargetAtTime(hz, audio.currentTime, 0.023);
    };
  }
  const motor = channel("sawtooth", 490),
    bass = channel("triangle", 300),
    surface = channel("noise", 780),
    wind = channel("noise", 1900, "bandpass"),
    rub = channel("sine", 2300),
    rattle = channel("noise", 164),
    brake = channel("noise", 4340, "bandpass");
  return {
    start: () => void audio.resume(),
    dispose: () => void audio.close(),
    update(h: State) {
      const skid = Math.max(...h.wheels.map((w) => (w.ground ? w.slip : 0))),
        grit = h.wheels.some((w) => w.rolling > 0.042);
      const rpm = h.rpm / 30,
        level = (0.17 + 0.33 * h.throttle) * (h.shifting ? 0.38 : 1),
        v = Math.min(1, h.speed / 25);
      motor(level, rpm);
      bass(level * 1.46, rpm * 0.5);
      surface(v * (grit ? 0.83 : 0.33));
      wind(0.26 * v * v);
      rub(0.17 * clamp((skid - 0.19) * 2.8, 0, 1) * Math.min(1, v * 3), 660 + Math.sin(skid) * 110);
      rattle(Math.min(1, h.shock * 0.33 + h.impact * 0.34 + (h.shifting > 0.163 ? 0.36 : 0)));
      brake(h.braking > 500 ? 0.13 * v : 0);
    },
  };
}
export function particles(scene: T.Scene) {
  const buffer = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.41, depthWrite: false }),
    108,
  );
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x201b18, transparent: true, opacity: 0.5, depthWrite: false }),
    260,
  );
  const m = new T.Object3D(),
    colour = new T.Color();
  scene.add(buffer, marks);
  buffer.frustumCulled = marks.frustumCulled = false;
  marks.count = 0;
  buffer.count = 0;
  const pool = Array.from({ length: 108 }, () => ({
    at: new T.Vector3(),
    v: new T.Vector3(),
    t: 0,
    size: 0,
    color: 0,
  }));
  let i = 0,
    j = 0;
  function emit(p: T.Vector3, color: number, size: number) {
    const o = pool[i++ % pool.length]!;
    o.at.copy(p);
    o.t = 0.58;
    o.color = color;
    o.size = size;
    o.v.set(Math.random() * 1.6 - 0.8, Math.random() * 1.3 + 0.3, Math.random() * 1.6 - 0.8);
  }
  return function draw(h: State, frame: T.Group, dt: number, length: number) {
    for (const w of h.wheels) {
      if (!w.ground) continue;
      const skid = w.slip > 0.22 && h.speed > 2;
      if (skid) {
        m.position.copy(w.point);
        m.position.y += 0.024;
        m.quaternion.copy(frame.quaternion);
        m.rotateY(w.steer);
        m.scale.set(w.width, 1, Math.min(1.8, h.speed * dt + 0.085));
        m.updateMatrix();
        marks.setMatrixAt(j++ % 260, m.matrix);
        marks.count = Math.min(j, 260);
        marks.instanceMatrix.needsUpdate = true;
      }
      const wet = w.surface === "wet";
      if (h.speed > 2 && (skid || wet || w.rolling > 0.042)) {
        emit(w.point, wet ? 0xadd9e7 : w.rolling > 0.042 ? 0xdca977 : 0xcacac2, Math.min(0.32, h.speed * 0.016));
        if (w.surface === "gravel") emit(w.point, 0x523a28, 0.048);
      }
    }
    if (h.rpm > 960 && Math.random() < dt * 7)
      emit(
        new T.Vector3(-0.37, 0.24, length * 0.52).applyQuaternion(frame.quaternion).add(frame.position),
        0x8e9094,
        0.074,
      );
    let count = 0;
    for (const o of pool)
      if (o.t > 0) {
        o.at.addScaledVector(o.v, dt);
        m.position.copy(o.at);
        m.scale.setScalar(o.size * Math.sin(o.t * 5.39));
        m.updateMatrix();
        buffer.setMatrixAt(count, m.matrix);
        buffer.setColorAt(count++, colour.setHex(o.color));
        o.t -= dt;
      }
    buffer.count = count;
    buffer.instanceMatrix.needsUpdate = true;
    if (buffer.instanceColor) buffer.instanceColor.needsUpdate = true;
  };
}

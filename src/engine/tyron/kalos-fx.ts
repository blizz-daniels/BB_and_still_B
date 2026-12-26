import bank from "./kalos-fx.bin?url&inline";

// Decompress on first user input. These mono buffers are shared by footsteps,
// residents and door interactions and are independent of playback sample rate.
export function contactMix() {
  const data = atob(bank.slice(bank.indexOf(",") + 1));
  if (data.slice(0, 4) !== "KFX1") throw Error("Unknown KoK sound table");
  const decode = Float32Array.from({ length: 256 }, (_, byte) => {
    const code = byte > 127 ? byte - 256 : byte;
    return Math.sign(code) * (Math.pow(256, Math.abs(code) / 127) - 1) / 255;
  });
  const sounds = new Map<string, Float32Array<ArrayBuffer>>();
  for (let p = 4; p < data.length;) {
    const n = data.charCodeAt(p++);
    let length = 0;
    for (let i = 0; i < 4; i++) length += data.charCodeAt(p++) * 256 ** i;
    const name = data.slice(p, p += n);
    if (!Number.isSafeInteger(length) || !length || p + length > data.length || sounds.has(name))
      throw Error("Broken KoK sound table");
    const wave = new Float32Array(length);
    for (let i = 0; i < length; i++) wave[i] = decode[data.charCodeAt(p++)]!;
    sounds.set(name, wave);
  }
  return sounds;
}

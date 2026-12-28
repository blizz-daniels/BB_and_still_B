import { unzlibSync } from "three/addons/libs/fflate.module.js";
import rig from "./kalos-rig.bin?url&inline";
import { sourceJoints, validateCabin, validatePack, validateActions, type MotionPack } from "./motion-pack";

// This table is compiled into the lazy gameplay chunk, never requested from
// a private checkout or separate animation server. Decode once per module.
type RecordV1 = [string, number, number, number[], boolean];
function unpack(uri: string, scale: 1 | 2) {
  const binary = atob(uri.slice(uri.indexOf(",") + 1));
  const raw = unzlibSync(Uint8Array.from(binary, c => c.charCodeAt(0)));
  const end = raw.indexOf(10);
  const [version, entries]: [number, RecordV1[]] = JSON.parse(new TextDecoder().decode(raw.subarray(0, end)));
  if (version !== 1) throw Error("Incompatible KoK rig");
  const body: MotionPack = {version, bones: sourceJoints, clips: {}};
  const layers: MotionPack = {version, bones: sourceJoints, clips: {}};
  const input = new DataView(raw.buffer, raw.byteOffset, raw.length);
  let pos = end + 1;
  for (const [name, frames, length, channels, layer] of entries) {
    const bytes = new Uint8Array((frames + 1) * 182);
    const out = new DataView(bytes.buffer);
    if (layer && name !== "Backstep") {
      for (let j = 0; j < sourceJoints.length; j++) {
        if (channels.some(c => Math.floor((c - 3) / 4) === j)) continue;
        for (let i = 0; i <= frames; i++) out.setInt16(i * 182 + 12 + j * 8, 20000, true);
      }
    }
    for (const c of channels) {
      let value = 0;
      for (let i = 0; i <= frames; i++) {
        value += input.getInt16(pos, true);
        pos += 2;
        out.setInt16(i * 182 + c * 2, scale * value, true);
      }
    }
    let keys = "";
    for (let i = 0; i < bytes.length; i += 8192)
      keys += String.fromCharCode(...bytes.subarray(i, i + 8192));
    (layer ? layers : body).clips[name] = { frames, length, keys: btoa(keys) };
  }
  if (pos !== raw.length) throw Error("Unexpected KoK rig length");
  return {body, layers};
}

declare const __KALOS_SEATS__: string;

function loadRig() {
  const { body, layers } = unpack(rig, 2);
  validatePack(body);
  let cabin: MotionPack | undefined;
  if (typeof __KALOS_SEATS__ !== "undefined" && __KALOS_SEATS__) {
    // Optional full-precision tracks use the same channel layout as the base rig.
    const extra = unpack(__KALOS_SEATS__, 1);
    validateCabin(extra.body);
    cabin = extra.body;
    layers.clips.Rider = extra.layers.clips.Rider!;
  }
  if (Object.keys(layers.clips).length) {
    validateActions(layers);
    return {body, layers, cabin};
  }
  return {body, cabin};
}
export const kalosRig = loadRig();

import sourceTicks from "../../../../motion/glb-ticks.json";
import westPlan from "../../../../motion/west-actions.json";
import selection from "../../../../motion/mixamo.json";
import { unzlibSync } from "three/addons/libs/fflate.module.js";
import rig from "./kala-glb-v2.local.bin?url&inline";
import {
  sourceJoints,
  validate,
  actions,
  requiredTakes,
  type MotionPack,
} from "./motion-pack";

// This table is compiled into the lazy gameplay chunk, never requested from
// a private checkout or separate animation server. Decode once per module.
type RecordV2 = [string, number, number, number[], 0 | 1 | 2, number[]];
function unpack(uri: string) {
  const binary = atob(uri.slice(uri.indexOf(",") + 1));
  const raw = unzlibSync(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  const end = raw.indexOf(10);
  const [schema, entries, digest]: [number, RecordV2[], string] = JSON.parse(
    new TextDecoder().decode(raw.subarray(0, end)),
  );
  if (schema !== 2 || !/^[a-f0-9]{64}$/.test(digest))
    throw Error("Incompatible KoK rig");
  const version = 1;
  const cabin: MotionPack = { version, bones: sourceJoints, clips: {} };
  const sources: Record<string, number[]> = {};
  const body: MotionPack = { version, bones: sourceJoints, clips: {} };
  const layers: MotionPack = { version, bones: sourceJoints, clips: {} };
  const input = new DataView(raw.buffer, raw.byteOffset, raw.length);
  let pos = end + 1;
  for (const [name, frames, , channels, kind, ids] of entries) {
    if (
      !ids.length ||
      ids.some((id) => !Number.isInteger(id) || id < 1 || id > 330)
    )
      throw Error("Invalid GLB source");
    // The immutable v2 table stores a retimed duration for some takes.
    // Read the authored timeline independently of its resampled key count.
    // Secondary arm references are concurrent. Jump and ClearEdge are edits
    // with consecutive sources, so their durations add.
    const timeline = name === "Jump" || name === "ClearEdge" ? ids : ids.slice(0, 1);
    const length = timeline.reduce((total, id) => {
      const ticks = (sourceTicks as Record<string, number>)[id];
      if (!ticks) throw Error("Unknown GLB timeline " + id);
      return total + ticks / 60;
    }, 0);
    sources[name] = ids;
    const bytes = new Uint8Array((frames + 1) * 182);
    const out = new DataView(bytes.buffer);
    if (kind === 1) {
      for (let j = 0; j < sourceJoints.length; j++) {
        if (channels.some((c) => Math.floor((c - 3) / 4) === j)) continue;
        for (let i = 0; i <= frames; i++)
          out.setInt16(i * 182 + 12 + j * 8, 20000, true);
      }
    }
    for (const c of channels) {
      let value = 0;
      for (let i = 0; i <= frames; i++) {
        value += input.getInt16(pos, true);
        pos += 2;
        out.setInt16(i * 182 + c * 2, value, true);
      }
    }
    let keys = "";
    for (let i = 0; i < bytes.length; i += 8192)
      keys += String.fromCharCode(...bytes.subarray(i, i + 8192));
    (kind === 2 ? cabin : kind === 1 ? layers : body).clips[name] = {
      frames,
      length,
      keys: btoa(keys),
    };
  }
  if (pos !== raw.length) throw Error("Unexpected KoK rig length");
  return { body, layers, cabin, sources, digest };
}

export const cycles = new Set([
  "Stroll",
  "Walk",
  "Run",
  "StreetWalk",
  "EasyWalk",
  "QuickWalk",
  "StreetJog",
  "StreetRun",
  "StepL",
  "StepR",
  "StrafeL",
  "StrafeR",
  "Backstep",
  "ReverseJog",
]);
export const accents = [
  "Latch",
  "PullDriver",
  "Displaced",
  "HandsUp",
  "Dodge",
  "Tuck",
  "Crouch",
  "Aim",
  "PhoneIn",
  "PhoneOut",
  "SteerLeft",
  "SteerRight",
  "Guard",
  "Cross",
  "Hook",
  "Heavy",
  "Push",
  "Block",
  "Hang",
  "Pull",
  "Climb",
  "Vault",
] as const;
const overlays = import.meta.glob("./mixamo-v1.local.bin", {
  query: "?url&inline", import: "default", eager: true,
});
const supplement = overlays["./mixamo-v1.local.bin"] as string | undefined;
export const mixamoActive = !!supplement;
const actionsFile = import.meta.glob("./mixamo-west.local.bin", {
  query: "?url&inline", import: "default", eager: true,
})["./mixamo-west.local.bin"] as string | undefined;
export const westActive = !!actionsFile && mixamoActive;
export const runRoots: Record<string, number[][]> = {};
export const weaponSockets: Record<string, number[][]> = {};
function loadKala() {
  const result = unpack(rig);
  if (supplement) {
    const uri = supplement.slice(supplement.indexOf(",") + 1);
    const raw = unzlibSync(Uint8Array.from(atob(uri), c => c.charCodeAt(0)));
    type Extra = MotionPack["clips"][string] & { id: number };
    const extra = JSON.parse(new TextDecoder().decode(raw)) as {
      version: number; takes: Record<string, Extra>;
    };
    if (extra.version !== 1 || Object.keys(extra.takes).length !== Object.keys(selection).length)
      throw Error("Invalid Mixamo revision");
    for (const [role, [id]] of Object.entries(selection)) {
      const take = extra.takes[role];
      if (!take || typeof id !== "number" || take.id !== id || id <= 330 ||
          (!Object.hasOwn(result.body.clips, role) && !/^(Hurt(Idle|Walk|Run)|RunningLeap|BoxPass|WallDrive|FeetFirst|ForwardRoll|RollToRun|FightGuard|LeadJab|RearCross|LeadHook|BodyBlow|LongJab|ReturnPunch|CoverHit|HeadRecoil|DineSeated|DineStanding|Sidearm(Idle|Walk|Back|Retreat|Left|Right)|Rifle(Left|Right|Back)|Low(Left|Right)|ShoulderAim|WeaponKick|PowerCell)$/.test(role)))
        throw Error("Mismatched private role " + role);
      result.body.clips[role] = take;
      result.sources[role] = [id];
    }
  }
  if (actionsFile && westActive) {
    const raw = unzlibSync(Uint8Array.from(atob(actionsFile.split(",")[1]!), c => c.charCodeAt(0)));
    const west = JSON.parse(new TextDecoder().decode(raw)) as {
      version: number;
      takes: Record<string, MotionPack["clips"][string] & {id: number}>;
      sockets: Record<string, number[][]>;
      roots: Record<string, number[][]>;
    };
    for (const role of ["Stroll","QuickWalk","Walk","Run","StreetRun"]) {
      const rows = west.roots?.[role];
      if (!rows || rows.length !== result.body.clips[role]!.frames + 1 ||
          rows.some(row => row.length !== 3 || !row.every(Number.isFinite)))
        throw Error("Invalid captured root track " + role);
      runRoots[role] = rows;
    }
    for (const [role, [id,,,frames]] of Object.entries(westPlan)) {
      if (role.startsWith("Carry")) {
        const arm = west.sockets[role];
        if (!arm || arm.length !== Number(frames)+1 ||
            arm.some(row=>row.length!==16 || !row.every(Number.isFinite)))
          throw Error("Invalid melee carry " + role);
        weaponSockets[role] = arm;
        continue;
      }
      const clip = west.takes[role];
      // Keep the original lead-specific locomotion. Only replace weapon actions.
      if (!role.endsWith("Slash")) continue;
      if (west.version !== 1 || !clip || clip.id !== id || clip.frames !== frames)
        throw Error("Invalid West Island motion " + role);
      const track = west.sockets[role];
      if (!track || track.length !== clip.frames+1 ||
          track.some(row => row.length !== 6 || !row.every(Number.isFinite)))
        throw Error("Invalid grip track " + role);
      weaponSockets[role] = track;
      result.body.clips[role] = clip;
      result.sources[role] = [clip.id];
    }
  }
  validate(result.body, [
    ...requiredTakes,
    ...cycles,
    "Sit",
    "Carry",
    "Formal",
    "Fold",
    "Talk",
    "Nod",
    "Reach",
    "Start",
    "Waiting",
    "SoftLand",
    "Recoil",
    "Stagger",
    "FlinchLeft",
    "FallForward",
    "RecoverForward",
  ]);
  validate(result.layers, [
    ...actions.filter((n) => n !== "Backstep"),
    ...accents,
  ]);
  validate(result.cabin, [
    "OpenL",
    "InL",
    "ShutL",
    "OutL",
    "CloseL",
    "OpenR",
    "InR",
    "ShutR",
    "OutR",
    "CloseR",
    "Driver",
    "Passenger",
  ]);
  return result;
}
export const kalaMotion = loadKala();

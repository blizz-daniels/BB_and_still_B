// Read only animation channels from the 330 owner-supplied binary glTF files.
// GLB rest transforms are already Y up. Geometry is never carried into the game.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { Vector3, Quaternion } from "three";

export function sourceClips(dir, manifest) {
  const data = new Map();
  if (manifest.version !== 2 || manifest.clips.length !== 330)
    throw Error("Expected the complete V2 motion manifest");
  for (const [i, item] of manifest.clips.entries()) {
    const { file, sha256 } = item;
    if (
      !/^\d{3}_[\w.-]+\.glb$/.test(file) ||
      Number(file.slice(0, 3)) !== i + 1
    )
      throw Error("Unexpected motion path " + file);
    const bytes = readFileSync(join(dir, file));
    if (
      bytes.length !== item.bytes ||
      createHash("sha256").update(bytes).digest("hex") !== sha256
    )
      throw Error("GLB integrity check failed for " + file);
    const u = (n) => bytes.readUInt32LE(n);
    if (
      u(0) !== 0x46546c67 ||
      u(4) !== 2 ||
      u(8) !== bytes.length ||
      u(16) !== 0x4e4f534a
    )
      throw Error("Invalid binary glTF " + file);
    const start = 20 + u(12);
    const doc = JSON.parse(bytes.toString("utf8", 20, start));
    const anim = doc.animations[0];
    if (
      doc.animations.length !== 1 ||
      anim.name + ".glb" !== file ||
      u(start + 4) !== 0x004e4942 ||
      start + 8 + u(start) !== bytes.length ||
      doc.buffers.length !== 1 ||
      doc.buffers[0].uri
    )
      throw Error("Unexpected glTF layout " + file);
    const read = (id, kind, width) => {
      const ac = doc.accessors[id],
        view = doc.bufferViews[ac.bufferView];
      if (
        view.buffer !== 0 ||
        ac.type !== kind ||
        ac.componentType !== 5126 ||
        ac.sparse ||
        view.byteStride ||
        ac.count * width * 4 !== view.byteLength ||
        !ac.count
      )
        throw Error("Unexpected glTF accessor " + file);
      const offset = start + 8 + (view.byteOffset ?? 0) + (ac.byteOffset ?? 0);
      return new Float32Array(
        bytes.buffer,
        bytes.byteOffset + offset,
        ac.count * width,
      );
    };
    const tracks = new Map();
    let duration = 0;
    for (const ch of anim.channels) {
      const joint = doc.nodes[ch.target.node].extras.anp3_id;
      const sampler = anim.samplers[ch.sampler];
      const rotation = ch.target.path === "rotation";
      if (
        (!rotation && ch.target.path !== "translation") ||
        sampler.interpolation !== "LINEAR"
      )
        throw Error("Unexpected track in " + file);
      const times = read(sampler.input, "SCALAR", 1);
      const values = rotation
        ? read(sampler.output, "VEC4", 4)
        : read(sampler.output, "VEC3", 3);
      if (values.length !== times.length * (rotation ? 4 : 3))
        throw Error(file);
      const keys = tracks.get(joint) ?? [];
      for (let k = 0; k < times.length; k++) {
        const t = Math.round(times[k] * 60);
        if (!Number.isSafeInteger(t) || t < 0 || (k > 0 && keys[k - 1].t >= t))
          throw Error(file);
        const row = keys[k] ?? { t, q: new Quaternion(), p: new Vector3() };
        if (row.t !== t) throw Error("Mismatched channel times " + file);
        if (rotation) row.q.fromArray(values, k * 4).normalize();
        else if (joint === 0) {
          // Source travel axes for the gait fitter. Rotation stays in glTF space.
          row.p.set(
            values[k * 3],
            -values[k * 3 + 2],
            values[k * 3 + 1] - 0.985,
          );
        }
        keys[k] = row;
        duration = Math.max(duration, t);
      }
      tracks.set(joint, keys);
    }
    data.set(i + 1, { name: anim.name.slice(4), tracks, duration });
  }
  return data;
}

export function glb(document: object, binary = new Uint8Array()): ArrayBuffer {
  const json = new TextEncoder().encode(JSON.stringify(document));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const binaryLength = Math.ceil(binary.length / 4) * 4;
  const bytes = new ArrayBuffer(28 + jsonLength + binaryLength);
  const view = new DataView(bytes);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, bytes.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(bytes, 20, jsonLength).fill(0x20);
  new Uint8Array(bytes, 20, json.length).set(json);
  view.setUint32(20 + jsonLength, binaryLength, true);
  view.setUint32(24 + jsonLength, 0x004e4942, true);
  new Uint8Array(bytes, 28 + jsonLength, binary.length).set(binary);
  return bytes;
}

export function riggedTriangle(): ArrayBuffer {
  const binary = new Uint8Array(36 + 12 + 48 + 8 + 32);
  new Float32Array(binary.buffer, 0, 9).set([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]);
  new Uint8Array(binary.buffer, 36, 12).set([0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]);
  new Float32Array(binary.buffer, 48, 12).set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  new Float32Array(binary.buffer, 96, 2).set([0, 1]);
  new Float32Array(binary.buffer, 104, 8).set([0, 0, 0, 1, 0, 0, Math.SQRT1_2, Math.SQRT1_2]);

  return glb({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      { name: "Rigged triangle", mesh: 0, skin: 0 }, { name: "Root", children: [2] }, { name: "Tip" },
    ],
    buffers: [{ byteLength: binary.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 48 },
      { buffer: 0, byteOffset: 96, byteLength: 8 },
      { buffer: 0, byteOffset: 104, byteLength: 32 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [-0.5, 0, 0], max: [0.5, 1, 0] },
      { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
      { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      { bufferView: 3, componentType: 5126, count: 2, type: "SCALAR", min: [0], max: [1] },
      { bufferView: 4, componentType: 5126, count: 2, type: "VEC4" },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    skins: [{ joints: [1, 2], skeleton: 1 }],
    animations: [{
      name: "Tip swing", samplers: [{ input: 3, output: 4 }],
      channels: [{ sampler: 0, target: { node: 2, path: "rotation" } }],
    }],
  }, binary);
}

import { maxGlbBytes, record } from "../../engine/assets/asset-definition";

const unsupported = new Set([
  "KHR_draco_mesh_compression", "EXT_meshopt_compression", "KHR_texture_basisu",
  "EXT_texture_webp", "EXT_texture_avif", "EXT_mesh_gpu_instancing",
]);
const supportedRequired = new Set([
  "KHR_lights_punctual", "KHR_materials_anisotropy", "KHR_materials_clearcoat", "KHR_materials_dispersion",
  "KHR_materials_emissive_strength", "KHR_materials_ior", "KHR_materials_iridescence", "KHR_materials_sheen",
  "KHR_materials_specular", "KHR_materials_transmission", "KHR_materials_unlit", "KHR_materials_volume",
  "KHR_mesh_quantization", "KHR_texture_transform", "EXT_materials_bump",
]);

function list(document: Record<string, unknown>, key: string): unknown[] {
  const value = document[key];
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 2048) throw new Error(`The GLB has too many or invalid ${key}.`);
  return value;
}

function integer(value: unknown, upper: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= upper;
}

function imageDimensions(image: DataView, type: unknown): [number, number] {
  if (type === "image/png" && image.byteLength >= 24 &&
      image.getUint32(0) === 0x89504e47 && image.getUint32(4) === 0x0d0a1a0a && image.getUint32(12) === 0x49484452) {
    return [image.getUint32(16), image.getUint32(20)];
  }
  if (type === "image/jpeg" && image.byteLength > 9 && image.getUint16(0) === 0xffd8) {
    for (let offset = 2; offset + 9 < image.byteLength;) {
      if (image.getUint8(offset) !== 0xff) break;
      const marker = image.getUint8(offset + 1);
      if (marker === 0xff) {
        offset++;
        continue;
      }
      if ([0xc0, 0xc1, 0xc2].includes(marker)) return [image.getUint16(offset + 7), image.getUint16(offset + 5)];
      if (marker === 0xda || marker === 0xd9) break;
      const packetSize = image.getUint16(offset + 2);
      if (packetSize < 2) break;
      offset += 2 + packetSize;
    }
  }
  throw new Error("GLB textures must be embedded PNG or JPEG images.");
}

/** Checks sizes and offline dependencies before passing a local file to the model decoder. */
export function validateGlbContainer(bytes: ArrayBuffer): void {
  if (bytes.byteLength < 20 || bytes.byteLength > maxGlbBytes) throw new Error("Choose a GLB file up to 16 MiB.");
  const view = new DataView(bytes);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== bytes.byteLength || view.getUint32(16, true) !== 0x4e4f534a) {
    throw new Error("The file is not a valid glTF 2.0 binary.");
  }
  const jsonSize = view.getUint32(12, true);
  const binaryHeader = 20 + jsonSize;
  if (jsonSize % 4 || binaryHeader + 8 > bytes.byteLength) throw new Error("The GLB has invalid or missing chunks.");
  const binarySize = view.getUint32(binaryHeader, true);
  const binaryStart = binaryHeader + 8;
  if (view.getUint32(binaryHeader + 4, true) !== 0x004e4942 ||
      binarySize % 4 || binaryStart + binarySize !== bytes.byteLength) {
    throw new Error("The GLB must contain one embedded binary buffer.");
  }
  const json: unknown = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonSize)));
  if (!record(json) || !record(json.asset) || json.asset.version !== "2.0" || list(json, "scenes").length !== 1) {
    throw new Error("Choose a GLB 2.0 file with one scene.");
  }
  for (const extension of list(json, "extensionsRequired")) {
    if (typeof extension !== "string" || !supportedRequired.has(extension)) {
      throw new Error(`Unsupported required GLB extension: ${extension}.`);
    }
  }
  for (const extension of list(json, "extensionsUsed")) {
    if (typeof extension !== "string" || unsupported.has(extension)) throw new Error(`Unsupported GLB extension: ${extension}.`);
  }

  const buffers = list(json, "buffers");
  const buffer = buffers[0];
  if (buffers.length !== 1 || !record(buffer) || buffer.uri !== undefined || !integer(buffer.byteLength, binarySize)) {
    throw new Error("GLB buffers must be embedded.");
  }
  const available = buffer.byteLength;
  const views = list(json, "bufferViews").map((entry) => {
    if (!record(entry)) throw new Error("The GLB has an invalid buffer view.");
    const offset = entry.byteOffset ?? 0;
    if (entry.buffer !== 0 || !integer(offset, available) || !integer(entry.byteLength, available - offset)) {
      throw new Error("The GLB has a buffer view outside its embedded data.");
    }
    return { offset, length: entry.byteLength };
  });
  let textureBytes = 0;
  for (const image of list(json, "images")) {
    if (!record(image) || image.uri !== undefined || !integer(image.bufferView, views.length - 1)) {
      throw new Error("GLB textures must be embedded. External image references are unavailable.");
    }
    const range = views[image.bufferView]!;
    const [width, height] = imageDimensions(new DataView(bytes, binaryStart + range.offset, range.length), image.mimeType);
    textureBytes += Math.ceil(width * height * 4 * 4 / 3);
    if (!width || !height || width > 2048 || height > 2048 || textureBytes > 64 * 1024 * 1024) {
      throw new Error("GLB textures must fit within 2048 px per side and a 64 MiB decoded budget.");
    }
  }
  for (const accessor of list(json, "accessors")) {
    if (!record(accessor) || !integer(accessor.count, 1_000_000) || accessor.sparse !== undefined) {
      throw new Error("GLB accessors must use dense data within the supported geometry budget.");
    }
  }
  const nodes = list(json, "nodes").map((node) => {
    if (!record(node)) throw new Error("The GLB has an invalid scene node.");
    return list(node, "children");
  });
  const parents = new Map<number, number>();
  for (const [index, children] of nodes.entries()) {
    for (const id of children) {
      if (!integer(id, nodes.length - 1) || parents.has(id)) throw new Error("The GLB hierarchy is not a tree.");
      parents.set(id, index);
    }
  }
  for (const node of parents.keys()) {
    let current: number | undefined = node;
    for (let depth = 0; current !== undefined; depth++) {
      if (depth > 64) throw new Error("The GLB hierarchy is circular or too deep.");
      current = parents.get(current);
    }
  }
  for (const mesh of list(json, "meshes")) {
    if (!record(mesh) || list(mesh, "primitives").some((part) => !record(part) || (part.mode !== undefined && part.mode !== 4))) {
      throw new Error("GLB geometry must use triangles.");
    }
  }
}

// Small depth-buffered renderer for browsers that cannot keep a WebGL context.
// Uses the same camera, terrain, animated gate and vehicle meshes as the GPU path.
import * as T from 'three';
type Vertex = { x: number; y: number; z: number; u: number; v: number };
type Bitmap = { w: number; h: number; data: Uint32Array };
const vertex = (): Vertex => ({ x: 0, y: 0, z: 0, u: 0, v: 0 });
const near = 0.19;
function cut(out: Vertex, a: Vertex, b: Vertex) {
  const t = (near - a.z) / (b.z - a.z);
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.z = near;
  out.u = a.u + (b.u - a.u) * t;
  out.v = a.v + (b.v - a.v) * t;
  return out;
}
const byte = (n: number) => Math.max(0, Math.min(255, n)) | 0;
const rgba = (r: number, g: number, b: number) => 0xff000000 | (byte(b) << 16) | (byte(g) << 8) | byte(r);
const lut = Array.from({ length: 1025 }, (_, i) => 255 * new T.Color(i / 1024, 0, 0).convertLinearToSRGB().r);
const srgb = (v: number) => lut[Math.min(1024, Math.max(0, Math.round(v * 1024)))]!;

export function softwareRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  if (!ctx) throw Error('No drawing context');
  const textures = new WeakMap<T.Texture, Bitmap>();
  let w = 0,
    h = 0,
    f = 0,
    frame: ImageData,
    pixels: Uint32Array,
    depth: Float32Array;
  const view = new T.Matrix4(),
    instance = new T.Matrix4(),
    model = new T.Matrix4(),
    mv = new T.Matrix4();
  const clip = new T.Frustum(),
    center = new T.Vector3(),
    sphere = new T.Sphere();
  const a = vertex(),
    b = vertex(),
    c = vertex(),
    d = vertex(),
    e = vertex();
  let bitmap: Bitmap | undefined,
    red = 0,
    green = 0,
    blue = 0;
  function texture(map: T.Texture) {
    let image = textures.get(map);
    if (!image) {
      const c = map.image as HTMLCanvasElement;
      const buf = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
      image = { w: c.width, h: c.height, data: new Uint32Array(buf.data.buffer) };
      textures.set(map, image);
    }
    return image;
  }
  function setSize(width: number, height: number, _style?: boolean) {
    w = canvas.width = width;
    h = canvas.height = height;
    frame = ctx.createImageData(w, h);
    pixels = new Uint32Array(frame.data.buffer);
    depth = new Float32Array(w * h);
  }
  // Interpolate reciprocal depth and texture coordinates in screen space.
  function draw(p: Vertex, q: Vertex, r: Vertex) {
    const iz = 1 / p.z,
      jz = 1 / q.z,
      kz = 1 / r.z;
    const x = p.x * f * iz + w * 0.5,
      y = p.y * f * iz + h * 0.5;
    const bx = q.x * f * jz + w * 0.5,
      by = q.y * f * jz + h * 0.5,
      cx = r.x * f * kz + w * 0.5,
      cy = r.y * f * kz + h * 0.5;
    const x0 = Math.max(0, Math.ceil(Math.min(x, bx, cx) - 0.5)),
      x1 = Math.min(w - 1, Math.floor(Math.max(x, bx, cx) - 0.5));
    if (x0 > x1) return;
    const y0 = Math.max(0, Math.ceil(Math.min(y, by, cy) - 0.5)),
      y1 = Math.min(h - 1, Math.floor(Math.max(y, by, cy) - 0.5));
    if (y0 > y1) return;
    const det = (bx - x) * (cy - y) - (cx - x) * (by - y);
    if (Math.abs(det) < 0.04) return;
    const ux = (cy - y) / det,
      uy = (x - cx) / det,
      vx = (y - by) / det,
      vy = (bx - x) / det;
    const fog = Math.min(1, ((p.z + q.z + r.z) / 612) ** 2);
    const col = rgba(red + (255 - red) * fog, green + (222 - green) * fog, blue + (183 - blue) * fog);
    for (let row = y0; row <= y1; row++) {
      let u = ux * (x0 + 0.5 - x) + uy * (row + 0.5 - y),
        v = vx * (x0 + 0.5 - x) + vy * (row + 0.5 - y);
      let idx = row * w + x0;
      for (let i = x0; i <= x1; i++, idx++, u += ux, v += vx) {
        const t = 1 - u - v;
        if (u < -0.000001 || v < -0.000001 || t < -0.000001) continue;
        const z = t * iz + u * jz + v * kz;
        if (z <= depth[idx]!) continue;
        depth[idx] = z;
        if (!bitmap) {
          pixels[idx] = col;
          continue;
        }
        const tx = Math.min(
          bitmap.w - 1,
          Math.max(0, Math.floor((bitmap.w * (t * p.u * iz + u * q.u * jz + v * r.u * kz)) / z)),
        );
        const ty = Math.min(
          bitmap.h - 1,
          Math.max(0, Math.floor((bitmap.h * (t * p.v * iz + u * q.v * jz + v * r.v * kz)) / z)),
        );
        const rgb = bitmap.data[ty * bitmap.w + tx]!;
        const haze = Math.max(0, 1 - 88 * z);
        pixels[idx] =
          haze === 0
            ? rgb
            : rgba(
                (rgb & 255) * (1 - haze) + 255 * haze,
                ((rgb >> 8) & 255) * (1 - haze) + 222 * haze,
                ((rgb >> 16) & 255) * (1 - haze) + 183 * haze,
              );
      }
    }
  }
  function clipped(p: Vertex, q: Vertex, r: Vertex) {
    // p is the lone vertex on one side of the near plane.
    cut(d, p, q);
    cut(e, p, r);
    if (p.z >= near) draw(p, d, e);
    else {
      draw(q, r, d);
      draw(r, e, d);
    }
  }
  const light = new T.Vector3(-0.52, 0.81, 0.37);
  const eyeLight = new T.Vector3();
  function mesh(object: T.Mesh) {
    const g = object.geometry,
      material = object.material as T.MeshBasicMaterial;
    // The sky is drawn by scanline. The district ground already includes the lake.
    if (material instanceof T.ShaderMaterial && !(object instanceof T.InstancedMesh)) return;
    const pos = g.attributes.position!,
      uv = g.attributes.uv,
      colors = g.attributes.color,
      index = g.index;
    const batch = object instanceof T.InstancedMesh ? object : undefined;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const base = g.boundingSphere!;
    if (!batch && !clip.intersectsSphere(sphere.copy(base).applyMatrix4(object.matrixWorld))) return;
    bitmap = material.map?.image instanceof HTMLCanvasElement ? texture(material.map) : undefined;
    const m = mv.elements;
    // Skin once per vertex on devices without a WebGL context.
    let skinned:Float32Array|undefined;
    if(object instanceof T.SkinnedMesh){
      object.skeleton.update();
      skinned=new Float32Array(pos.count*3);
      const v=new T.Vector3();
      for(let i=0;i<pos.count;i++)object.getVertexPosition(i,v).toArray(skinned,i*3);
    }
    function point(p: Vertex, i: number) {
      const x = skinned?.[3*i]??pos.getX(i),
        y = skinned?.[3*i+1]??pos.getY(i),
        z = skinned?.[3*i+2]??pos.getZ(i);
      p.x = m[0] * x + m[4] * y + m[8] * z + m[12];
      p.y = -(m[1] * x + m[5] * y + m[9] * z + m[13]);
      p.z = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
      if (bitmap && uv) {
        p.u = uv.getX(i);
        p.v = 1 - uv.getY(i);
      }
    }
    for (let j = 0; j < (batch?.count ?? 1); j++) {
      model.copy(object.matrixWorld);
      if (batch) {
        batch.getMatrixAt(j, instance);
        model.multiply(instance);
        sphere.copy(base).applyMatrix4(model);
        if (!clip.intersectsSphere(sphere)) continue;
        center.copy(sphere.center).applyMatrix4(view);
        if (sphere.radius * f < -center.z * 0.72 || -center.z > 185) continue;
      }
      mv.multiplyMatrices(view, model);
      const tint = batch?.instanceColor;
      const cr = srgb(tint ? tint.getX(j) : material.color.r),
        cg = srgb(tint ? tint.getY(j) : material.color.g),
        cb = srgb(tint ? tint.getZ(j) : material.color.b);
      const n = index ? index.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const k = index ? index.getX(i) : i;
        point(a, k);
        point(b, index ? index.getX(i + 1) : i + 1);
        point(c, index ? index.getX(i + 2) : i + 2);
        if (Math.max(a.z, b.z, c.z) < near || Math.min(a.z, b.z, c.z) > 215) continue;
        const x = b.x - a.x,
          y = b.y - a.y,
          z = b.z - a.z,
          u = c.x - a.x,
          v = c.y - a.y,
          t = c.z - a.z;
        const nx = y * t - z * v,
          ny = z * u - x * t,
          nz = x * v - y * u;
        if (nx * a.x + ny * a.y + nz * a.z > 0 && material.side !== T.DoubleSide) continue;
        let l =
          0.76 +
          0.38 *
            Math.max(
              0,
              (nx * eyeLight.x - ny * eyeLight.y - nz * eyeLight.z) /
                (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1),
            );
        if (material.transparent) l = 1;
        red = (colors ? srgb(colors.getX(k)) : cr) * l;
        green = (colors ? srgb(colors.getY(k)) : cg) * l * 0.98;
        blue = (colors ? srgb(colors.getZ(k)) : cb) * l * 0.95;
        const aa = a.z >= near,
          bb = b.z >= near,
          cc = c.z >= near;
        if (aa && bb && cc) draw(a, b, c);
        else if (aa === bb) clipped(c, a, b);
        else if (bb === cc) clipped(a, b, c);
        else clipped(b, c, a);
      }
    }
  }
  function render(scene: T.Scene, cam: T.PerspectiveCamera) {
    if (!w || !h) setSize(canvas.width, canvas.height);
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    view.copy(cam.matrixWorldInverse);
    clip.setFromProjectionMatrix(mv.multiplyMatrices(cam.projectionMatrix, view));
    eyeLight.copy(light).transformDirection(view);
    f = h * 0.5 * cam.projectionMatrix.elements[5];
    for (let y = 0; y < h; y++) {
      const up = (cam.matrixWorld.elements[5] * (h * 0.5 - y)) / f - cam.matrixWorld.elements[9];
      const sky = Math.sqrt(Math.max(0, Math.min(1, (up + 0.05) * 1.6)));
      pixels.fill(rgba(255 - 169 * sky, 222 - 58 * sky, 183 + 43 * sky), y * w, (y + 1) * w);
    }
    depth.fill(0);
    scene.traverseVisible((o) => {
      if (o instanceof T.Mesh) mesh(o);
    });
    ctx.putImageData(frame, 0, 0);
  }
  return {
    render,
    setSize,
    dispose() {
      canvas.width = canvas.height = 1;
    },
  };
}

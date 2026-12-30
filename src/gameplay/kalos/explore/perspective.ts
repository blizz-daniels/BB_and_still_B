import * as T from "three";

// Same camera line for hit testing and rendering, including the shoulder
// offset. Pulling the boom forward along that line doesn't change the aim.
export function sight(
  origin: T.Vector3,
  yaw: number,
  pitch: number,
  first: boolean,
  aim: number,
  drop: number,
  blocked: (o: T.Vector3, v: T.Vector3, d: number) => boolean,
  shoulder = 1,
) {
  const frame = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    yaw,
  );
  const eye = origin.clone();
  eye.y += (first ? 1.535 : 1.29) - drop;
  const offset = (
    first
      ? new T.Vector3(0, 0, 0.025)
      : new T.Vector3(0.59*shoulder, 0.24, 0).multiplyScalar(aim)
  ).applyQuaternion(frame);
  if (
    offset.lengthSq() > 0.00001 &&
    !blocked(eye, offset.clone().normalize(), offset.length())
  )
    eye.add(offset);
  const look = new T.Vector3(0, -pitch - 0.12, -1)
    .normalize()
    .applyQuaternion(frame);
  return { eye, look, frame };
}

// Filter the Creator skin by weighted joint, retaining the original live
// skeleton and hands. Restore the unmodified index on leaving first person.
export function armView(body: T.SkinnedMesh) {
  const geometry = body.geometry,
    all = geometry.index!;
  let arms: T.BufferAttribute | undefined;
  let shown = false;
  return (enabled: boolean) => {
    if (shown === enabled) return;
    shown = enabled;
    if (!enabled) {
      geometry.setIndex(all);
      return;
    }
    if (!arms) {
      const skin = geometry.getAttribute("skinIndex"),
        weight = geometry.getAttribute("skinWeight");
      const keep = (v: number) => {
        const j = weight.getX(v) >= 0.5 ? skin.getX(v) : skin.getY(v);
        return (j >= 11 && j <= 13) || j >= 19;
      };
      const indices: number[] = [];
      for (let i = 0; i < all.count; i += 3) {
        const a = all.getX(i),
          b = all.getX(i + 1),
          c = all.getX(i + 2);
        if (keep(a) && keep(b) && keep(c)) indices.push(a, b, c);
      }
      geometry.setIndex(indices);
      arms = geometry.index!;
    }
    geometry.setIndex(arms);
  };
}

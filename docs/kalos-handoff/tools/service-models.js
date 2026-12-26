// Reference plates use the production batches and New Haven's live parcel plans.
import * as T from 'three';
import { batch } from '../../../src/gameplay/kalos/street';
import { stations } from '../../../src/world/emergency';
import { plots } from '../../../src/world/kalagun';
import { station } from '../../../src/gameplay/kalos/rescue';
import { planHouse } from '../../../src/gameplay/kalagun/quarter';
import { planFor } from '../../../src/gameplay/kalagun/emergency';
import { sign } from '../../../src/gameplay/kalagun/geometry';
const w = 620,
  h = 414,
  grid = document.createElement('canvas'),
  ctx = grid.getContext('2d');
grid.width = w * 5;
grid.height = h * Math.ceil(stations.length / 5);
const render = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
render.setSize(w, h);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
function plate(v, i) {
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  let m = new T.Group();
  root.add(m);
  if (!v.property) {
    const b = batch(m);
    station(b, v.x, v.z);
    b.finish();
  } else {
    const lot = plots.find((b) => b.id === v.property);
    const model = planHouse(lot);
    m.add(model.outer, model.inside);
    const p = planFor(lot);
    sign(m, p.name.toUpperCase(), p.suite.toUpperCase(), lot.w / 2, 3.46, lot.d + 0.62, 6.35, 0, p.trim);
    m.position.set(-lot.w * 0.5, 0, -lot.d * 0.5);
  }
  const span = Math.max(v.w + 2, v.d + v.gap);
  const slab = new T.Mesh(
    new T.BoxGeometry(v.w + 0.69, 0.31, v.d + v.gap + 0.8),
    new T.MeshLambertMaterial({ color: v.area === 5 ? 0xbe8962 : 0xe5d3ac }),
  );
  slab.position.set(0, -0.15, v.gap / 2);
  slab.receiveShadow = true;
  scene.add(slab);
  const angle = new T.Vector3(-0.54, 0.59, 1.33).normalize(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.2, 400);
  cam.position.copy(angle).multiplyScalar(115);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const b = new T.Box3().setFromObject(scene).applyMatrix4(cam.matrixWorldInverse);
  const c = b.getCenter(new T.Vector3()),
    size = b.getSize(new T.Vector3()),
    radius = Math.max(size.x * 0.5, (size.y * 0.5 * w) / h) * 1.025;
  Object.assign(cam, {
    left: c.x - radius,
    right: c.x + radius,
    top: c.y + (radius * h) / w,
    bottom: c.y - (radius * h) / w,
  });
  cam.updateProjectionMatrix();
  const sun = new T.DirectionalLight(0xffebc6, 2.25);
  sun.position.set(-25, 39, 24);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.1,
    far: 135,
  });
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.00035;
  scene.add(sun, new T.HemisphereLight(0xedfaff, 0xf4cbab, 1.79));
  render.render(scene, cam);
  ctx.drawImage(render.domElement, (i % 5) * w, Math.floor(i / 5) * h);
}
window.sheet = () => {
  stations.forEach(plate);
  return grid.toDataURL('image/webp', 0.93);
};

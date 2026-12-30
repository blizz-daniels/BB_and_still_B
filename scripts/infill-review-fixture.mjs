// Staged starting points in the real West Island runtime. Movement, physics,
// house entry, NPC simulation and cameras then use the normal gameplay code.
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { elevation } from "../src/gameplay/kalos/roads";
import {
  localLanes, localLinks, woodlands, sportsCentres, canopyTrees,
  publicSpaces,
  infillLots,
  meadows,
  groves,
  worldPoint,
} from "../src/gameplay/kalos/explore/parcelPlan";
import {
  initializePhysics,
  characterFootOffset,
} from "../src/engine/physics/physics-world";
import { navigatorFor } from "../src/gameplay/kalos/explore/navigation";
window.startReview = async ({ touch, film, detailOnly }) => {
  await initializePhysics();
  let step;
  window.requestAnimationFrame = (f) => {
    step = f;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:800px;height:450px;display:block";
  document.body.append(canvas);
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0,
    paused: false,
    highGraphics: false,
    density: "normal",
    weather: "day",
  };
  let hud;
  const stop = play(canvas, input, (h) => (hud = h));
  let t = performance.now();
  function tick(capture = false, n = 1) {
    for (let i = 0; i < n; i++) {
      window.capture = capture && i === n - 1;
      step((t += 1000 / 60));
    }
  }
  const out = document.createElement("canvas");
  out.width = 960;
  out.height = 540;
  const ctx = out.getContext("2d");
  async function shot(name, caption) {
    ctx.drawImage(canvas, 0, 0, 960, 540);
    if (caption) {
      ctx.fillStyle = "#122327e0";
      ctx.fillRect(15, 486, 930, 40);
      ctx.fillStyle = "#e9d7aa";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("KINGS OF KALA / WEST ISLAND", 28, 503);
      ctx.fillStyle = "white";
      ctx.font = "14px sans-serif";
      ctx.fillText(caption, 28, 519);
    }
    await fetch("http://local/" + name + ".jpg", {
      method: "POST",
      body: await new Promise((r) => out.toBlob(r, "image/jpeg", 0.93)),
    });
  }
  tick(false, 26);
  const f = window.refs;
  const ranked = [...localLanes]
    .filter((l) => l.housing.length && l.spaces.length)
    .sort(
      (a, b) =>
        b.housing.length +
        b.spaces.length -
        (a.housing.length + a.spaces.length),
    );
  const l = ranked[0] ?? localLanes[0];
  const p = { ...l.anchor, r: l.r };
  const mid = worldPoint(p, 0, l.length * 0.5);
  const target = l.housing[0];
  const detail =
    publicSpaces.find((s) => s.kind === "fountain" && l.spaces.includes(s)) ??
    publicSpaces.find((s) => s.kind === "fountain");
  function go(q, yaw) {
    window.reviewCamera = undefined;
    input.keys.clear();
    f.leave(
      new T.Vector3(q.x, elevation(q.x, q.z) + characterFootOffset + 0.05, q.z),
    );
    f.setYaw(yaw);
    tick(false, 30);
  }
  function view(q, y, target, look = 3) {
    window.reviewCamera = (cam) => {
      cam.position.set(q.x, elevation(q.x, q.z) + y, q.z);
      cam.lookAt(target.x, elevation(target.x, target.z) + look, target.z);
      cam.far = 360;
      cam.updateProjectionMatrix();
    };
  }
  if(detailOnly==="sports"){
    const s=sportsCentres[0],p=s.rect;
    go(s.door,p.r);
    const guide=input.route?.(s.code);
    const render=async(name,eye,h,target,look)=>{view(eye,h,target,look);tick(true,4);await shot(name,"");};
    await render("centre",worldPoint(p,22,39),33,p,0);
    await render("hoops",worldPoint(p,2,9),3.5,worldPoint(p,-7,-7),2);
    const a=publicSpaces.find(s=>s.kind==="court");go(a.door,a.rect.r);
    await render("half",worldPoint(a.rect,1,12),8,a.rect,1);
    go(mid,l.r+Math.PI);
    await render("trees",worldPoint({...l.anchor,r:l.r},58,l.length*.32-45),61,mid,1);
    stop();return {trees:canopyTrees.length,centres:sportsCentres.length,guide:guide?.metres};
  }
  if(detailOnly){
    const s=publicSpaces.find(s=>s.kind===detailOnly);
    go(s.door,s.rect.r);
    const q=worldPoint(s.rect,2,s.rect.d/2+2.8);
    view(q,3.65,s.rect,1.35);tick(true,4);
    await shot(detailOnly+"-detail","Sculpture Garden · bronze artwork, landscaped grounds and seating");
    stop();return {detail:detailOnly,site:s.code};
  }
  const stats = {
    lanes: localLanes.length, links: localLinks.length, woodlands:woodlands.length, woodlandTrees:woodlands.reduce((n,g)=>n+g.trees.length,0),
    homes: infillLots.length,
    spaces: publicSpaces.length,
    groves: groves.length,
    trees: groves.reduce((n, g) => n + g.trees.length, 0),
    meadows: meadows.length,
    types: publicSpaces.reduce(
      (m, s) => ((m[s.kind] = (m[s.kind] ?? 0) + 1), m),
      {},
    ),
    lane: l.name,
    laneLength: l.length,
    homesHere: l.housing.length,
    spacesHere: l.spaces.length,
  };
  console.log("Survey", JSON.stringify(stats));
  // Board the original personal vehicle normally, then stage its starting
  // grid on the new lane for a repeatable real driving and braking probe.
  input.action=true;
  tick(false,290);
  const car=f.current;
  if(!car)throw Error("Vehicle entry failed");
  const driveStart=worldPoint(p,0,4.5);
  if(!car.motor.parkAt({...driveStart,y:elevation(driveStart.x,driveStart.z)+.65},l.r+Math.PI))
    throw Error("Could not stage vehicle on rear road");
  tick(false,35);
  const initial=car.motor.body.translation();
  input.keys.add("KeyW");
  for(let i=0;i<8;i++){
    tick(film,20);
    if(film)await shot("frame-"+String(i).padStart(4,"0"),"Gameplay · driving into the new residential lane");
  }
  input.keys.clear();input.keys.add("Space");tick(false,90);input.keys.clear();
  const at=car.motor.body.translation();
  stats.driveDistance=Math.hypot(at.x-initial.x,at.z-initial.z);
  stats.driveAlong=(at.x-initial.x)*Math.sin(l.r)+(at.z-initial.z)*Math.cos(l.r);
  console.log("Lane drive",stats.driveDistance,stats.driveAlong);
  if(stats.driveAlong<6)throw Error("Rear lane drive obstructed");
  tick(true,3);await shot("drive-lane","Gameplay · car on a newly connected residential road");
  go(mid, l.r + Math.PI);
  const eye = worldPoint(p, 58, l.length * 0.32 - 45);
  view(eye, 61, mid, 1);
  tick(true, 3);
  await shot(
    "infill-aerial",
    "New rear neighbourhood · access lane, fenced residences and public gardens",
  );
  const along = worldPoint(p, 0, 8);
  go(along, l.r + Math.PI);
  tick(true, 3);
  await shot("lane-entry", "At street level · connected rear lane");
  const start = f.foot().clone();
  const route = navigatorFor(
    false,
    worldPoint(target.building, 0, target.building.l / 2),
  )({ x: l.anchor.x, z: l.anchor.z });
  stats.gps = route?.meters;
  stats.gpsLane = route?.points.some((q) =>
    l.points.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < 3),
  );
  const live = input.route?.(target.key);
  stats.liveRoute = live?.metres;
 if(!live)throw Error("Live GPS route to residence missing");
  input.keys.add("KeyW");
  input.keys.add("ShiftLeft");
  const frames = film ? 20 : 0;
  for (let i = 0; i < (frames || 1); i++) {
    tick(film, frames ? 18 : 360);
    if (film)
      await shot(
        "frame-" + String(8+i).padStart(4, "0"),
        "Gameplay · walking along the new residential lane",
      );
  }
  input.keys.clear();
  tick(false, 20);
  const finish = f.foot().clone();
  stats.walkDistance = start.distanceTo(finish);
  console.log(
    "Lane walk",
    start.toArray(),
    finish.toArray(),
    stats.walkDistance,
  );
  if (stats.walkDistance < 8) throw Error("Rear lane walk blocked");
  // Normal movement through the real plot opening and residential entrance.
  const h = target.building,
    gate = worldPoint(h, 0, target.front + 1.05);
  go(gate, h.r);
  tick(true, 2);
  await shot(
    "residence-front",
    "A new residential address · parking bay, open gate and front door",
  );
  input.keys.add("KeyW");
  for (let i = 0; i < 6; i++) {
    tick(false, 60);
    if (canvas.dataset.venue === target.key) break;
  }
  input.keys.clear();
  tick(true, 4);
  stats.entered = canvas.dataset.venue === target.key;
  console.log("House", target.key, canvas.dataset.venue, f.foot().toArray());
  if (stats.entered)
    await shot(
      "residence-interior",
      "Playable residential ground-floor lounge and reception",
    );
  if (!stats.entered)
    throw Error("Residential entrance did not reach interior");
  go(detail.door, detail.rect.r);
  const q = worldPoint(detail.rect, 0, detail.rect.d / 2 + 4);
  view(q, 3.05, detail.rect, 1);
  tick(true, 3);
  await shot(
    "fountain-court",
    "Fountain Court · planted beds, seating and animated water jets",
  );
  if (film)
    for (let i = 0; i < 12; i++) {
      const q = worldPoint(detail.rect, -5 + i * 0.92, detail.rect.d / 2 + 4);
      view(q, 3.15, detail.rect, 1);
      tick(true, 18);
      await shot(
        "frame-" + String(28 + i).padStart(4, "0"),
        "Fountain Court · rear neighbourhood public space",
      );
    }
  const link=localLinks[0];
  if(link){
    const p=link.road;go(p,p.r+Math.PI);
    view(worldPoint(p,40,-32),50,p,2);
    tick(true,3);
    await shot("connected-lanes","Rear street link · connected turning courts and landscaped open land");
  }
  const other = publicSpaces.find((s) => s.kind === "sculpture");
  go(other.door, other.rect.r);
  view(worldPoint(other.rect, -9, other.rect.d / 2 + 8), 8.5, other.rect, 1.4);
  tick(true, 3);
  await shot(
    "sculpture-garden",
    "Sculpture Garden · public artwork and seating",
  );
  const garden = publicSpaces.find((s) => s.kind === "garden");
  go(garden.door, garden.rect.r);
  view(worldPoint(garden.rect, -7, garden.rect.d / 2 + 8), 9, garden.rect, 1);
  tick(true, 3);
  await shot(
    "community-garden",
    "Community Garden · cultivated beds and shade trees",
  );
  const pergola = publicSpaces.find((s) => s.kind === "pergola");
  go(pergola.door, pergola.rect.r);
  view(
    worldPoint(pergola.rect, 9, pergola.rect.d / 2 + 9),
    8.5,
    pergola.rect,
    1,
  );
  tick(true, 3);
  await shot("shade-garden", "Shade Garden · pergola and public benches");
  stats.frames = film ? 40 : 0;
  stats.graphics = canvas.dataset.graphics;
  stats.triangles = f.renderer.info.render.triangles;
  stats.hud = hud?.road;
  stop();
  return stats;
};

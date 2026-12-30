import { allParcels, allBays, grandParcel, publicSpaces, woodlands } from "./parcelPlan";
import { useLayoutEffect, useRef } from "react";
import { roads, greens } from "../../../world/kalagun";
import type { XY } from "../roads";
import type { Point } from "./places";
import { grandX, grandZ } from "./grand";
import { havenDirectory } from "./newHaven";
import type { Controls, Display, RadarPose } from "./island";
import { azimuth, tilt, type View } from "./mapView";
import { useMapGestures, type MapHit } from "./useMapGestures";
import {
  westRoads,
  westBlocks,
  marketBlocks,
  westPoints,
  hotel,
  districts,
  meters,
  type Destination,
  type Trip,
} from "./navigation";

type MapProps = {
  controls: Controls;
  display: Display;
  destination?: Destination;
  trip?: Trip;
  nearby?: Destination[];
  select?: (destination: Destination) => void;
};
// Compile the surveyed road ribbons once. Canvas applies the same plan transform
// to all three passes, so intersecting streets share continuous pavements.
function ribbon(points: number[][]) {
  const path = new Path2D();
  for (const [x, z] of points) path.lineTo(x!, z!);
  return path;
}
function plan(market: boolean) {
  const paths = new Map<number, Path2D>();
  for (const r of market ? roads : westRoads) {
    const path = paths.get(r.width) ?? new Path2D();
    path.addPath(ribbon(r.points));
    paths.set(r.width, path);
  }
  return { paths, shore: ribbon(districts[+market]!) };
}
const plans = new Map<boolean, ReturnType<typeof plan>>();
const ink = "#0d202a",
  gold = "#ffcd67",
  mint = "#67f6cb",
  apricot = "#ff9055";
function paint(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  pose: RadarPose,
  props: MapProps,
  span: number,
  view: View,
  hits: MapHit[],
) {
  const { display, nearby, destination } = props;
  const large = !!nearby;
  const { market, heading } = pose;
  const { x, z } = large ? view : pose;
  const { trip } = props;
  hits.length = 0;
  const angle = large ? azimuth : props.controls.prefs?.rotate===false ? 0 : heading;
  const k = w / span,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  const cx = w * 0.5,
    cy = h * (large ? 0.51 : 0.54);
  const project = (p: Point): XY => [
    cx + ((p.x - x) * cos - (p.z - z) * sin) * k,
    cy + ((p.x - x) * sin + (p.z - z) * cos) * k * tilt,
  ];
  const [px, py] = project(pose);
  const map = plans.get(market) ?? plan(market);
  plans.set(market, map);
  c.fillStyle = "#164157";
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(cx, cy);
  c.scale(k, k * tilt);
  c.rotate(angle);
  c.translate(-x, -z);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.fillStyle = "#294d47";
  {
    c.strokeStyle = "#73b3aa";
    c.lineWidth = Math.max(4, 3 / k);
    c.stroke(map.shore);
    c.fill(map.shore);
    c.clip(map.shore);
  }
  if (market) {
    c.fillStyle = "#3c6951";
    for (const t of greens) {
      c.beginPath();
      c.arc(t.x, t.z, 1.7, 0, Math.PI * 2);
      c.fill();
    }
  }
  if(!market){
    c.fillStyle="#3f7350";
    for(const a of woodlands){const p=a.rect;c.save();c.translate(p.x,p.z);c.rotate(-p.r);c.fillRect(-p.w/2,-p.d/2,p.w,p.d);c.restore();}
    for(const a of publicSpaces){
      const p=a.rect;
      c.save();c.translate(p.x,p.z);c.rotate(-p.r);
      c.fillStyle=a.kind==="court"||a.kind==="sports"?"#4d7972":a.kind==="fountain"?"#81a69a":"#52784f";
      c.fillRect(-p.w/2,-p.d/2,p.w,p.d);
      c.strokeStyle="#8da28b";c.lineWidth=.35;c.strokeRect(-p.w/2,-p.d/2,p.w,p.d);
      c.restore();
      c.save();c.translate(a.path.x,a.path.z);c.rotate(-a.path.r);c.fillStyle="#89927b";c.fillRect(-a.path.w/2,-a.path.d/2,a.path.w,a.path.d);c.restore();
    }
  }
  for (const [extra, color] of [
    [4.3, "#536862"],
    [2.8, "#83938a"],
    [0, "#26333b"],
  ] as const) {
    if (k < 0.45 && extra > 0) continue;
    c.strokeStyle = color;
    for (const [width, path] of map.paths) {
      c.lineWidth = width + extra;
      c.stroke(path);
    }
  }
  c.setLineDash([3, 3]);
  c.strokeStyle = "#c8b78e";
  c.lineWidth = Math.max(0.22, 0.65 / k);
  if (k > 0.6)
    for (const [width, path] of map.paths) if (width >= 6) c.stroke(path);
  c.setLineDash([]);
  if (!market) {
    c.fillStyle = "#405158";
    c.fillRect(grandX - 30.5, grandZ + 13.5, 61, 35);
    if(k>.22){
      const extent=Math.hypot(w,h/tilt)/k*.65;
      for(const a of allParcels){if(Math.abs(a.plot.x-x)>extent||Math.abs(a.plot.z-z)>extent)continue;
        c.save();c.translate(a.plot.x,a.plot.z);c.rotate(-a.plot.r);c.fillStyle="#416158";c.fillRect(-a.plot.w/2,-a.plot.d/2,a.plot.w,a.plot.d);
        if(a.fenced){c.strokeStyle="#93a68f";c.lineWidth=.48;c.beginPath();c.moveTo(-a.gate/2,a.plot.d/2);c.lineTo(-a.plot.w/2,a.plot.d/2);c.lineTo(-a.plot.w/2,-a.plot.d/2);c.lineTo(a.plot.w/2,-a.plot.d/2);c.lineTo(a.plot.w/2,a.plot.d/2);c.lineTo(a.gate/2,a.plot.d/2);c.stroke();}c.restore();}
      c.strokeStyle="#93a68f";c.lineWidth=.65;c.strokeRect(grandX-grandParcel.half,grandZ+grandParcel.rear,grandParcel.half*2,grandParcel.front-grandParcel.rear);
      if(k>.55)for(const b of allBays){if(Math.abs(b.x-x)>extent||Math.abs(b.z-z)>extent)continue;c.save();c.translate(b.x,b.z);c.rotate(-b.yaw);c.strokeStyle="#c3bda1";c.lineWidth=.24;c.strokeRect(-b.width/2,-b.length/2,b.width,b.length);c.restore();}
    }
  }
  c.restore();
  const polygon = (points: XY[], color: string, edge?: string) => {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 0.7;
      c.stroke();
    }
  };
  const radius = (Math.hypot(w, h / tilt) / k) * 0.6 + 55;
  const blocks = (market ? marketBlocks : westBlocks)
    .filter((b) => Math.abs(b.x - x) < radius && Math.abs(b.z - z) < radius)
    .map((b) => ({ b, center: project(b) }))
    .sort((a, b) => a.center[1] - b.center[1]);
  for (const {
    b,
    center: [u, v],
  } of blocks) {
    const a = angle - b.r,
      l = Math.cos(a),
      m = Math.sin(a);
    const corner = (i: number, j: number): XY => [
      u + (k * (i * b.w * l - j * b.d * m)) / 2,
      v + (k * tilt * (i * b.w * m + j * b.d * l)) / 2,
    ];
    const base = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const lift = Math.min(13, b.h) * k * 0.55;
    const roof = base.map(([a, b]): XY => [a, b - lift]);
    if (large) {
      const halfW = b.w / 2,
        halfD = b.d / 2;
      hits.push({
        address: b.address,
        contains: (xx, yy) => {
          const dx = (xx - u) / k;
          for (const dy of [
            (yy - v + lift) / (k * tilt),
            (yy - v) / (k * tilt),
            (yy - v + lift * 0.5) / (k * tilt),
          ]) {
            if (
              Math.abs(dx * l + dy * m) <= halfW &&
              Math.abs(dy * l - dx * m) <= halfD
            )
              return true;
          }
          return false;
        },
      });
    }
    if (k < 0.55) {
      polygon(base, b === hotel ? "#e5c686" : "#71978b");
      continue;
    }
    polygon(
      base.map(([a, b]) => [a + lift * 0.44, b + lift * 0.32]),
      "#10242a70",
    );
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        A = base[i]!,
        B = base[j]!;
      if (A[0] > B[0])
        polygon(
          [A, B, roof[j]!, roof[i]!],
          A[1] > B[1] ? "#977e62" : "#547479",
          ink,
        );
    }
    polygon(
      roof,
      b === hotel ? "#d6b980" : b.h > 6 ? "#96aba4" : "#789b96",
      "#cad5c1",
    );
  }
  const dot = ([a, b]: XY, color: string, size: number, square = false) => {
    c.beginPath();
    if (square) c.rect(a - size, b - size, size * 2, size * 2);
    else c.arc(a, b, size, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.5;
    c.stroke();
  };
  const size = large ? 4 : 2.6;
  if (display.law.last) {
    c.beginPath();
    c.ellipse(
      ...project(display.law.last),
      86 * k,
      86 * k * tilt,
      0,
      0,
      Math.PI * 2,
    );
    c.fillStyle = "#ff794528";
    c.fill();
    c.strokeStyle = "#f4865d";
    c.stroke();
  }
  // Trace the remaining road geometry, keeping the first vertex on the
  // interpolated player position between simulation updates.
  if (trip && !trip.arrived) {
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    const trace = (points: Point[], dash: boolean) => {
      c.beginPath();
      for (const point of points) c.lineTo(...project(point));
      c.setLineDash(dash ? [4, 4] : []);
      c.lineWidth = large ? 7 : 5;
      c.strokeStyle = "#261638ba";
      c.stroke();
      c.lineWidth = large ? 4 : 2.8;
      c.strokeStyle = "#e693ff";
      c.stroke();
    };
    const pts = trip.points;
    if (pts.length > 2) {
      trace(pts.slice(1, -1), false);
      trace([pose, pts[1]!], true);
      trace(pts.slice(-2), true);
    } else trace([pose, pts[1]!], true);
    c.restore();
  }
  const labels: Destination[] = [];
  const markers = new Set<string>();
  function marker(
    a: Destination,
    color: string,
    square = false,
    largeDot = false,
  ) {
    if (markers.has(a.code)) return;
    const [u, v] = project(a.door);
    if (u < 0 || v < 0 || u > w || v > h) return;
    markers.add(a.code);
    dot(
      [u, v],
      color,
      largeDot ? size + 1 : large && k < 0.5 ? 2.5 : size,
      square,
    );
    if (large) {
      labels.push(a);
      hits.push({
        address: a,
        contains: (x, y) => Math.hypot(u - x, v - y) < (k < 0.6 ? 7 : 13),
        center: [u, v],
      });
    }
  }
  if (destination && large) labels.push(destination);
  for (const a of market ? havenDirectory : westPoints) {
    const express = a.code === "haven-5" || a.code === "west-express",
      bus = a.category === "Bus stops";
    if (a.code === "grand" || (a.category === "Landmarks" && !express)) {
      if (!large) continue;
      marker(a, "#9bd8ff");
    } else
      marker(
        a,
        express ? mint : bus ? "white" : apricot,
        bus || express,
        express,
      );
  }
  if (nearby) for (const a of nearby) marker(a, "#9bd8ff");
  for (const [i, [x, z]] of display.cars.entries()) {
    const [u, v] = project({ x, z });
    dot([u, v], gold, size * 0.85);
    if (large)
      hits.push({
        address: {
          code: "car-" + i,
          name: "Parked car",
          category: "Cars",
          door: { x, z },
        },
        center: [u, v],
        contains: (a, b) => Math.hypot(a - u, b - v) < 9,
      });
  }
  for (const p of display.law.posts) dot(project(p), "#52c7ff", size + 0.9);
  if (display.law.medical) {
    const [x, y] = project(display.law.medical);
    dot([x, y], "#077456", size + 3);
    c.fillStyle = "#f4fffc";
    c.fillRect(x - 3, y - 1, 6, 2);
    c.fillRect(x - 1, y - 3, 2, 6);
  }
  for (const p of display.law.units) dot(project(p), "#ff5061", size + 1);
  if (display.law.roadblock) {
    const [x, y] = project(display.law.roadblock);
    c.fillStyle = "#182532";
    c.fillRect(x - 10, y - 5, 20, 10);
    for (let i = -8; i <= 4; i += 4) {
      c.fillStyle = i % 8 === 0 ? "#ff6256" : "#ffedbd";
      c.fillRect(x + i, y - 3, 4, 6);
    }
  }
  if (nearby) {
    const used = [
      [px, py, 24],
      [27, 87, 18],
    ];
    c.font = "600 12px system-ui";
    c.textAlign = "center";
    const named = new Set<string>();
    const routePixels = trip?.points.map(project) ?? [];
    for (const p of labels) {
      if (named.has(p.code)) continue;
      named.add(p.code);
      const [u, v] = project(p.door),
        half = c.measureText(p.name).width / 2 + 7,
        y = v - 19;
      if (
        p !== destination &&
        routePixels.some(
          ([a, b]) => Math.abs(a - u) < half + 6 && Math.abs(b - y) < 18,
        )
      )
        continue;
      if (
        u < half + 8 ||
        u > w - half - 8 ||
        y < 72 ||
        y > h - 54 ||
        (y < 214 && u + half > w - 65) ||
        used.some(
          ([a, b, r]) => Math.abs(a! - u) < r! + half && Math.abs(b! - y) < 26,
        )
      )
        continue;
      used.push([u, y, half]);
      c.fillStyle = "#0b1c24e6";
      c.beginPath();
      c.roundRect(u - half, y - 12, half * 2, 21, 5);
      c.fill();
      c.fillStyle = p === destination ? "#f9beff" : "#f3f4e6";
      c.fillText(p.name, u, y + 3);
      hits.push({
        address: p,
        contains: (x, t) => Math.abs(x - u) <= half && Math.abs(t - y) <= 12,
      });
    }
  }
  const edge = (dx: number, dy: number, pad: number): XY => {
    const t = Math.max(
      Math.abs(dx) / (cx - pad),
      Math.abs(dy) / ((dy > 0 ? h - cy : cy) - pad),
      0.0001,
    );
    return [cx + dx / t, cy + dy / t];
  };
  if (destination) {
    const [u, v] = project(destination.door);
    const vy = large ? Math.min(68, h * 0.3) : 15;
    const fraction = Math.max(
      1,
      Math.abs(u - cx) / (cx - 15),
      Math.abs(v - cy) / Math.max(10, (v > cy ? h - cy : cy) - vy),
    );
    const goal: XY = large
      ? [u, v]
      : [cx + (u - cx) / fraction, cy + (v - cy) / fraction];
    if (large && fraction === 1)
      hits.push({
        address: destination,
        contains: (x, y) => Math.hypot(x - u, y - v) < 11,
      });
    dot(goal, "#f493ff", size + 3);
    dot(goal, ink, 2);
  }
  const [nx, ny] = large ? [27, 87] : edge(sin, -cos * tilt, 12);
  if (large) {
    const bearing = Math.atan2(sin, cos * tilt);
    c.save();
    c.translate(nx, ny);
    c.rotate(bearing);
    polygon(
      [
        [0, -23],
        [6, -10],
        [-6, -10],
      ],
      gold,
      ink,
    );
    c.restore();
  }
  dot([nx, ny], ink, large ? 12 : 8);
  c.fillStyle = "#fff";
  c.font = "bold " + (large ? 12 : 9) + "px system-ui";
  c.textAlign = "center";
  c.fillText("N", nx, ny + (large ? 4 : 3));
  c.save();
  c.translate(px, py);
  const dir = angle - heading;
  c.rotate(Math.atan2(Math.sin(dir), Math.cos(dir) * tilt));
  const r = large ? 14 : 9;
  c.shadowColor = "#000b";
  c.shadowBlur = 4;
  polygon(
    [
      [0, -r * 1.25],
      [r * 0.82, r],
      [0, r * 0.64],
      [-r * 0.82, r],
    ],
    "#fffdf1",
    ink,
  );
  polygon(
    [
      [0, -r * 0.82],
      [0.49 * r, 0.57 * r],
      [0, 0.32 * r],
      [-0.49 * r, 0.57 * r],
    ],
    "#00a988",
  );
  c.restore();
}
export function StreetMap(props: MapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gestures = useMapGestures(
    canvas,
    props.display.market,
    props.controls.radar,
    props.select,
  );
  const { view, hits } = gestures;
  const large = !!props.nearby;
  const latest = useRef(props);
  latest.current = props;
  useLayoutEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d");
    if (!c) return;
    let frame = 0,
      last = 0,
      heading: number | undefined,
      span = 100;
    let previous: RadarPose | undefined, hud: Display | undefined;
    const tick = (now: number) => {
      if (!large) frame = requestAnimationFrame(tick);
      const props = latest.current,
        pose = props.controls.radar;
      if (
        !pose ||
        pose.market !== props.display.market ||
        (!large && last && now - last < 32)
      )
        return;
      if (
        !large &&
        pose.x === previous?.x &&
        pose.z === previous.z &&
        hud === props.display &&
        Math.abs(Math.sin((pose.heading - (heading ?? 0)) / 2)) < 0.0005 &&
        Math.abs(94 + Math.min(122, pose.speed * 3.4) - span) < 0.15
      )
        return;
      previous = pose;
      hud = props.display;
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 1;
      last = now;
      const w = el.clientWidth,
        h = el.clientHeight,
        dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (
        el.width !== Math.round(w * dpr) ||
        el.height !== Math.round(h * dpr)
      ) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      heading ??= pose.heading;
      const delta = pose.heading - heading;
      heading +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 18));
      span +=
        (94 + Math.min(122, pose.speed * 3.4) - span) * (1 - Math.exp(-dt * 3));
      el.dataset.heading = (large ? azimuth : heading).toFixed(3);
      paint(
        c,
        w,
        h,
        { ...pose, heading },
        props,
        large ? view.span : span,
        view,
        hits.current,
      );
    };
    // The gesture controller already observes the expanded panel. Avoid
    // registering another observer on every pan or pinch.
    const resize = large
      ? undefined
      : new ResizeObserver(() => {
          previous = undefined;
        });
    resize?.observe(el);
    tick(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
    };
  }, [
    large,
    large ? view : undefined,
    large ? props.nearby : undefined,
    props.destination,
    hits,
  ]);
  const map = (
    <canvas
      ref={canvas}
      data-span={large ? Math.round(view.span) : undefined}
      data-center={
        large ? view.x.toFixed(1) + "," + view.z.toFixed(1) : undefined
      }
      data-route={props.trip?.points.length}
      aria-label={large ? "Local isometric map" : "Rotating minimap"}
    />
  );
  if (!large) return map;
  return (
    <div className="streetSheet">
      {map}
      <div className="streetLocation">
        {gestures.hint || props.display.road}
      </div>
      <div className="mapTools">
        <button
          aria-label="Recenter on player"
          title="Recenter on player"
          onClick={gestures.reset}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="7" />
            <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            <circle cx="12" cy="12" r="2" />
          </svg>
        </button>
        <button
          aria-label="Show district"
          title="Show district"
          onClick={() => gestures.show()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" />
          </svg>
        </button>
        {props.trip && (
          <button
            aria-label="Show route"
            title="Show route"
            onClick={() => gestures.show(props.trip?.points)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 18h10a3 3 0 0 0 0-6H6a3 3 0 1 1 0-6h10" />
              <circle cx="5.5" cy="18" r="2.5" />
              <circle cx="18.5" cy="6" r="2.5" />
            </svg>
          </button>
        )}
      </div>
      <div className="streetZoom">
        <button
          aria-label="Zoom out"
          disabled={view.span >= gestures.full.span - 0.01}
          onClick={() => gestures.zoom(true)}
        >
          −
        </button>
        <button aria-label="Reset zoom" onClick={gestures.reset}>
          {meters(view.span)}
        </button>
        <button
          aria-label="Zoom in"
          disabled={view.span <= 65}
          onClick={() => gestures.zoom(false)}
        >
          +
        </button>
      </div>
      <div className="streetKey">
        <span>▲ You</span>
        <span style={{ color: gold }}>● Car</span>
        <span style={{ color: mint }}>■ Express</span>
        <span style={{ color: apricot }}>● Market</span>
        {!props.display.market && <span>■ Bus</span>}
        <span style={{ color: "#9bd8ff" }}>● Places</span>
        {props.destination && <span style={{ color: "#f493ff" }}>● GPS</span>}
      </div>
    </div>
  );
}

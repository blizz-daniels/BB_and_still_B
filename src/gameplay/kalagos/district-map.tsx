import { useEffect, useRef } from "react";
import { compileWorld } from "../../world/compile-world";
import type { WalkingRoute } from "../../world/pedestrian-network";
import type { Point } from "../../world/world-blueprint";
import type { DistrictSample } from "./district-runtime";
import { destinations, marketQuarter } from "./market-quarter";
import type { DestinationId } from "./market-quarter";
import { danfoStops, serviceBay } from "./vehicle-definitions";

const width = 440;
const height = 358;
const margin = 17;
const scale = (height - margin * 2) / marketQuarter.terrain.depth;
const compiled = compileWorld(marketQuarter);

const project = ([x, z]: Point): Point => [width / 2 + x * scale, height / 2 + z * scale];

function stroke(ctx: CanvasRenderingContext2D, points: readonly Point[], color: string, lineWidth: number) {
  ctx.beginPath();
  for (const [index, point] of points.entries()) {
    const [x, y] = project(point);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function paintBase() {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#14271f";
  ctx.fillRect(0, 0, width, height);
  const [left, top] = project([compiled.left, compiled.top]);
  ctx.fillStyle = "#26382b";
  ctx.fillRect(left, top, marketQuarter.terrain.width * scale, marketQuarter.terrain.depth * scale);
  for (const district of marketQuarter.districts) {
    const [x, y] = project(district.start);
    const [right, bottom] = project(district.end);
    ctx.fillStyle = { Market: "#584f38", Residential: "#3d4738", "Mixed use": "#4d4b38", "Green space": "#345740" }[district.use];
    ctx.fillRect(x, y, right - x, bottom - y);
  }
  for (const road of marketQuarter.roads) stroke(ctx, [road.start, road.end], "#8c8872", (road.width + 0.8) * scale);
  for (const road of marketQuarter.roads) stroke(ctx, [road.start, road.end], "#4c5549", road.width * scale);
  for (const route of marketQuarter.routes) stroke(ctx, [route.start, route.end], "#8c9877", 2.0);

  for (const item of compiled.placements) {
    const asset = compiled.assets.get(item.asset);
    if (item.hidden || asset?.data.category !== "Building") continue;
    const base = asset.data.content.components.find(({ collider }) => collider);
    if (!base) continue;
    const [x, y] = project(item.at);
    const [sizeX, , sizeZ] = base.size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-item.yaw * Math.PI / 180);
    ctx.fillStyle = "#b4a580";
    const w = sizeX * scale * item.scale;
    const h = sizeZ * scale * item.scale;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.font = "700 13px 'Segoe UI', sans-serif";
  ctx.fillStyle = "#e4d9b2";
  ctx.textAlign = "center";
  ctx.fillText("MARKET AVE", width / 2 - 81, height / 2 + 5);
  ctx.fillText("TRADERS LN", width / 2 - 96, height / 2 - 20 * scale + 4);
  ctx.save();
  ctx.translate(width / 2 + 10 * scale + 4, height / 2 - 90);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("COAST RD", 0, 0);
  ctx.restore();
  ctx.strokeStyle = "#748065";
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, marketQuarter.terrain.width * scale, marketQuarter.terrain.depth * scale);
  return canvas;
}

function marker(ctx: CanvasRenderingContext2D, at: Point, size: number, color: string) {
  const [x, y] = project(at);
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#172921";
  ctx.stroke();
}

export function DistrictMap({ sample, route, destination, choose }: {
  sample: DistrictSample | undefined;
  route: WalkingRoute | undefined;
  destination: DestinationId | undefined;
  choose: (id: DestinationId) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const actor = sample?.actors[sample.active];

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    base.current ??= paintBase();
    ctx.drawImage(base.current, 0, 0);
    ctx.lineJoin = ctx.lineCap = "round";
    if (route && actor && route.points.length) {
      if (route.approach > 0.35) {
        ctx.setLineDash([4, 6]);
        stroke(ctx, [[actor.x, actor.z], route.points[0]!], "#c4d894", 3.5);
        ctx.setLineDash([]);
      }
      stroke(ctx, route.points, "#243222", 8);
      stroke(ctx, route.points, "#d3eb85", 4.3);
    }
    for (const point of destinations) {
      marker(ctx, point.at, point.id === destination ? 8.2 : 6.4, point.id === destination ? "#dcf593" : "#edbf68");
    }
    if (!actor || !sample) return;
    for (const stop of danfoStops) marker(ctx, stop.curb, 3.9, "#efc45f");
    marker(ctx, serviceBay.at, 4.8, "#a8deda");
    for (const car of sample.parkedVehicles) {
      const [x, y] = project(car.at);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-car.heading);
      ctx.fillStyle = "#bbdadd";
      ctx.fillRect(-3, -5, 6, 10);
      ctx.restore();
    }
    const partner = sample.actors[sample.active === "charles" ? "reggie" : "charles"];
    marker(ctx, [partner.x, partner.z], 4.8, "#a2bb9e");
    const [x, y] = project([actor.x, actor.z]);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-actor.heading);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.strokeStyle = "#182720";
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.fillStyle = "#fff3cf";
    ctx.fill();
    ctx.restore();
  }, [actor, sample, route, destination]);

  return (
    <canvas ref={ref} className="district-minimap" width={width} height={height} role="img"
      aria-label="North-up minimap with roads, landmarks, and both characters"
      data-player-x={actor?.x.toFixed(2)} data-player-z={actor?.z.toFixed(2)}
      data-facing={actor?.heading.toFixed(2)}
      onClick={(event) => {
        if (!sample) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width * width;
        const y = (event.clientY - rect.top) / rect.height * height;
        const point = destinations.find(({ at }) => {
          const [px, py] = project(at);
          return Math.hypot(x - px, y - py) < 20;
        });
        if (point) choose(point.id);
      }}
    />
  );
}

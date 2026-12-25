import { lots, blocksRoad, offset } from '../../src/gameplay/kalos/blocks';
import { networks, links } from '../../src/gameplay/kalos/roads';
import route from '../../src/gameplay/kalos/route.json';
import { expect, it } from "vitest";
import { Trip, total, pose, district, marks, knots, points, segments, sample, crossings } from "../../src/gameplay/kalos/trip";
import { capitalTypes } from "../../src/gameplay/kalos/capital-types";

it("runs the chauffeur route continuously and leaves at least fourteen minutes for dialogue", () => {
  const trip = new Trip();
  let previous = pose(0);
  let maxStep = 0;
  const areas = new Set<string>();
  while (trip.s < total && trip.elapsed < 960) {
    trip.advance(1 / 60);
    areas.add(district(trip.s));
    const p = pose(trip.s);
    maxStep = Math.max(maxStep, Math.hypot(p.x - previous.x, p.z - previous.z));
    previous = p;
  }
  expect(maxStep).toBeLessThan(0.4);
  expect([...areas]).toEqual(["West Island", "Lagoon Bridge", "Old Town", "Civic Heights", "Financial District", "Mega Park"]);
  expect(marks.length).toBe(27);
  expect(trip.s).toBe(total);
  expect(total).toBeCloseTo(9536.10, 1);
  expect(trip.elapsed).toBeGreaterThanOrEqual(840);
  expect(trip.speed).toBe(0);
  const end = trip.elapsed;
  trip.advance(1 / 60);
  expect(trip.elapsed).toBe(end);
});

it("keeps the KoK catalog complete with stable keys", () => {
  expect(new Set(capitalTypes.map(k => k.id)).size).toBe(300);
  expect(new Set(capitalTypes.map(k => k.name)).size).toBe(300);
  const counts = [...new Set(capitalTypes.map(k => k.family))].map(name => capitalTypes.filter(k => k.family === name));
  expect(counts.length).toBe(12);
  for (const group of counts) expect(group).toHaveLength(25);
});

it("keeps the vehicle on the correct map on both sides of the bridge", async () => {
  const { atlasPack } = await import("../../src/gameplay/kalos/atlas/model");
  const { west,old }=atlasPack(215);
  expect(west.here).toEqual(pose(215));
  expect(west.all.length).toBeGreaterThan(500);
  expect(old.all.length).toBeGreaterThan(1500);
  expect(west.ride[0]).toEqual([928,4144]);
  expect(west.ride.at(-1)).toEqual([1672,4088]);
  expect(west.bridge).toEqual(old.bridge);
  expect(west.bridge.at(-1)).toEqual(old.ride[0]);
  const market=atlasPack(marks[7]!);
  expect(market.initial).toBe("old");
  expect(market.west.here).toBeNull();
  expect(market.old.here).toEqual(pose(marks[7]!));
  expect(market.old.district).toBe("Old Town");
  expect(atlasPack(marks[12]!).old.here).toBeNull();
});

it("connects every district street at both ends and clears the buildings and crossings",()=>{
  const roads=[...networks,...links,{v:points.map(p=>[p.x,p.z])}];
  for(const road of networks){
    for(const [x,z] of [road.v[0]!,road.v.at(-1)!]){
      expect(roads.some(r=>r!==road&&r.v.some(([a,b])=>a===x&&b===z)),road.name).toBe(true);
    }
  }
  expect(lots.filter(p=>blocksRoad(p.x,p.z,Math.hypot(p.w,p.l)/2))).toEqual([]);
  expect(crossings.filter(s=>blocksRoad(...offset(s,0),10,true))).toEqual([]);
});

it("preserves the story stops, limits grade and slows the chauffeur through the market",()=>{
  expect(knots.map(i=>[points[i]!.x,points[i]!.z])).toEqual(route.waypoints);
  expect(Math.max(...segments.map(p=>Math.abs(p.a.y-p.b.y)/p.length))).toBeLessThan(.08);
  expect(Math.max(...segments.slice(1).map((p,i)=>Math.acos(Math.cos(p.yaw-segments[i]!.yaw))))).toBeLessThan(.1);
  expect(points[knots[3]!]!.y).toBeGreaterThan(11);
  expect(points[knots[4]!]!.y).toBeLessThan(1);
  expect(points[knots[9]!]!.y).toBeGreaterThan(30);
  expect(sample(marks[7]!).part.width).toBeLessThan(sample(50).part.width);
  const t=new Trip();
  while(t.s<marks[7]!&&t.elapsed<600)t.advance(1/60);
  expect(t.speed).toBeCloseTo(5.8,1);
});

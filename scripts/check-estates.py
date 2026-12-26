"""Check the baked neighbourhood against the road network with Node 24 and Shapely 2.1.2."""
import json
import subprocess
from pathlib import Path

import shapely as geo
from shapely import affinity

root = Path(__file__).resolve().parents[1]
source = """
import {plots, neighbours} from './src/gameplay/kalos/estates/land.ts'
import {streets, pose, total} from './src/gameplay/kalos/estates/route.ts'
const track = Array.from({length: Math.ceil(total * 2) + 1}, (_, i) => {
  const {x, z} = pose(Math.min(total, i / 2))
  return [x, z]
})
console.log(JSON.stringify({plots: plots.concat(neighbours), streets, track}))
"""
scene = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e', source], cwd=root
))
# Mirror the 10 m corner treatment in civic-curbs.py and include the actual lane offset.
surface = geo.unary_union([
    geo.LineString(r['v']).buffer(r['w'] / 2) for r in scene['streets']
]).buffer(10, quad_segs=12).buffer(-10, quad_segs=12)
track = geo.LineString(scene['track'])
gap = track.distance(surface.boundary)
if not surface.contains(track) or gap < 1.5:
    raise SystemExit(f'Check driving line, minimum clearance {gap:.3f} m')

for plot in scene['plots']:
    w, d = plot['w'] / 2, plot['d'] / 2
    box = affinity.rotate(geo.box(-w, -d, w, d), -plot['yaw'], use_radians=True)
    footprint = affinity.translate(box, plot['x'], plot['z'])
    if surface.intersects(footprint):
        raise SystemExit(f"Road overlaps plot at {plot['x']}, {plot['z']}")
print(f"{len(scene['plots'])} plots clear, minimum lane centre clearance {gap:.3f} m")

"""Bake the connected city approaches. Run with Shapely 2.1.2 and Node 24."""
import subprocess,json,math
from pathlib import Path
import shapely as geo
from shapely.geometry.polygon import orient
from shapely import affinity
root=Path(__file__).resolve().parents[1]
dest=root/'src/gameplay/kalos/express'
scene=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {urban,localRoads,path,entry,town,pose,total,gate,forecourt} from './route.ts'
import {plots} from '../estates/land.ts'
import {plots as finance} from '../finance/land.ts'
console.log(JSON.stringify({urban,localRoads,path,entry,town,gate,total,plots:[...plots,...finance],line:Array.from({length:Math.ceil(total*2)+1},(_,i)=>pose(i/2))}))
"""],cwd=dest))
path=geo.LineString(scene['path'])
def coords(line):
 return [[round(x,3),round(z,3)] for x,z in line.coords]
def bake(roads,lane,limit,radius):
 selected=[(geo.LineString(r['v']),r['w']/2) for r in roads if geo.LineString(r['v']).distance(path)<limit]
 raw=geo.unary_union([l.buffer(w) for l,w in selected])
 deck=raw.buffer(radius,quad_segs=7).buffer(-radius,quad_segs=7).simplify(.08)
 print('lane clearance',round(lane.distance(deck.boundary),3),deck.covers(lane))
 if not deck.covers(lane): print(lane.difference(deck).bounds)
 assert deck.covers(lane)
 edges=[]
 region=path.buffer(limit).intersection(geo.box(0,0,8559.9,8000)) if radius==9 else path.buffer(limit)
 for poly in geo.get_parts(deck):
  poly=orient(poly)
  for ring in [poly.exterior,*poly.interiors]:
   edges.extend(coords(g) for g in geo.get_parts(geo.LineString(ring).intersection(region)) if g.length>0.3)
 spans=[]
 for i,(l,w) in enumerate(selected):
  if w<4:continue
  gaps=geo.unary_union([r.buffer(b+7) for j,(r,b) in enumerate(selected) if i!=j and r.distance(l)<25])
  spans.extend(coords(s.simplify(.04)) for s in geo.get_parts(l.difference(gaps).intersection(region)) if s.length>8)
 return dict(edges=edges,spans=spans,bars=[],fills=[])
def route(a,b):
 return geo.LineString([(p['x'],p['z']) for p in scene['line'][int(2*a):int(2*b)]])
city=bake(scene['urban'],route(0,scene['entry']-1),184,9)
town=bake(scene['localRoads'],route(scene['town']+1,scene['total']-23),110,3.6)
for p in scene['plots']:
 if path.distance(geo.Point(p['x'],p['z']))>64:continue
 w,d=p['w']/2,p['d']/2
 lot=affinity.translate(affinity.rotate(geo.box(-w,-d,w,d),-p['yaw'],use_radians=True),p['x'],p['z'])
 assert route(0,scene['entry']).distance(lot)>1.6,p
print(len(city['edges']),len(town['edges']))
(dest/'kerbs.json').write_text(json.dumps(dict(city=city,town=town),separators=(',',':'))+'\n')

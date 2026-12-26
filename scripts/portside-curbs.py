"""Bake the Portside kerb lines and junction fills. Run from the repo root
with Node 24 and Shapely 2.1. GEOS is only needed when the streets change."""
from pathlib import Path
import subprocess, json, math
import shapely as geo
from shapely.geometry.polygon import orient

root = Path('src/gameplay/kalos/portside')
survey = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import {networks,links} from './src/gameplay/kalos/roads.ts'
import {streets,path} from './src/gameplay/kalos/portside/route.ts'
const ring=links.slice(1,4).map((r,i)=>({...r,name:['Southern Ring','Quay Link','Eastern Approach'][i]}))
const north=networks.filter(r=>['Port Road','East Wall','Repair Alley','Tin Roof Row','South Causeway'].includes(r.name))
console.log(JSON.stringify({roads:[...streets,...ring,...north],path}))
"""]))
roads = [(r['name'],r['w']/2,geo.LineString(r['v'])) for r in survey['roads']]
path = geo.LineString(survey['path'])
def coords(seq):
    return [[round(x,2),round(z,2)] for x,z in seq]
def parts(g):
    return [part for part in geo.get_parts(g) if not part.is_empty]

# Close the road union with a rolling disc. All carriageway edges sharing
# a junction are rounded together, including crossings between spline knots.
bounds = geo.box(1270,4820,4110,7210)
raw = geo.unary_union([l.buffer(h,cap_style='flat') for _,h,l in roads])
deck = geo.unary_union([raw,path.buffer(4.35)]).buffer(9,quad_segs=12).buffer(-9,quad_segs=12)
assert deck.buffer(.02).covers(path.buffer(4.1))
fills=[]
for patch in parts(deck.difference(raw.buffer(-.45)).intersection(bounds)):
    if patch.area<.3: continue
    # The main road mesh is already continuous. Keep only the flares.
    for piece in parts(patch.buffer(-.33).buffer(.4).simplify(.07)):
        if piece.area>1 and not piece.interiors:
            fills.append(coords(piece.exterior.coords[:-1]))
edges=[]
for poly in parts(deck.simplify(.075)):
    poly=orient(poly)
    for ring in [poly.exterior,*poly.interiors]:
        for line in parts(geo.LineString(ring).intersection(bounds)):
            if line.length>3: edges.append(coords(line.coords))
# Use the intersection of physical carriageways for the sight triangle.
# Gaps on the approach scale with skew angle. The paired entry bars sit
# on the minor street and span only the inbound lane (right-hand traffic).
nodes={}
zones=[]
bars=[]
spans=[]
for i,(name,h,l) in enumerate(roads):
    for j,(other,b,q) in enumerate(roads[:i]):
        for p in parts(l.intersection(q)):
            if p.y<4450 or p.x<1200:continue
            key=(round(p.x,2),round(p.y,2))
            nodes.setdefault(key,set()).update((i,j))
for pos,inc in nodes.items():
    arms=[]
    for i in sorted(inc):
        name,h,l=roads[i]
        s=l.project(geo.Point(pos))
        for sign in [-1,1]:
            if not 0<=s+sign*10<=l.length:continue
            p=l.interpolate(s+sign*10)
            arms.append((math.atan2(p.y-pos[1],p.x-pos[0]),h,i,s,sign))
    if len(arms)<3:continue
    zones.append([*pos,round(max(a[1] for a in arms)+13,2)])
    for angle,h,i,s,sign in arms:
        reach=10
        for theta,b,j,_,_ in arms:
            if i==j:continue
            a=math.acos(max(-1,min(1,math.cos(angle-theta))))
            if .001<a<2.8:
                reach=max(reach,min(52,(b+h*math.cos(a))/math.sin(a)+8))
        l=roads[i][2]
        u=s+sign*(reach+2)
        if not 1<u<l.length-1 or pos[1]<4820:continue
        p=l.interpolate(u)
        priority=max(r[1] for r in arms)
        if h>=priority and (i==min(r[2] for r in arms if r[1]==priority)):continue
        # Avoid placing a bar in a neighbouring junction or shallow merge.
        if reach>26 or any(p.distance(geo.Point(k))<17 for k in nodes if k!=pos):continue
        if not bounds.contains(p):continue
        a=l.interpolate(u-sign)
        bars.append([round(p.x,2),round(p.y,2),round(math.atan2(a.x-p.x,a.y-p.y),5),h])
for i,(name,h,l) in enumerate(roads):
    if name in ('East Wall','Tin Roof Row','South Causeway'):continue
    others=geo.unary_union([q.buffer(b+9) for j,(_,b,q) in enumerate(roads) if i!=j and q.distance(l)<25])
    for seg in parts(l.intersection(geo.box(1270,4483,4110,7210)).difference(others)):
        if seg.length>=9:spans.append(coords(seg.simplify(.13).coords))
out=dict(edges=edges,fills=fills,zones=zones,bars=bars,spans=spans)
(root/'curbs.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print({key:len(item) for key,item in out.items()})
print('Smallest swept clearance',round(path.distance(deck.boundary),2))

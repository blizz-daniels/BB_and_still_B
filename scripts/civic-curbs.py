"""From repo root, run with Node 24 and Shapely 2.1.2 after editing civic/route.ts."""
import json, subprocess, math, sys
from pathlib import Path
import shapely as geo
from shapely.geometry.polygon import orient

finance='--finance' in sys.argv
root=Path('src/gameplay/kalos')/('finance' if finance else 'civic')
source=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {streets,path} from './DISTRICT/route.ts'
console.log(JSON.stringify({roads:streets,path}))
""".replace("DISTRICT",root.as_posix())]))
roads=[(r['name'],r['w']/2,geo.LineString(r['v'])) for r in source['roads']]
path=geo.LineString(source['path'])
def parts(g):
    return [a for a in geo.get_parts(g) if not a.is_empty]
def coords(g):
    return [[round(x,2),round(z,2)] for x,z in g.coords]
# Offset once around the entire network, then round the inside corners with a 10 m disc.
raw=geo.unary_union([l.buffer(h) for _,h,l in roads])
deck=raw.buffer(10,quad_segs=12).buffer(-10,quad_segs=12)
# Do not union a raised deck into the roads below. Its four mouths are open.
caps=[]
swept=deck
if finance:
    for x,z,u,v in [(6090,3310,6670,3310),(7470,3690,7470,4300)]:
        swept=swept.union(geo.LineString([(x,z),(u,v)]).buffer(9))
        for a,b,d in [(x,z,1),(u,v,-1)]:
            caps.append(geo.box(a-0.1*d,b-10,a+12*d,b+10) if x!=u else geo.box(a-10,b-0.1*d,a+10,b+12*d))
assert swept.covers(path.buffer(3.7)),path.buffer(3.7).difference(swept).bounds
edges=[]
for poly in parts(deck.simplify(.045)):
    poly=orient(poly)
    edges.extend(coords(line) for line in [poly.exterior,*poly.interiors])
outlines=edges
if finance:
    # Flush property crossings for the Mega Park apron and the KSE taxi loop.
    caps.extend([geo.box(7910,3987,7930,3998),geo.box(6374,3515,6386,3524),geo.box(6380,3575,6391,3584)])
    openings=geo.unary_union(caps)
    outlines=[coords(line) for ring in edges for line in parts(geo.LineString(ring).difference(openings)) if line.length>.1]
nodes={}
zones=[]
bars=[]
spans=[]
for i,(name,h,l) in enumerate(roads):
    for j,(other,b,q) in enumerate(roads[:i]):
        for p in parts(l.intersection(q)):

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
        if not 1<u<l.length-1:continue
        p=l.interpolate(u)
        priority=max(r[1] for r in arms)
        if h>=priority and (i==min(r[2] for r in arms if r[1]==priority)):continue
        # Avoid placing a bar in a neighbouring junction or shallow merge.
        if reach>26 or any(p.distance(geo.Point(k))<17 for k in nodes if k!=pos):continue

        a=l.interpolate(u-sign)
        bars.append([round(p.x,2),round(p.y,2),round(math.atan2(a.x-p.x,a.y-p.y),5),h])
for i,(name,h,l) in enumerate(roads):
    others=geo.unary_union([q.buffer(b+14) for j,(_,b,q) in enumerate(roads) if i!=j and q.distance(l)<32])
    for seg in parts(l.difference(others)):
        if seg.length>12:
            spans.append([h,coords(seg.simplify(.06))])
out=dict(edges=edges,zones=zones,bars=bars,spans=spans)
if finance: out['outlines']=outlines
(root/'curbs.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print({k:len(v) for k,v in out.items()},path.length,path.distance(swept.boundary))

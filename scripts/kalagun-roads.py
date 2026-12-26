"""Build the Kalagun street survey from the authored centre lines (Shapely 2.1.2).

The original World Builder files remain editable. The closing operation rounds
inside corners on the union, never by overlapping separate strips of pavement.
"""
import json
from pathlib import Path
from math import hypot, ceil
import shapely as g

world = Path(__file__).resolve().parents[1]/'src/world'
base = json.loads((world/'kalagun.json').read_text())
block = json.loads((world/'haven-block.json').read_text())
streets = {}
def add(id, pts, width, radius=14, ends=(None,None)):
    p = [tuple(t) for t in pts]
    for i, target in zip([0,-1],ends):
        if target is not None:
            line = streets[target][0]
            p[i] = tuple(line.interpolate(line.project(g.Point(p[i]))).coords[0])
    out = [p[0]]
    for a,b,c in zip(p,p[1:],p[2:]):
        def unit(t):
            l=hypot(t[0]-b[0],t[1]-b[1])
            return ((t[0]-b[0])/l,(t[1]-b[1])/l,l)
        u,v=unit(a),unit(c)
        r=min(u[2]*.42,v[2]*.42,radius)
        n=max(3,ceil(10*hypot(u[0]+v[0],u[1]+v[1])))
        for j in range(n+1):
            t=j/n
            out.append(tuple(b[k]+r*((1-t)**2*u[k]+t*t*v[k]) for k in (0,1)))
    out.append(p[-1])
    line=g.LineString(out).simplify(.027)
    assert line.is_simple and line.length>5, id
    streets[id]=(line,width)

def main(n, points=None, ends=(None,None), r=22):
    src=base['roads'][n-15]
    add(n,points or src['points'],src['width'],r,ends)
def pts(n):
    return base['roads'][n-15]['points']
# Preserve the expressway mouth. Sweep the east carriageway back onto the upper road.
main(15,pts(15)[:2]+[[182,328.4],[194,330],[208,327.94]]+pts(15)[3:-1]+[[963,279],[986,239],[974,169],[943,127],[906,124]],r=26)
main(20,pts(20)[:-1]+[[906,124]],r=27)
main(16,[[320,32]]+pts(16)[1:-1]+[[337,634]])
main(17,[[154,45]]+pts(17)[1:-1]+[[125,608]])
main(18,[[579,50]]+pts(18)[1:-1]+[[611,601]])
main(19,pts(19)[1:]+[[876,485],[902,394],[866,305]],(17,15),32)
main(21,ends=(17,None))
main(22,ends=(17,None),r=7)
main(23,ends=(19,20),r=6)
main(24,ends=(19,20),r=14)
main(25,ends=(19,20))
main(26,ends=(19,20))
main(27,ends=(16,19))
main(28,ends=(17,18))
# Tie the three radial roads together with two rolling bypasses.
add('north',[(116,167),(63,139),(68,77),(154,45),(320,32),(467,62),(579,50),(739,27),(836,60),(863,121)],8,48,(17,20))
add('south',[(115,491),(47,497),(38,561),(125,608),(226,636),(337,634),(456,608),(611,601),(746,625),(821,591),(817,519)],8,42,(17,19))
add('east',[(811,126),(823,216),(798,311),(825,367),(814,476)],7,25,(20,27))
# Extend feeders to the exact new curves, including the two close offsets at the depot.
def lane(k,ends,pts=None,r=6):
    orig=block['roads'][k]
    add('l'+str(k),pts or orig['points'],orig['width'],r,ends)
lane(0,(17,25),[(113,286),(155,291),(276,290),(342,291),(387,292),(417,285),(452,293)],19)
lane(1,(17,23),[(114,355),(150,354),(199.6,354)])
lane(2,(17,23),[(103,423),(151,426),(207,426)])
lane(3,(17,25),[(112,462),(156,466),(278,466),(360,466),(411,465),(459,455)],14)
lane(4,(21,19),[(151,223),(154,278),(154,477),(153,490)])
lane(5,(21,15),[(177,214),(177,270),(177,325)])
lane(6,(22,19))
lane(7,(21,15))
lane(8,(21,15),[(261,212),(261,260),(261,321)])
lane(9,(21,15),[(306,228),(306,262),(306,314)])
lane(11,(21,22),[(390,247),(387,291),(387,337),(387,380)])
lane(12,(19,16),[(195,494),(251,494),(345,494),(378,493)])
lane(13,(23,22),[(205,452),(281,452),(332,452),(332,384)],9)
lane(14,('l13',19))
lane(15,('l13','l12'))
lane(16,(24,25),[(323,335),(350,335),(404,335),(429,343),(475,347)],12)
lane(10,('l0',15),[(350,291),(350,313)])
lane(17,(23,24))
lane(18,('l17',15))
# Road 8 already covers the old parallel stub. Reuse its ID for the curved motor park entrance.
lane(19,(22,None),[(293,390),(318,364),(318,360)],5)
lane(20,(22,'l13'))
lane(21,(22,'l13'))
lane(22,('l13',16))
lane(23,('l19',22),[(318,360),(347,360),(347,382)],6)
lane(24,('l3','l22'))
lane(25,('l0','l16'))
# The east distributor meets both radial endpoints at their new tangent.
main(21,ends=(17,'east'))
main(22,ends=(17,'east'),r=7)
# Trim the radial ends exactly to their receiving carriageways.
for key,ends in [(16,('north','south')),(17,('north','south')),(18,('north','south')),(20,(17,None))]:
    line,w=streets[key]
    points=list(line.coords)
    for i,target in zip([0,-1],ends):
        if target:
            recv=streets[target][0]
            points[i]=recv.interpolate(recv.project(g.Point(points[i]))).coords[0]
    streets[key]=g.LineString(points),w
for key,(l,w) in streets.items():
    for idx,p in enumerate(l.boundary.geoms):
        if key==15 and idx==0:continue
        gap,name=min((p.distance(s),str(k)) for k,(s,_) in streets.items() if k!=key)
        assert gap < .02, (key,idx,name,gap,p)
def xy(line):
    return [[round(x,3),round(z,3)] for x,z in line.coords]
roads=[]
stripes=[]
for key,(l,w) in streets.items():
    id='kalagun-road-%04d'%key if type(key)==int else 'haven-lane-'+key[1:] if key.startswith('l') else 'kalagun-link-'+key
    roads.append(dict(id=id,width=w,points=xy(l)))
    if w<5:continue
    mask=g.union_all([s.buffer(width/2+2.7) for k,(s,width) in streets.items() if k!=key and s.distance(l)<12])
    for span in g.get_parts(l.difference(mask)):
        if span.length>5:stripes.append(xy(span))
raw=g.union_all([l.buffer(w/2,quad_segs=8) for l,w in streets.values()])
deck=raw.buffer(2.65,quad_segs=6).buffer(-2.65,quad_segs=6).simplify(.045)
# The two busy turns into Road 8 need more apron than the narrow side lanes.
wide=raw.buffer(4.5,quad_segs=8).buffer(-4.5,quad_segs=8)
for x,z in ((194,330),(210,399)):
    deck=deck.union(wide.intersection(g.Point(x,z).buffer(16))).simplify(.018)
assert deck.geom_type=='Polygon' and deck.is_valid
for b in block['plots']:
    x,z,w,d=[b[k] for k in ['x','z','w','d']]
    box=g.box(x-w/2,z-d/2,x+w/2,z+d/2)
    assert deck.disjoint(box), b['id']
data=dict(roads=roads,rings=[xy(line) for line in [deck.exterior,*deck.interiors]],spans=stripes)
print('roads, rings, painted runs:',len(roads),len(deck.interiors)+1,len(stripes))
(world/'kalagun-streets.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

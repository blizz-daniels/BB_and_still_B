"""Build the local two-rig motion index from the owner's fitted files."""
import csv, json, sys, re
from pathlib import Path
from collections import Counter
import numpy as np
src,out,report=map(Path,sys.argv[1:4])
(out/'takes').mkdir(exist_ok=True,parents=True)
report.mkdir(exist_ok=True,parents=True)
read=lambda name:list(csv.DictReader((src/(name+'.csv')).open(encoding='utf-8-sig')))
def save(name,rows):
 with (report/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
def words(t):return set(re.findall('[a-z0-9]+',t.lower()))
items=read('catalogue')
assert len(set(i['id'] for i in items))==len(items)
index=[(i['id'],words(i['name']+' '+i['description']+' '+i['kind'])) for i in items]
queries=read('keyword-index')
live=json.loads(Path(__file__).with_name("live-counts.json").read_text())
for row in queries:
 q=words(row['phrase'])
 ids=[key for key,tokens in index if q and q<=tokens]
 row['token_hits']=len(ids)
 row['token_ids']=' '.join(ids)
 if row['phrase'] in live:
  row['site_count']=str(live[row['phrase']])
  row['site_evidence']='result count only'
 else:row['site_evidence']='pending' if row['site_count']=='unrun' else 'previous search'
save('coverage',queries)
save('pending',[dict(phrase=r['phrase'],group=r['group'],local_count=r['token_hits']) for r in queries if r['site_count']=='unrun'])
print('Queries',len(queries),'listings',len(items),'local hits',sum(bool(q['token_hits']) for q in queries),'pending on site',sum(q['site_count']=='unrun' for q in queries),flush=True)
members=read('members')
fits=json.loads((src/'fits.json').read_text())
screen={r['key']:r for r in json.loads((src/'screen.json').read_text())}
roles=json.load(open('motion/mixamo.json'))
assign={}
for role,(number,key,*_) in roles.items():
 chosen=next(i for i in fits if i['key']==key or i['key'].split('/')[0]==key)
 assign.setdefault(chosen['fingerprint'],[]).append(role)
clips=[];starts=[];ends=[];reasons=[];poses=set()
for row in sorted(members,key=lambda r:r['clip']):
 if row['primary']!='yes': continue
 file=src/'fitted'/(row['sha256']+'.json')
 data=json.loads(file.read_text());meta=data['meta'];frames=data['rows']
 assert meta['fingerprint']==row['pose_fingerprint'] and meta['fingerprint'] not in poses
 poses.add(meta['fingerprint'])
 test=screen[row['take']]
 q=np.array([f['rot']for f in frames])
 r=np.array([f['root'] for f in frames])
 assert q.shape==(test['frames'],22,4) and len(q)==meta['frames']+1
 assert abs(meta['length']*30-meta['frames'])<.001 and np.isfinite(q).all() and np.isfinite(r).all()
 # Normalized local rotations, the authored hip height and unmodified XYZ travel.
 q/=np.linalg.norm(q,axis=2,keepdims=True)
 r[:,[0,2]]-=r[0,[0,2]]
 r[:,1]-=.89
 turns=lambda a,b:np.arccos(abs((a*b).sum(axis=-1)).clip(0,1))*2
 peak=turns(q[1:],q[:-1]).max();jump=np.linalg.norm(np.diff(r,axis=0),axis=1).max()
 reason=[]
 if not test['valid'] or len(test['tested'])<3:reason.append('rig')
 if len(q)<5 or turns(q,q[0]).max()<.04:reason.append('short or still')
 if peak>1.65 or jump>.65:reason.append('abrupt frame')
 if any(a['peak']>.32 for a in test['tested']):reason.append('head travel')
 # Store one file per performance. Fixed offsets and no global pose table.
 name=row['clip']
 raw=np.zeros((len(q),188),dtype=np.uint8)
 raw[:,:12]=r.astype('<f4').view('u1').reshape(-1,12)
 raw[:,12:]=np.round(q*30000).astype('<i2').view('u1').reshape(-1,176)
 raw.tofile(out/'takes'/(name+'.bin'))
 group=row['parent'].split('-1')[0].replace(' Pack','')
 family=group if 'Pack' in row['parent'] else 'Singles'
 for k,pattern in [('Athletics','Jog|Sprint|Jump|Slide|Vault|Roll|Idle To'),('Unarmed','Jab|Hook|Block|Hit|Takedown|^Idle$'),('Dining','Drink')]:
  if family=='Singles' and re.search(pattern,group):family=k
 title=re.sub(r'-[0-9]{6,}','',row['title'].rsplit('.',1)[0]).replace('_',' ')
 clips.append(dict(id=name,title=title,group=family,frames=len(q),length=meta['length'],roles=assign.get(meta['fingerprint'],[]),peak=round(float(peak),4),step=round(float(jump),4),reason=', '.join(reason)))
 starts.append((q[0],r[0,1],(r[1]-r[0])*30));ends.append((q[-1],r[-1,1],(r[-1]-r[-2])*30))
assert len(poses)==len(screen)
Q,Y,V=map(np.array,zip(*starts))
w=np.array([3,1,1,1,1,1]+[2,2,2,.3,1,1,1,.3]*2)
for i,(q,y,v) in enumerate(ends):
 angles=turns(q,Q);rms=np.sqrt(np.average(angles**2,axis=1,weights=w))
 dy=abs(Y-y);dv=np.linalg.norm(V-v,axis=1)
 # Search every other passing take. Penalise cross-family matches and velocity breaks.
 cost=rms+.18*angles.max(axis=1)+dy*1.7+np.minimum(6,dv)*.072
 cost+=np.array([.54*(c['group']!=clips[i]['group'])+100*bool(c['reason']) for c in clips])
 cost[i]=999
 options=[]
 for j in cost.argsort():
  if cost[j]>10:break
  if rms[j]>.74 or dy[j]>.28 or angles[j].max()>2.25 or dv[j]>5.4:continue
  options.append(dict(id=clips[j]['id'],rms=round(float(rms[j]),3),dy=round(float(dy[j]),3),dv=round(float(dv[j]),2)))
  if len(options)==3:break
 clips[i]['links']=options
 if not options and not clips[i]['reason']:clips[i]['reason']='no close exit'
print('Takes',len(clips),Counter(c['reason'] or 'blend candidate' for c in clips),'mapped roles',sum(len(c['roles']) for c in clips))
(out/'index.json').write_text(json.dumps(clips,separators=(',',':')))

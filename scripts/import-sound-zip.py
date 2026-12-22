"""Import private shoe contacts. Only selected MP3s are decoded. Requires ffmpeg and numpy."""
from pathlib import Path
import subprocess,zipfile,re,sys,hashlib,json,io,csv,wave
import numpy as np
folder=Path(__file__).resolve().parents[1]/'public/kalagun/contacts'
folder.mkdir(exist_ok=True)
z=zipfile.ZipFile(sys.argv[1])
files=sorted(n for n in z.namelist() if n.lower().endswith(".mp3"))
bank={}
for n in files:
 key=re.sub(r' \(\d+\)$','',Path(n).stem)
 if key in bank:raise ValueError(key)
 bank[key]=n
pairs={'tile':"Foot Tile",'grass':"Foot Grass",'grit':"Foot Dirt",'board':"Foot Wood",'sand':"Foot Sand",'soft':'Footstep Soft','metal':'Foot Metal','stone':'Footstep','mud':'Footstep Dirt'}
def clip(n):
 data=z.read(bank[n])
 b=subprocess.check_output(['ffmpeg','-loglevel','error','-i','pipe:0','-ac','1','-ar','24000','-f','f32le','pipe:1'],input=data)
 x=np.frombuffer(b,dtype='<f').astype(float)
 x-=x.mean()
 m=np.max(abs(x))
 assert m>.001
 i=np.nonzero(abs(x)>.046*m)[0]
 x=x[max(0,i[0]-160):min(i[-1]+1250,i[0]+11920)]
 x[:48]*=np.linspace(0,1,48);x[-435:]*=np.linspace(1,0,435)
 return x/m
manifest={}
water=clip("Water Splash")
def save(key,sig,source):
 # Align first transients. Limit peak and match the short-window body of each take.
 y=np.tanh(sig*min(1.46,.133/np.sqrt((sig[:4750]**2).mean())))*.93
 with wave.open(str(folder/(key+'.wav')),'wb') as f:
  f.setparams((1,2,24000,0,'NONE',''));f.writeframes(np.round(32767*y).astype('<i2').tobytes())
 manifest[key]=[bank[n] for n in source]
for ground,label in pairs.items():
 for i in range(2):
  name=label+' '+str(i+1)
  x=clip(name)
  save(ground+str(i),x,[name])
  if ground=='mud':
   y=np.zeros(max(len(x),len(water)+310));y[:len(x)]=x*.8;y[310:]+=.61*water
   save("wet"+str(i),y,[name,'Water Splash'])
used=set(sum(manifest.values(),[]))
(folder/'takes.json').write_text(json.dumps(manifest,indent=2))
with (folder/'library.csv').open('w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Source','Status','SHA-256'])
 for n in files:w.writerow([n,'in use' if n in used else 'reserved',hashlib.sha256(z.read(n)).hexdigest()])
print(len(used),'used',len(files)-len(used),'reserved')

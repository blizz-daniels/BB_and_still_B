"""Offline ground irradiance for the playable 144 x 128 m area. Requires numpy and Pillow."""
from pathlib import Path
import json,re
import numpy as np
from PIL import Image,ImageFilter
root=Path(__file__).resolve().parents[1]
street=(root/'src/gameplay/kalagun/street.ts').read_text()
def rows(name):
    return json.loads(re.sub(r',\s*]',']',street.split('export const '+name+' = ')[1].split(' as const')[0]))
z,x=np.mgrid[0:512,0:576].astype(np.float32)
x=x/4+201
z=z/4+332
height=np.zeros_like(x)
for i,(a,b,_) in enumerate(rows('terraces')):
    height[(abs(x-a)<5)&(abs(z-b)<3.7)]=6.5 if i%3==1 else 3.6
for a,b,w,d,h in [(242,370,6,4.3,6),(225,414,5.4,4,4),(258,436,5,4,3),(318,353,5,2,3)]:
    height[(abs(x-a)<w)&(abs(z-b)<d)]=h
for a,b in rows('palms'):
    height[(x-a)**2+(z-b)**2<.31]=5
# Trace horizon angles into the local height field. Integrate the blocked solid
# angle and first-hit diffuse return from earth-coloured walls separately.
occ=np.zeros_like(x)
bounce=occ.copy()
for theta in np.arange(32)*np.pi/16:
    slope=np.zeros_like(x)
    hit=np.zeros_like(x)
    for step in (1,2,3,4,6,8,10,13,16,21,26,32,40,48):
        ray=np.roll(height,(round(step*np.sin(theta)),round(step*np.cos(theta))),(0,1))
        higher=ray*4/step
        hit=np.where((hit==0)&(higher>0),np.exp(-step/15),hit)
        slope=np.maximum(slope,higher*(1-step/50))
    occ+=slope**2/(1+slope**2)/32
    bounce+=hit/32
light=1-occ*.64
rgb=np.stack([light+.32*bounce,light+.18*bounce,light+.06*bounce],axis=-1)
Image.fromarray((rgb.clip(0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.8)).save(root/'public/kalagun/irradiance.webp',lossless=True)

"""Original stereo score and foley for the Kalagun films. Python, numpy and scipy."""
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
out=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
sr=44100
rng=np.random.default_rng(465)
def clock(length):return np.arange(int(length*sr))/sr
def mix(time,data,volume=.2,pan=0):
    start=round(time*sr)
    if start>=len(song):return
    dst=song[start:start+len(data),:]
    for chan,weight in enumerate((1-pan,1+pan)):
        dst[:,chan]+=volume*weight**.5*data[:len(dst)]
def noise(t,lo,hi):
    return signal.sosfilt(signal.butter(2,[lo,hi],'bandpass',fs=sr,output='sos'),rng.normal(size=t.shape))
def sound(at,freq,kind,amp,pos=0,length=.65):
    t=clock(length)
    f=2*np.pi*freq*t
    if kind=='pick':
        x=sum((np.sin(f*i*(1+i**2*.000029)+.013*np.sin(t*31))*np.exp(-t*(5.2+i*1.38))*np.sin(i*1.32)/i**.84) for i in range(1,10))
        x+=.096*noise(t,1300,4000)*np.exp(-t*55)
    elif kind=='bass':
        x=(np.sin(f+.56*np.sin(f)*np.exp(-t*8))+.19*np.sin(f*2)+.16*np.sin(f*3))*np.exp(-t*4.6)
    elif kind=='key':
        x=(np.sin(f+.4*np.sin(f*2)*np.exp(-t*5))+.19*np.sin(2.003*f))*np.exp(-2.7*t)
    elif kind=='rim':
        x=(np.sin(f+.12*np.sin(4.7*f))+.36*np.sin(1.425*f)+noise(t,850,7000)*.64)*np.exp(-t*36)
    elif kind=='drum':
        x=(np.sin(f+1.98*(1-np.exp(-t*58)))+.35*np.sin(1.6*f+1.01)+.3*noise(t,400,2500))*np.exp(-t*16)
    elif kind=='kick':
        x=(np.sin(f+7*(1-np.exp(-t*46)))+.12*noise(t,200,4000))*np.exp(-t*12)
    elif kind=='bell':
        x=(np.sin(f)+.54*np.sin(f*1.487)+.38*np.sin(f*2.15))*np.exp(-t*19)
    else:
        x=noise(t,4900,13000)*np.exp(-t*33)
    x*=np.minimum(1,t*450)*np.minimum(1,(length-t)*68)
    mix(at,x,amp,pos)
    if kind in ('key','pick'):
        mix(at+.185,x,amp*.138,-pos)
        mix(at+.365,x,amp*.061,pos)
def key(at,m,kind,amp,pos=0,length=.65):
    sound(at,440*2**((m-69)/12),kind,amp,pos,length)
def motor(start,duration,volume):
    t=clock(duration)
    ph=2*np.pi*np.cumsum(63+19*t/duration+3*np.sin(t*3.7))/sr
    w=np.sin(np.pi*t/duration)**2
    x=.38*noise(t,120,3800)+.72*np.sin(ph)+.41*np.sin(ph*2)+.21*np.sin(ph*2.97)+.23*np.sin(ph*5)
    mix(start,w*x,volume)
def horn(at):
    t=clock(.29)
    mix(at,(np.sin(2*np.pi*t*347)+np.sin(2*np.pi*t*421)+.28*np.sin(2*np.pi*t*689))*np.sin(t*np.pi/.29)**.42,.031,.24)
def steps(start,end,interval,kind):
    for i,at in enumerate(np.arange(start,end,interval)):
        rate,sample=wavfile.read(root/f'public/kalagun/{kind}-{1+i%3}.wav')
        sample=signal.resample(sample.astype(float)/32768,round(len(sample)*sr/rate))
        mix(at,sample,.29,(-1)**i*.17)
chords=[(38,[54,57,61,64],[69,74,73,69,66,62]),(35,[54,57,62,66],[71,69,66,64,66,69]),
        (31,[55,59,62,66],[67,71,74,76,74,71]),(33,[52,57,59,62],[69,64,66,69,71,73])]
for game in (False,True):
    duration=643/15 if game else 30
    song=np.zeros((round(sr*duration),2))
    beat=60/(112 if game else 120)
    for bar in range(22):
        start=bar*4*beat
        if start>=duration-.7:break
        bass,chord,line=chords[bar%4]
        if bar==14 and not game:
            bass,chord,line=chords[0]
            key(start,38,'bass',.29)
            for j,m in enumerate(chord+[69,74]):key(start+j*.032,m,'key',.093,.12,1.35)
            key(start+.47,81,'pick',.118,-.29,1)
            break
        def pos(step):return start+(step/4+(.027 if step%2 else 0))*beat+rng.uniform(.001,.009)
        for step in [0,3,6,10,12,14]:
            m=chord[(step//3+bar)%4]+(12 if step%3==0 else 0)
            key(pos(step),m,'pick',.095,.46,.33)
        for step in [0,6,11]:
            for j,m in enumerate(chord):
                key(pos(step)+j*.008,m,'key',.046,-.29,.64)
        if not game or bar%4 in (0,2):
            for j,step in enumerate(([0,3,6,7,10,14] if bar%2==0 else [2,4,7,10,12,15])):
                if bar%4==3 and j in (4,5):continue
                key(pos(step),line[j],'pick',.167*(.82 if j==3 else 1),-.25)
        if bar==0:continue
        for step,m in zip([0,5,7,10,14],[bass,bass+7,bass+12,bass+7,bass+12]):
            key(pos(step),m,'bass',.208 if step in (0,10) else .154,0,.49 if step==0 else .285)
        for step in range(16):
            sound(pos(step),0,'shake',(.052 if step%4==2 else .021)*rng.uniform(.78,1.19),.29,.12)
        for step in [0,6,10]:
            sound(pos(step),50,'kick',.241 if step==0 else .168,0,.35)
        for step in [4,12]:sound(pos(step),447,'rim',.099,-.26,.18)
        for step in [1,3,7,9,14,15]:
            sound(pos(step),[165,234,179,235][step%4],'drum',.076 if step%2 else .041,-.45,.26)
        if bar%4 in (2,3):
            for step in [0,3,6,10,12]:sound(pos(step),795 if step%3 else 1012,'bell',.034,.51,.25)
    if game:
        song*=.52
        steps(2.15,2.9,.37,"stone");steps(3.81,6,.36,"stone");steps(7.21,8.34,.38,"stone")
        steps(9.1,14.95,.258,"grass");steps(16.49,17.56,.39,"stone")
        steps(22.25,24.98,.28,"grass");steps(28.04,29.27,.37,"grass")
        steps(38.72,39.6,.38,"stone")
        motor(11,4,.072);motor(28.75,10,.143);horn(31.43)
        for p in (2.89,6.35,15.3):
            sound(p,113,'drum',.12);sound(p+.41,83,'drum',.15)
        for p in (18.82,20.21,21.3,29.98,41.1):
            key(p,79,'key',.063);key(p+.09,86,'key',.045)
    else:
        motor(.02,3.7,.085);motor(14.67,3.77,.148);horn(15.26);horn(15.62)
        motor(20.45,3.87,.094);motor(23.65,3.8,.15)
        steps(8.98,11.95,.47,'stone')
    for side in (-.67,.67):
        mix(0,noise(clock(duration),120,700),.018,side)
    for delay,level in ((.041,.096),(.073,.052),(.089,.035)):
        n=round(delay*sr)
        song[n:]+=level*song[:-n,::-1]
    t=np.arange(len(song))/sr
    v=np.minimum(1,(duration-t)/1.18)*np.minimum(1,t/.19)
    song=np.tanh(song*(1.56 if not game else 1.85))*v[:,None]
    print(game,np.max(abs(song)),np.mean(song**2)**.5)
    wavfile.write(out/('street.wav' if game else 'city.wav'),sr,(song*31200).astype('int16'))

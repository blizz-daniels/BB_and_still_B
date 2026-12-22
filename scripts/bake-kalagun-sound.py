"""Optional offline mix. Supply the original inputs listed in CC0.sha256 and install NumPy, SciPy and ffmpeg."""
from pathlib import Path
import hashlib, subprocess
from scipy.io.wavfile import write
from scipy import signal
import numpy as np
R=24000
root=Path(__file__).resolve().parent
raw=root/'sound-source'
out=root.parent/'public/kalagun/audio'
out.mkdir(parents=True, exist_ok=True)
rng=np.random.default_rng(325715)
sin=np.sin
tau=np.pi*2
for record in (raw/'CC0.sha256').read_text().splitlines():
    digest, path=record.split('  ')
    assert hashlib.sha256((raw/Path(path).name).read_bytes()).hexdigest()==digest
def decode(file):
    data=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-ac','1','-ar',str(R),'-f','f32le','-'])
    return np.frombuffer(data,dtype='<f').astype(float)
def norm(x):
    return x/max(1e-6,abs(x).max())
def hp(x,f):
    return signal.sosfilt(signal.butter(2,f,'high',fs=R,output='sos'),x)
def lp(x,f):
    return signal.sosfilt(signal.butter(2,f,fs=R,output='sos'),x)
def peak(x,f,q):
    return signal.lfilter(*signal.iirpeak(f,q,fs=R),x)
def save(name,x,loop=0):
    x=hp(x,26)
    if loop:
        n=int(loop*R)
        w=np.linspace(0,1,n)
        x[:n]=x[-n:]*(1-w)+x[:n]*w
        x=x[:-n]
    else:
        x[:28]*=np.linspace(0,1,28)
        x[-240:]*=np.linspace(1,0,240)
    write(out/(name+'.wav'),R,np.round(norm(x)*27750).astype('<i2'))
def tap(name):
    x=decode(raw/(name+'.ogg'))
    return norm(x[max(0,np.argmax(abs(x)>abs(x).max()*.065)-150):])
def mix(*items):
    y=np.zeros(max(len(x)+round(offset*R) for offset,x in items))
    for offset,x in items:
        i=round(offset*R)
        y[i:i+len(x)]+=x
    return y
# Add a shoe body, then toe, loose surface and short early reflections.
for i in range(3):
    tyre=norm(decode(out.parent/f'stone-{i+1}.wav'))
    dirt=norm(decode(out.parent/f'grass-{i+1}.wav'))
    concrete=tap(f'footstep_concrete_00{i}')
    wood=tap(f'footstep_wood_00{i}')
    grass=tap(f'footstep_grass_00{i}')
    wet=tap(f'sfx100v2_footstep_wet_0{i+1}')
    mud=tap(f'mud_0{i+1}')
    grit=tap(f'step-gravel-{i+1}')
    save(f'tile{i}',mix((0,concrete),(.035,.54*tyre),(.073,.16*concrete),(.129,.07*concrete)))
    save(f'board{i}',mix((0,wood),(.018,.35*lp(tyre,420)),(.046,.22*wood)))
    save(f'stone{i}',mix((0,tyre),(.021,.52*lp(concrete,2100))))
    save(f'grass{i}',mix((0,dirt),(.018,.63*grass)))
    save(f'grit{i}',mix((0,.75*tyre),(.009,grit),(.058,.51*dirt)))
    save(f'wet{i}',mix((0,.62*tyre),(.008,wet),(.054,.16*hp(mud,1500))))
    save(f'mud{i}',mix((0,.62*dirt),(.013,mud),(.05,.28*wet)))
metal=tap('impactMetal_heavy_000')
wood=tap('impactWood_heavy_000')
latch=tap('metalLatch')
click=tap('metalClick')
save('open',mix((0,.38*click),(.033,tap('doorOpen_1'))))
save('close',mix((0,tap('doorClose_1')),(.014,.4*latch)))
save('gate',mix((0,latch),(.12,.55*tap('impactMetal_light_000')),(.17,.41*metal)))
save('shift',mix((0,.88*lp(wood,920)),(.042,.43*latch)))
save('cloth',tap('cloth1'))
save('shop',mix((0,.65*click),(.085,tap('metalPot1'))))
save('land',mix((0,wood),(.045,.6*lp(wood,500)),(.09,.38*tyre)))
save('splash',mix((0,wet),(.05,tap('sfx100v2_footstep_wet_01')),(.12,.45*mud)))
save('bump',mix((0,lp(wood,620)),(.087,.49*lp(metal,880))))
t=np.arange(R)/R
save('crash',mix((0,metal),(.048,.8*wood),(.12,.6*latch),(.18,.44*metal),
                 (0,2.4*lp(rng.normal(size=len(t)),630)*np.exp(-10*t))))
# Periodic pulse trains. Every two crank revolutions alternate four-cylinder
# combustion weights. The extra cycles cover filter settling and the loop splice.
def motor(name,rpm,n,load,weights):
    duration=120/rpm
    passes=round(2/duration)
    t=np.arange(round(R*duration*(passes+1)))/R
    impulses=np.zeros(len(t))
    for j in range((passes+1)*n):
        ix=round(duration*j*R/n+rng.normal()*2)
        if 0<=ix<len(t): impulses[ix]=weights[j%n]*rng.uniform(.9,1.08)
    hiss=rng.normal(size=len(t))
    phase=t*tau/duration*n
    grit=hp(lp(hiss,3700),430)*(.58+.3*sin(phase)+.12*sin(2*phase+.5))
    pipe=norm(lp(hp(impulses,36),350+load*600))
    body=norm(peak(impulses,102+34*load,2.5)+.62*peak(impulses,215+load*64,3))
    firing=norm(peak(impulses,390+load*100,2)+peak(impulses,860,3)*.48)
    mixdown=pipe*.44+body*.68+firing*(.12+.18*load)+grit*(.062+.072*load)
    save(name,np.tanh(1.5*mixdown),duration)
for name,rpm,load in [('idle',900,.08),('pull',1800,.35),('mid',3300,.69),('high',5400,1)]:
    motor(name,rpm,4,load,[1,.68,.84,.55])
motor('bus',1200,6,.44,[1,.51,.78,.72,.87,.45])
motor('gen',3000,1,.22,[1])
t=np.arange(int(R*2.25))/R
x=rng.normal(size=len(t))
save('roll',lp(x,920)+.11*lp(x,4000)+lp(x,190)*1.3,.25)
save('skid',peak(x,1240,3)+.25*hp(x,1400)+.34*sin(tau*913*t+2*sin(52*t)+.8*sin(213*t)),.25)
save('air',hp(lp(x,3100),190),.25)
t=np.arange(int(.81*R))/R
f=9+7*t+20*np.maximum(0,t-.45)*6
phase=np.cumsum(f)*tau/R
y=sum(np.sin(phase*k)/k**.48 for k in range(2,16))
save('start',mix((.002,.36*latch),(.036,.19*np.tanh(y)*(.8+sin(phase)*.38)*np.clip((.76-t)*10,0,1)),
                  (0,.8*lp(x[:len(t)],1270)*np.exp(-3*t))))
save('stop',mix((0,lp(wood,540)),(.09,.65*lp(metal,890)),(.2,.42*lp(wood,320))))
save('city',lp(decode(raw/'city_16.ogg'),4600),.55)
# Interleaved cricket calls and short bird phrases for dawn/dusk transitions.
for day in [True,False]:
    t=np.arange(12*R)/R
    y=lp(rng.normal(size=len(t)),1250)*.22
    for pos in ([1.51,6.91,10.1] if day else np.arange(.43,11.3,.69)):
        for k in range(3 if day else 6):
            tt=t-pos-k*(.157 if day else .045)
            w=.091 if day else .018
            env=np.sin(np.pi*np.clip(tt/w,0,1))**2
            freq=(2450-230*k if day else 4380)+rng.normal()*60
            y+=.69*env*sin(tau*tt*(freq+tt*(4900 if day else 140)))
    save('birds' if day else 'night',y,.38)
# Paired diaphragm horns, switch detent and compact car door.
t=np.arange(int(R*.53))/R
env=np.clip((t-.018)*68,0,1)*np.exp(-np.maximum(t-.324,0)*33)
horn=np.zeros_like(t)
for f in [408,493]:
    phase=tau*f*(t+.00045*np.exp(-65*t))
    horn+=sum(sin(phase*k+.52*k*k)/k**.95 for k in range(1,10))
save('horn',env*np.tanh(.7*horn)+.027*hp(rng.normal(size=len(t)),1200)*env)
save('switch',mix((0,click[:3600]),(.023,.5*latch[:2700])))
save('cash',mix((0,tap('cloth1')),(.13,click),(.19,.59*tap('impactMetal_light_000'))))
save('car-door',mix((0,.7*latch),(.24,.56*lp(tap('doorClose_1'),860)),(.25,.88*lp(metal,570)),(.29,.23*click)))

"""Render stereo engine, road and mechanical sounds from a drive-review trace.

Usage: python scripts/drive-audio.py <trace.json> <output.wav> (NumPy and SciPy).
The game uses a real-time Web Audio mixer. Here the time base is the frame clock.
"""
from pathlib import Path
import json
import sys
import numpy as np
from scipy import signal, ndimage
from scipy.io.wavfile import write

trace = json.loads(Path(sys.argv[1]).read_text())
rng = np.random.default_rng(82731)
rate = 48000
fps = 20
time = np.arange(len(trace) * (rate // fps)) / rate
tau = 2 * np.pi

def smooth(v, seconds=.02):
    return ndimage.uniform_filter1d(v, int(rate * seconds))

def curve(key, seconds=.02):
    values = [(key(p) if callable(key) else p[key]) for p in trace]
    return smooth(np.interp(time * fps, np.arange(len(trace)), values), seconds)

def noise(lo, hi):
    band = signal.butter(2, [lo, hi], btype="band", fs=rate, output="sos")
    sound = signal.sosfilt(band, rng.normal(size=len(time)))
    return sound / sound.std()

rpm = curve("rpm", .046)
shift = curve(lambda p: float(p["shift"] > 0), .042)
v = curve("v") / 75
power = curve("th", .06)
braking = curve("brake", .14) / 14500
travel = np.clip(v * 4, 0, 1)
slip = np.clip((curve("slip", .12)-.22) / 1.15, 0, 1) * travel
shock = np.minimum(1, np.maximum(0, curve("shock")-.32) / 3)
spray = curve(lambda p: float("wet" in p["surface"]), .13)
rough = curve(lambda p: float("broken" in p["surface"]), .1)
onboard = curve(lambda p: float(p["shot"] == 3), .2)
idle = np.clip((1700-rpm)/750, 0, 1)
phase = tau * np.cumsum(rpm / 60 * (1+.002*noise(2, 26)+.017*idle*noise(1, 11))) / rate
thrum = .76*np.sin(phase) + .42*np.sin(phase*1.5+.4) + np.sin(phase*2+.2)
combustion = sum(np.sin(phase*k+.17*k*k) * (2/k)**1.25 for k in range(3, 16))
engine = np.tanh(.76*thrum + (.51+.34*power)*combustion + noise(35, 765)*(.22+.12*power))
load = (.134+.105*power+.033*v)*(1-.56*shift)
motor = load*engine + (.044+.045*power)*noise(53, 176)*(.68+.28*np.sin(phase*2))
tyres = .024*slip*np.sin(tau*np.cumsum(741+noise(3, 18)*28+154*slip)/rate)
chassis = (.139*shock + .055*shift)*noise(44, 142)
wind = np.clip(v, 0, 1)**1.5
mix = []
for side in [-1, 1]:
    road = (.013*v+.013*onboard+.021*rough)*noise(311, 1730)
    road += (.006+.019*v)*noise(88, 331) + (.002+.012*wind)*noise(209, 890)
    road += (.019*slip+.012*braking+.049*spray)*noise(1251, 5200)
    road += (.015*shock+.01*onboard)*noise(460, 2700)
    channel = motor + tyres + chassis + road
    # Reflections off the opposite facade, with slightly different arrival times.
    for lag, strength in [(.051+side*.009,.14),(.127-side*.026,.077)]:
        n = int(lag*rate)
        channel[n:] += strength*channel[:-n]
    fade = np.minimum(1, np.minimum(time/.14, (time[-1]-time)/.62))
    mix.append(.92*np.tanh(channel*1.65)*fade)
write(sys.argv[2], rate, (np.column_stack(mix)*32767).astype(np.int16))

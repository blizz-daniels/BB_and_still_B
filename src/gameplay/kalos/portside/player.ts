import type { Ride } from './ride';
import { createWorld } from './world';

const clock = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const distance = (m: number) => (m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.ceil(m) + ' m');
function motor() {
  const ctx = new AudioContext(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  gain.gain.value = 0;
  filter.frequency.value = 240;
  filter.connect(gain);
  gain.connect(ctx.destination);
  const motor = ctx.createOscillator();
  motor.type = 'sawtooth';
  motor.connect(filter);
  motor.start();
  const wind = ctx.createBufferSource(),
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const a = buffer.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  const noise = ctx.createGain();
  wind.buffer = buffer;
  wind.loop = true;
  wind.connect(noise);
  noise.connect(filter);
  wind.start();
  return {
    ctx,
    update(on: boolean, speed: number) {
      const now = ctx.currentTime;
      gain.gain.setTargetAtTime(on ? 0.064 : 0, now, 0.05);
      motor.frequency.setTargetAtTime(38 + speed * 3.4, now, 0.12);
      noise.gain.setTargetAtTime(speed * 0.26, now, 0.1);
      filter.frequency.setTargetAtTime(176 + speed * 24, now, 0.1);
    },
  };
}
export function mount(doc: Document, ride: Ride, exit?: () => void) {
  const { drive, duration, pose, stops, stopFor, total, pauseAt, chart } = ride;
  const win = doc.defaultView!;
  const byId = <E extends HTMLElement = HTMLElement>(id: string) => doc.getElementById(id) as E;
  let canvas = byId<HTMLCanvasElement>('world');
  const map = byId<HTMLCanvasElement>('mapview'),
    mini = byId<HTMLCanvasElement>('radar');
  const seek = byId<HTMLInputElement>('seek'),
    cam = byId<HTMLSelectElement>('camera'),
    rate = byId<HTMLSelectElement>('rate');
  let t = 0,
    playing = true,
    previous = 0,
    dirty = true,
    raf = 0,
    lastHud = -1000,
    quality = 1,
    slow = 0;
  let world: ReturnType<typeof createWorld> | undefined, audio: ReturnType<typeof motor> | undefined;
  let sound = false,
    view = 'film',
    beforeMap = 'film',
    notice = 0,
    ready = false;
  function message(s: string) {
    const n = byId('notice');
    n.hidden = false;
    n.textContent = s;
    win.clearTimeout(notice);
    notice = win.setTimeout(() => (n.hidden = true), 3500);
  }
  function volume() {
    audio?.update(sound && playing && !doc.hidden, drive(t).v);
  }
  function play(next: boolean) {
    playing = next;
    if (t >= duration && next) t = 0;
    byId('playIcon').setAttribute('href', next ? '#stop' : '#start');
    byId('play').setAttribute('aria-label', next ? 'Pause' : 'Play');
    previous = 0;
    dirty = true;
    volume();
  }
  function jump(at: number, resume = playing) {
    t = Math.min(duration, Math.max(0, at));
    play(resume && t < duration);
  }
  function camera(name: string) {
    view = name;
    cam.value = name;
    byId('cameraName').textContent = cam.selectedOptions[0]!.text;
    const flat = view === 'map' || view === 'route';
    if (!flat) beforeMap = view;
    map.hidden = !flat;
    canvas.hidden = flat;
    dirty = true;
  }
  function toggleMap() {
    camera(
      world ? (view === 'map' || view === 'route' ? beforeMap : 'route') : view === 'map' ? 'route' : 'map',
    );
  }
  const lite = doc.createElement('option');
  lite.value = 'light3d';
  lite.textContent = 'Use Light 3D';
  if (ride.softwareRenderer) cam.append(lite);
  // A canvas that has acquired WebGL cannot switch to a 2D drawing context.
  // Replace just the drawing surface, retaining time, controls and camera.
  function switchRenderer(light: boolean) {
    const previousCanvas = canvas;
    previousCanvas.removeEventListener('webglcontextlost', lost);
    canvas = previousCanvas.cloneNode(false) as HTMLCanvasElement;
    canvas.width = 300;
    canvas.height = 150;
    previousCanvas.replaceWith(canvas);
    try {
      world?.dispose();
    } catch (e) {
      console.warn(e);
    }
    world = undefined;
    previousCanvas.width = previousCanvas.height = 1;
    previous = 0;
    quality = 1;
    slow = 0;
    try {
      canvas.dataset.renderer = light ? 'software' : 'webgl';
      if (!light) canvas.addEventListener('webglcontextlost', lost);
      world = createWorld(canvas, ride, light);
      for (const option of cam.options) option.disabled = false;
      lite.textContent = light ? 'Retry WebGL 3D' : 'Use Light 3D';
      camera(beforeMap);
      message(light ? 'Light 3D active' : 'WebGL 3D active');
    } catch (error) {
      console.warn(error);
      fallback();
    }
  }
  function fallback() {
    if (ride.softwareRenderer && canvas.dataset.renderer !== 'software') {
      switchRenderer(true);
      return;
    }
    world?.dispose();
    world = undefined;
    for (const option of cam.options) option.disabled = !['map', 'route'].includes(option.value);
    if (ride.softwareRenderer) {
      lite.disabled = false;
      lite.textContent = 'Retry 3D';
    }
    camera('map');
    message('3D unavailable here. Showing the overhead drive.');
  }
  if (exit) {
    byId('exit').hidden = false;
    byId('exit').onclick = exit;
  }
  seek.max = String(duration);
  byId('duration').textContent = clock(duration);
  byId('summary').textContent = distance(total) + '  •  ' + clock(duration) + '  •  ' + ride.destination;
  const skip = doc.getElementById('skipCity');
  if (skip) skip.onclick = () => jump(stops.find((p) => p.name === 'Eastern Ring')!.at, true);
  const strip = byId('stops');
  function pageStops(dir: number) {
    strip.scrollBy({ left: dir * strip.clientWidth * 0.76, behavior: 'smooth' });
  }
  byId('prevStops').onclick = () => pageStops(-1);
  byId('nextStops').onclick = () => pageStops(1);
  function arrows() {
    const end = strip.scrollWidth - strip.clientWidth;
    byId('prevStops').hidden = byId('nextStops').hidden = end < 2;
    byId<HTMLButtonElement>('prevStops').disabled = strip.scrollLeft <= 1;
    byId<HTMLButtonElement>('nextStops').disabled = strip.scrollLeft >= end - 2;
  }
  strip.onscroll = arrows;
  const buttons = stops.map((stop, i) => {
    const button = doc.createElement('button'),
      num = doc.createElement('b');
    num.textContent = String(i + 1).padStart(2, '0');
    button.append(num, stop.name);
    button.title = clock(stop.at) + '  ·  ' + stop.name;
    button.onclick = () => jump(stop.at, true);
    byId('stops').append(button);
    const marker = doc.createElement('i');
    marker.style.left = (stop.at / duration) * 100 + '%';
    byId('rail').append(marker);
    return button;
  });
  arrows();
  let active = -1;
  function hud(s: number, v: number) {
    if (skip) skip.hidden = t > 15;
    byId('district').textContent = ride.districtName(s) + '  ·  ' + ride.label(s);
    const stop = stopFor(s);
    byId('place').textContent = t >= pauseAt && t < pauseAt + 6 ? ride.pauseName : stop.name;
    byId('speed').textContent = String(Math.round(v * 3.6));
    byId('left').textContent = t >= duration ? 'Arrived' : distance(total - s) + ' left';
    byId('time').textContent = clock(t);
    seek.value = String(t);
    seek.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(duration) + ', ' + stop.name);
    byId('played').style.width = (100 * t) / duration + '%';
    byId('finish').hidden = t < duration;
    const i = stops.indexOf(stop);
    if (i !== active) {
      active = i;
      buttons.forEach((b, j) => b.classList.toggle('current', i === j));
      const item = buttons[i]!,
        nav = strip;
      if (
        item.offsetLeft - nav.scrollLeft + item.offsetWidth > nav.clientWidth ||
        item.offsetLeft < nav.scrollLeft + 30
      )
        nav.scrollLeft = item.offsetLeft - nav.clientWidth * 0.35;
    }
    chart(mini, s, 'mini');
    canvas.dataset.seconds = String(t);
    canvas.dataset.meters = String(s);
    canvas.dataset.location = JSON.stringify(pose(s));
    canvas.dataset.district = ride.districtName(s);
    volume();
  }
  function tick(now: number) {
    const elapsed = previous ? (now - previous) * 0.001 : 0;
    previous = now;
    if (!doc.hidden && (dirty || playing)) {
      if (playing) {
        t = Math.min(duration, t + Math.min(0.5, elapsed) * Number(rate.value));
        if (t >= duration) play(false);
      }
      if (elapsed > 0.052 && elapsed < 1 && !dirty && !canvas.hidden && ++slow > 24) {
        quality = Math.max(0.57, quality * 0.85);
        slow = 0;
      }
      const { s, v } = drive(t);
      if (world && !canvas.hidden)
        try {
          world.frame(t, view, quality);
        } catch (error) {
          console.error(error);
          fallback();
          // A paused seek still needs its first frame on the new surface.
          previous = 0;
          raf = win.requestAnimationFrame(tick);
          return;
        }
      if (!map.hidden) chart(map, s, view === 'map' ? 'map' : 'route');
      if (dirty || now - lastHud > 65) {
        hud(s, v);
        lastHud = now;
      }
      if (!ready) {
        byId('loading').hidden = true;
        ready = true;
        previous = 0;
      }
      dirty = false;
    }
    raf = win.requestAnimationFrame(tick);
  }
  byId('play').onclick = () => play(!playing);
  byId('rewind').onclick = byId('replay').onclick = () => jump(0, true);
  seek.oninput = () => jump(duration - Number(seek.value) < 0.05 ? duration : Number(seek.value));
  cam.onchange = () => {
    if (cam.value === lite.value) switchRenderer(canvas.dataset.renderer !== 'software');
    else camera(cam.value);
  };
  rate.onchange = () => (byId('rateName').textContent = rate.selectedOptions[0]!.text);
  byId('mini').onclick = toggleMap;
  byId('sound').onclick = async () => {
    try {
      audio ??= motor();
      await audio.ctx.resume();
      sound = !sound;
      byId('sound').setAttribute('aria-pressed', String(sound));
      byId('speaker').setAttribute('href', sound ? '#on' : '#off');
      volume();
    } catch {
      message('Engine sound unavailable in this browser.');
    }
  };
  byId('expand').onclick = async () => {
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen();
      else await doc.documentElement.requestFullscreen();
    } catch {
      message('Full screen unavailable in this browser.');
    }
  };
  function key(e: KeyboardEvent) {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    if ((e.target === cam || e.target === rate) && !['c', 'm', 'Escape'].includes(e.key)) return;
    switch (e.key.toLowerCase()) {
      case ' ':
        e.preventDefault();
        play(!playing);
        break;
      case 'arrowright':
        e.preventDefault();
        jump(t + 10);
        break;
      case 'arrowleft':
        e.preventDefault();
        jump(t - 10);
        break;
      case 'm':
        toggleMap();
        break;
      case 'c':
        const next =
          cam.options[
            (cam.selectedIndex + 1) % (ride.softwareRenderer ? cam.options.length - 1 : cam.options.length)
          ]!;
        camera(next.disabled ? 'map' : next.value);
        break;
      case 'escape':
        if (!map.hidden && world) camera(beforeMap);
        else if (exit) exit();
        else play(false);
        break;
    }
  }
  const resize = () => {
      dirty = true;
      byId('prevStops').hidden = byId('nextStops').hidden = true;
      arrows();
    },
    visibility = () => {
      previous = 0;
      volume();
      dirty = true;
    };
  const lost = (e: Event) => {
    e.preventDefault();
    fallback();
  };
  win.addEventListener('keydown', key);
  win.addEventListener('resize', resize);
  doc.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('webglcontextlost', lost);
  raf = win.requestAnimationFrame(() => {
    try {
      canvas.dataset.renderer = 'webgl';
      world = createWorld(canvas, ride);
    } catch (e) {
      console.warn(e);
      fallback();
    }
    raf = win.requestAnimationFrame(tick);
  });
  return () => {
    win.cancelAnimationFrame(raf);
    win.clearTimeout(notice);
    win.removeEventListener('keydown', key);
    win.removeEventListener('resize', resize);
    doc.removeEventListener('visibilitychange', visibility);
    canvas.removeEventListener('webglcontextlost', lost);
    world?.dispose();
    void audio?.ctx.close();
  };
}

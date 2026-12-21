// Build a standalone offline proof sheet from the two unmodified capture sets.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [base, output] = process.argv.slice(2);
const data = {};
for (const name of ["road", "shop", "park", "garage"]) {
  data[name] = {};
  for (const time of [420, 720, 1050, 1180]) {
    data[name][time] = ["before", "after"].map(
      (phase) =>
        "data:image/jpeg;base64," +
        readFileSync(join(base, "matched-" + phase, name + "-" + time + ".jpg")).toString("base64"),
    );
  }
}
writeFileSync(
  output,
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Kings of Kala · Kalagun field review</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box} body{margin:0;color:#faf1d9;background:#0b211e;font:16px/1.5 system-ui,sans-serif}
main{width:min(1180px,94%);margin:auto;padding:4vh 0}header,nav,.caption{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.7rem}
h1{font:clamp(34px,5vw,62px)/1.1 Georgia,serif;margin:8px 0 24px;letter-spacing:-.04em}
b{font-size:.75rem;color:#ecbf72;letter-spacing:3px} p,.caption{color:#c3d3c9;font-size:.9rem}
button,select {font:inherit;background:#203d36;color:#fff1de;border:1px solid #537268;padding:.49em .86em;border-radius:4px}
button{cursor:pointer}button[aria-pressed=true]{background:#edc577;color:#19322d;border-color:#edc577}
nav{margin-bottom:16px} #times{display:flex;gap:6px;flex-wrap:wrap}
figure{margin:0;position:relative;overflow:hidden;border-radius:6px;--part:42%;aspect-ratio:16/9;box-shadow:0 10px 26px #06111144}
img{width:100%;position:absolute;inset:0}
#old{clip-path:inset(0 calc(100% - var(--part)) 0 0)}
#split{position:absolute;height:100%;top:0;left:var(--part);width:2px;background:#fce8b8}
#split:after{content:'↔';position:absolute;top:50%;left:0;transform:translate(-50%,-50%);background:#fff1cd;color:#133927;border-radius:50%;width:40px;text-align:center;line-height:40px;font-size:22px}
input{appearance:none;position:absolute;width:100%;height:100%;margin:0;inset:0;opacity:0;cursor:ew-resize}
figure:focus-within{outline:3px solid #f2bf6a}
input::-webkit-slider-thumb{appearance:none;width:2px;height:40px}
.caption{padding:.84rem 0;border-bottom:1px solid #42605a}
</style>
<main>
<header><b>KINGS OF KALA &nbsp; / &nbsp; FIELD REVIEW</b><p>Kalagun &nbsp; · &nbsp; WebGL 2 &nbsp; · &nbsp; Medium &nbsp; · &nbsp; 960 × 540</p></header>
<h1>One neighbourhood, four times of day</h1>
<nav><select aria-label="View" id="place"><option value="road">Road 8 crossing</option><option value="shop">Mommy Twins</option><option value="park">Motor park</option><option value="garage">Sodiq &amp; Sons</option></select>
<div id="times"><button data-time="420">07:00</button><button data-time="720">12:00</button><button data-time="1050">17:30</button><button data-time="1180">19:40</button></div></nav>
<figure id="scene"><img id="now" alt="Expanded Kalagun"><img id="old" alt="Before the street expansion"><div id="split"></div><input aria-label="Reveal the earlier version" type="range" value="42" id="drag"></figure>
<div class="caption"><span>Earlier build</span><span>Drag to compare</span><span>Street edition</span></div>
<p>Each pair uses the same camera position, direction and in-game time. The vehicles and people move during capture. Use the four locations to compare shade, street activity and lighting.</p>
</main>
<script>const shots=${JSON.stringify(data)};
const el=id=>document.getElementById(id);let stamp='1050';
function load(){const [a,b]=shots[el('place').value][stamp];el('old').src=a;el('now').src=b;for(const q of document.querySelectorAll('button'))q.setAttribute('aria-pressed',q.dataset.time===stamp)}
el('place').onchange=load;for(const btn of document.querySelectorAll('button'))btn.onclick=()=>{stamp=btn.dataset.time;load()};
el('drag').oninput=()=>el('scene').style.setProperty('--part',el('drag').value+'%');load();</script></html>`,
);

// Supply release and combo trace files from the two mounted West Island runs.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const found=new Set(), matches=new Map();
for (const path of process.argv.slice(2)) {
  const {id,trace,events,audio,route}=JSON.parse(readFileSync(path,"utf8"));
  const type=route??"combat";
  const key=id+"-"+type;
  assert(trace.every(a=>a.visible),key+" missing lead");
  found.add(key);
  let frames;
  if (route==="escape") {
    const escape=trace.filter(a=>a.stage==="Escape");
    const run=trace[escape.at(-1).i+1];
    assert.equal(escape.length,60);
    assert.equal(run.stage,"Free");
    assert(run.launch && run.copHead[1]<.85);
    assert(escape.some(a=>a.copTake==="Down" && a.copHead[1]<.26));
    assert(escape.some(a=>a.copTake==="RecoverForward"));
    assert(trace[run.i+10].lead[2]<run.lead[2]-.46);
    assert(trace.slice(run.i).every(a=>a.take!=="Idle"));
    assert(trace.slice(run.i).some(a=>a.take==="Dash"));
    assert(trace.at(-1).copHead[1]>1);
    assert(trace.at(-1).officer[2]<run.officer[2]-.6);
    assert.equal(audio.filter(a=>a.cue==="tumble").length,2);
    frames=[escape[0].i,run.i,trace.find(a=>a.i>run.i&&a.take==="Dash").i];
    console.log(key,"escape, release, sprint",frames,"visible",trace.length);
  } else {
    assert.deepEqual(events.map(a=>a.move),["Jab","Cross","Hook"]);
    assert.deepEqual(events.map(a=>a.delay),[.033,.043,.058]);
    assert.equal(new Set(events.map(a=>a.who)).size,1);
    const hits=audio.filter(a=>["jab","cross","heavy","guard"].includes(a.cue));
    assert.deepEqual(hits.map(a=>a.cue),["jab","cross","heavy"]);
    frames=events.map(a=>a.i);
    for(const [k,event] of events.entries()){
      const {i,delay}=event;
      assert(Math.abs(hits[k].time-i/60)<1e-6);
      assert.equal(trace[i].stop,delay);
      assert(trace[i].other);
      const speed=(trace[i+1].t-trace[i].t)/(trace[i].t-trace[i-1].t);
      assert(Math.abs(speed-.13)<.001);
      assert.equal(trace[i+Math.ceil(delay*60)].stop,0);
    }
    console.log(key,"jab, cross, hook",frames,"all sounds at contact");
  }
  if(matches.has(type))assert.deepEqual(frames,matches.get(type));
  matches.set(type,frames);
}
for(const id of ["charles","reggie"]) for(const route of ["combat","escape"]) assert(found.has(id+"-"+route));

// Replay output from the real West Island controller. No game state here.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const dir=process.argv[2]??"..";
const read=(id,shot)=>JSON.parse(readFileSync(dir+"/r-"+id+"-"+shot+"-film/trace.json","utf8"));
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
let previous;
for(const id of ["charles","reggie"]){
  const {trace,events,audio}=read(id,"impact");
  assert(trace.every(f=>f.visible));
  assert.deepEqual(events.map(e=>e.move),["Jab","Cross","Hook"]);
  assert(events.every(e=>e.who===events[0].who));
  const impact=audio.filter(e=>["jab","cross","heavy"].includes(e.cue));
  assert.deepEqual(impact.map(e=>e.cue),["jab","cross","heavy"]);
  const timing=events.map((event,k)=>{
    const f=trace[event.i];
    assert(f.other);
    const [a,b,c]=f.arms[k===1?1:0];
    const ratio=dist(a,c)/(dist(a,b)+dist(b,c));
    const separation=dist(c,f.face);
    console.log(id,event.move,"reach",ratio.toFixed(3),"wrist to head",separation.toFixed(3),"m");
    assert(ratio>.90 && ratio<.997);
    assert(separation<.21 && separation>.08);
    assert.equal(f.stop,[.033,.043,.058][k]);
    assert(Math.abs(impact[k].time-event.i/60)<.000001);
    return event.i;
  });
  const car=read(id,"daily-car").rows;
  const {rows:street,audio:cues}=read(id,"daily-test");
  for(const [rows,count] of [[car,204],[street,398]]){
    assert.equal(rows.length,count);
    for(const [index,row] of rows.entries()){
      assert.equal(row.i,index);
      assert(row.visible,id+" hidden at "+index);
      assert(row.pos.every(Number.isFinite));
    }
  }
  const seats=car.filter((r,i)=>!i||car[i-1].take!==r.take);
  assert.deepEqual(seats.map(a=>a.take),["Idle","OpenL","InL","ShutL","Driver","OutL","CloseL","Idle"]);
  assert(car.some(r=>r.turn>.5)&&car.some(r=>r.turn<-.5));
  const rim=Math.max(...car.slice(84,118).flatMap(r=>r.grip));
  console.log(id,"wheel grip max error",rim.toFixed(4),"m");
  assert(rim<.045);
  assert(!car.at(-1).driver&&car.at(-1).angle===0);
  const phases=street.filter(r=>r.shot==="call");
  assert(["PhoneIn","Call","PhoneOut"].every(l=>phases.some(r=>r.layer===l)));
  assert(phases.some(r=>r.phone && r.ear<.21));
  assert(street.some(r=>r.state==="handshake"&&r.hand<.19));
  const shop=street.filter(r=>r.shot==="shop");
  const cash=shop.find(r=>r.note);
  const bag=shop.find(r=>r.bag);
  assert(cash.i<bag.i);
  assert.equal(shop.at(-1).state,"carry");
  assert.equal(shop.at(-1).cash,920);
  const bus=street.filter(r=>r.shot==="danfo");
  const open=bus.find(r=>r.angle>.98);
  assert(open);
  assert(bus.every(r=>r.bus===undefined||r.cash===820));
  const latch=cues.filter(c=>c.cue==="car-door");
  assert.equal(latch.length,1);
  const shut=Math.round(latch[0].time*30);
  assert(street[shut-1].angle>0 && street[shut].angle===0);
  assert.equal(bus.at(-1).take,"Passenger");
  assert.equal(bus.at(-1).angle,0);
  assert.equal(bus.at(-1).cash,820);
  const stride=Math.max(...bus.slice(1).map((r,i)=>dist(r.pos,bus[i].pos)));
  assert(stride<.26);
  const extra=read(id,"daily-extra").rows;
  const rider=extra.filter(r=>r.shot==="passenger");
  assert.equal(rider.length,151);
  assert(rider.every((r,i)=>r.i===84+i&&r.visible&&r.driver&&r.take==="Driver"));
  const changes=rider.filter((r,i)=>!i||r.rider!==rider[i-1].rider);
  assert.deepEqual(changes.map(r=>r.rider),["approaching","boarding","seated"]);
  assert(Math.max(...rider.map(r=>Math.abs(r.other)))>.9);
  assert.equal(rider.at(-1).other,0);
  const meal=extra.filter(r=>r.shot===(id==="charles"?"rice":"zobo"));
  assert.equal(meal.length,72);
  assert(meal.every((r,i)=>r.visible&&r.i===400+i));
  const touch=meal.filter(r=>r.contact===(id==="charles"?"Spoon":"Rim"));
  assert(touch.length>0);
  const lip=Math.max(...touch.map(r=>r.lip));
  console.log(id,touch[0].contact,"contact samples",touch.length,"max lip error",lip.toFixed(4),"m");
  assert(lip<.03);
  const clocks={timing,pickup:changes.map(r=>r.i),car:seats.map(r=>r.i),call:phases.find(r=>r.layer==="Call").i,
    clasp:street.find(r=>r.state==="handshake").i,cash:cash.i,bag:bag.i,
    door:open.i,shut,seat:bus.find(r=>r.take==="Passenger").i};
  console.log(id,JSON.stringify(clocks),"max transfer",stride.toFixed(3));
  if(previous)assert.deepEqual(previous,clocks);
  previous=clocks;
}
console.log("PASS both leads");

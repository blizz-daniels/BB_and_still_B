import assert from "node:assert/strict";
import fs from "node:fs";
const [dir,live]=process.argv.slice(2);
if(!dir)throw Error("Pass the capture folder and optional West Island folder prefix");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
for(const id of ["charles","reggie"]){
  const trials=read(dir+"/"+id+".json");
  assert.deepEqual(trials.map(t=>t.kind).sort(),["Bakery","Buka","Cafe","Grill house","Restaurant"]);
  for(const {kind,room,frames} of trials){
    const expected=kind==="Restaurant"?["Spoon","Bite","Rim"]:kind==="Cafe"?["Rim"]:["Bite"];
    assert.deepEqual([...new Set(frames.map(f=>f.contact).filter(Boolean))],expected);
    assert.ok(frames.every(f=>f.finite && f.grip<.02 && f.head[1]>1.1));
    assert.ok(frames.every(f=>!f.contact || Math.abs(f.lip-.008)<.001));
    if(kind!=="Cafe"){
      assert.ok(Math.abs(frames[90].seat-.623)<.001);
      assert.ok(frames.some(f=>f.shift>.4));
    }
    if(kind==="Restaurant"||kind==="Cafe"){
      const clip=kind==="Restaurant"?"DineSeated":"DineStanding";
      const sip=frames.filter(f=>f.take===clip && f.contact==="Rim");
      assert.ok(sip.length>15);
      for(const [i,f] of frames.entries()){
        const p=frames[i-1];
        if(f.take===clip && p?.take===clip)
          assert.ok(Math.abs(f.seconds-p.seconds-1/30)<.0001);
      }
    }
    for(const name of ["cup","spoon"])
      assert.deepEqual(frames[0][name],frames.at(-1)[name]);
    assert.equal(frames.at(-1).label,"Step away");
    console.log("PASS",id,room,kind,frames.length,"samples",expected.join(" / "));
  }
  if(!live)continue;
  const {paid,travel,rows}=read(live+"-"+id+"/trace.json");
  assert.equal(paid,350);
  assert.ok(travel>.14 && rows.some(f=>f.chair>.38));
  assert.ok(rows.every(f=>f.grip<.02 && (!f.hit || f.lip<.012)));
  assert.deepEqual([...new Set(rows.map(f=>f.hit).filter(Boolean))],["Spoon","Bite","Rim"]);
  assert.ok(rows.some(f=>f.hit==="Rim" && f.source==="374"));
  assert.equal(rows.at(-1).label,"Step away");
  console.log("PASS West Island",id,paid,rows.length,"samples",travel.toFixed(3),"m after meal");
}

// Validate the actual Web Audio voices, including two different effects
// starting in the same tick. No network access or audio devices required.
import {chromium} from "playwright";
import {build} from "vite";
import assert from "node:assert/strict";
const out = await build({configFile:false,logLevel:"error",build:{
  write:false,lib:{entry:"src/engine/tyron/sound.ts",formats:["iife"],name:"KokAudio"},
}});
const browser=await chromium.launch({args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:out[0].output.find(a=>a.isEntry).code});
  const data=await page.evaluate(async()=>{
    const context=new AudioContext({sampleRate:48000});
    await context.resume();
    const sound=new KokAudio.StreetSound(false,context);
    const samples=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      samples.push([this.buffer.length,this.buffer.sampleRate,Math.max(...this.buffer.getChannelData(0))]);
      start.call(this,...args);
    };
    for(const cue of ["guard","jab","cross","heavy","tumble"])sound.impact(cue);
    const count=sound.sources;
    const alive=context.state;
    await new Promise(r=>setTimeout(r,850));
    const left=sound.sources;
    sound.dispose();
    return {samples,count,left,alive};
  });
  assert.equal(data.alive,"running");
  assert.equal(data.count,5);
  assert.equal(data.left,0);
  assert.equal(data.samples.length,5);
  assert(data.samples.every(([,rate,peak])=>rate===24000 && peak>.2 && peak<1));
  console.log("PASS five independent Web Audio effects, all released",data.samples);
}finally{await browser.close()}

// Run before and after a motion change on the same machine, without concurrent
// tests. Capture CPU time and a separate forced WebGL readback, never FPS.
import { build } from "vite";
import { chromium } from "playwright";

const entry = process.cwd() + "/west-benchmark.js";
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  plugins: [
    {
      name: "west-motion-timing",
      enforce: "pre",
      resolveId(id) {
        if (id === entry) return id;
      },
      load(id) {
        if (id === entry)
          return `
        import {initializePhysics} from "/src/engine/physics/physics-world"
        import {Vector3} from 'three'
        import {characterFootOffset} from '/src/engine/physics/physics-world'
        import {hasActions} from '/src/gameplay/kalagun/cast/layers'
        import {travelSeconds} from "/src/gameplay/kalos/explore/carTake"
        import {play} from "/src/gameplay/kalos/explore/island"
        import {hasPerformance} from "/src/gameplay/kalagun/cast/performance"
        window.benchmark=async([verify,travel])=>{
          await initializePhysics()
          const canvas=document.querySelector("canvas")
          let frame
          window.requestAnimationFrame=fn=>{frame=fn;return 1}
          let input={keys:new Set(),action:false,jump:false,paused:false,look:0,pitch:.07,reset:false,highGraphics:false,density:"busy"}
          const start=performance.now()
          const stop=play(canvas,input,()=>{})
          const startup=performance.now()-start
          const gl=canvas.getContext('webgl2')
          if(!gl)throw Error('Benchmark requires WebGL 2')
          let now=performance.now()
          if(verify){
            const observed=new Set(),cars=[]
            function tick(n=1,paint=false){
              for(let i=0;i<n;i++){
                window.paint=paint && i===n-1
                frame(now+=1000/20)
                const {root}=window.rig
                observed.add(root.userData.motion)
                root.updateWorldMatrix(true,true)
                root.traverse(o=>{if(o.isBone&&!o.matrixWorld.elements.every(Number.isFinite))throw Error(o.name)})
              }
            }
            const press=()=>{input.action=true;tick()}
            tick(12,true)
            input.keys.add("KeyS");tick(10,true)
            input.keys.clear();input.keys.add("KeyW");input.keys.add("KeyC");tick(8)
            input.keys.delete("KeyC");tick(5)
            input.keys.add("ShiftLeft");tick(6,true)
            input.keys.clear();tick(8);input.jump=true;tick(7,true);tick(18)
            input.reset=true;tick(9)
            press();tick(11);input.reset=true;tick(9)
            if(window.rig.current||window.rig.vehicles.some(v=>v.rig.doors.some(d=>d.door.rotation.y)))throw Error("Reset left a door open")
            for(const v of window.rig.vehicles.slice(0,3)){
              const at=v.frame.localToWorld(new Vector3(v.data.dimensions.width/2+.82,characterFootOffset+.06,.12))
              window.rig.leave(at);tick(7)
              press();tick(19,true);tick(Math.ceil(travelSeconds*20)-15)
              if(window.rig.current!==v)throw Error("Could not enter "+v.data.name)
              input.horn=true;input.keys.add("KeyW");tick(7)
              input.keys.clear();input.keys.add("Space");tick(32)
              input.keys.clear();press();tick(Math.ceil(travelSeconds*20)+6,true)
              if(window.rig.current)throw Error("Could not exit "+v.data.name)
              cars.push(v.data.name)
            }
            // Position only the player for the fixture. The normal input, street
            // simulation, mixers, hand targets and wallet execute each action.
            input.reset=true;tick(10)
            window.rig.leave(new Vector3(935.46,.6+characterFootOffset,4114.72));tick(14)
            press();tick(13,true)
            const expectState=(name)=>{
              if(canvas.dataset.gesture!==name)throw Error('Expected '+name+', saw '+canvas.dataset.gesture)
            }
            expectState("handshake")
            input.keys.add("KeyS");tick(7);input.keys.clear()
            expectState("none")
            window.rig.leave(new Vector3(786.67,.13+characterFootOffset,4128.75));tick(20)
            press();tick(10,true)
            expectState("purchase")
            tick(30,true)
            expectState("carry")
            if(canvas.dataset.cash!=="940"||canvas.dataset.items!=="1")throw Error("Bad sale")
            input.reset=true;tick(9)
            expectState("none")
            if(canvas.dataset.cash!=="1000"||canvas.dataset.items!=="0")throw Error("Bad reset")
            if(hasActions&&!observed.has("Backstep"))throw Error("Missing backstep")
            stop();return {cars,encounters:["handshake","interrupt","purchase","carry","reset"],hasActions,hasPerformance,observed:[...observed]}
          }
          const cpu=[],render=[],counts=[]
          for(let i=0;i<240;i++){
            if(travel){
              input.keys.clear()
              if(i>=48 && i<216)input.keys.add("KeyW")
              if(i<100)input.keys.add("KeyC")
              if(i>=144 && i<185)input.keys.add("ShiftLeft")
            }
            window.paint=i===0||i%24===23
            const t=performance.now()
            frame(now+=1000/60)
            if (window.paint)gl.readPixels(320,180,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
            const elapsed=performance.now()-t
            if(i>=48){
              (window.paint?render:cpu).push(elapsed)
              counts.push(+canvas.dataset.residents)
            }
          }
          function stats(list){
            list.sort((a,b)=>a-b)
            return {samples:list.length,medianMs:list[Math.floor(list.length/2)],p95Ms:list[Math.floor(list.length*.95)]}
          }
          const info={travel,hasPerformance,hasActions,graphics:canvas.dataset.graphics,size:[canvas.width,canvas.height],startup,residents:[Math.min(...counts),Math.max(...counts)],update:stats(cpu),webglReadback:stats(render)}
          stop()
          return info
        }
      `;
      },
      transform(source, id) {
        if (!id.endsWith("/explore/island.ts")) return;
        if (!source.includes("    present();"))
          throw Error("Update benchmark frame boundary");
        if (process.argv.includes("--verify"))
          source = source.replace(
            "    present();",
            "    window.rig={root,current,vehicles,leave};\n    present();",
          );
        return source.replace(
          "    present();",
          "    if(window.paint)present();",
        );
      },
    },
  ],
  build: {
    write: false,
    minify: false,
    lib: { entry, formats: ["iife"], name: "WestBench" },
  },
});
const browser = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM || undefined,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.setContent('<canvas style="width:640px;height:360px"></canvas>');
  await page.addScriptTag({
    content: result[0].output.find((item) => item.isEntry).code,
  });
  console.log(
    JSON.stringify(
      {
        version: browser.version(),
        ...(await page.evaluate(
          (v) => window.benchmark(v),
          [process.argv.includes("--verify"), process.argv.includes("--travel")],
        )),
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}

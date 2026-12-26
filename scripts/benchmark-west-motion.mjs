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
        import {play} from "/src/gameplay/kalos/explore/island"
        import {hasPerformance} from "/src/gameplay/kalagun/cast/performance"
        window.benchmark=async()=>{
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
          const cpu=[],render=[],counts=[]
          for(let i=0;i<240;i++){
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
          const info={hasPerformance,graphics:canvas.dataset.graphics,size:[canvas.width,canvas.height],startup,residents:[Math.min(...counts),Math.max(...counts)],update:stats(cpu),webglReadback:stats(render)}
          stop()
          return info
        }
      `;
      },
      transform(source, id) {
        if (!id.endsWith("/explore/island.ts")) return;
        if (!source.includes("    present();"))
          throw Error("Update benchmark frame boundary");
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
        ...(await page.evaluate(() => window.benchmark())),
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}

// Against npm run preview -- --mode player --port 4174. Only the test profile
// receives a staged save. The courier starts on foot beside dispatch.
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const vite = await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null}});
const {newDay, transact, prices} = await vite.ssrLoadModule("/src/simulation/day.ts");
const {sites} = await vite.ssrLoadModule("/src/world/kalagun.ts");
await vite.close();
const origin = "http://127.0.0.1:4174";
const profile = await mkdtemp(join(tmpdir(),"kala-supper-"));
async function session(run) {
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.WEST_CHROMIUM, viewport:{width:960,height:540},
    args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"],
  });
  try {
    const page = context.pages()[0];
    page.setDefaultTimeout(90000);
    await page.goto(origin);
    await page.getByRole("link",{name:/New Game/}).waitFor();
    return await run(page);
  } finally { await context.close(); }
}
async function archive(page, next) {
  return page.evaluate(async data => {
    const key = "kalagun-chapter-one-v1";
    const result = await new Promise((resolve,reject) => {
      const open = indexedDB.open("bb-and-still-b",1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("documents",data?"readwrite":"readonly");
        const docs = tx.objectStore("documents");
        if (data) docs.put(data,key);
        const req = docs.get(key);
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onabort = () => reject(tx.error);
      };
    });
    return result;
  },next);
}
for (const actor of ["charles","reggie"]) {
  const d = newDay();
  d.recap = false;
  for (const action of ["rice","offer","pickup","deliver"]) transact(d,action);
  d.active = "reggie";
  for (const action of ["repairBill","collect","place","finish"]) transact(d,action);
  assert.equal(d.finished,true);
  d.active = actor;
  transact(d,"offer");
  transact(d,"pickup");
  Object.assign(d.people[actor],sites.dispatch,{z:sites.dispatch.z+1.5});
  const spare = {id:"spare",current:newDay(),revision:1,saved:1};
  await session(page => archive(page,{version:1,slots:[spare,{id:"courier",current:d,revision:1,saved:2}]}));
  await session(async page => {
    await page.getByRole("link",{name:/Continue Game/}).click();
    await page.locator("canvas[data-pose*="+actor+"]").waitFor();
    await page.keyboard.press("t");
    await page.getByRole("button",{name:"Hand over order"}).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:/Save & exit/}).click();
    await page.getByRole("link",{name:/Continue Game/}).waitFor();
  });
  const {slots} = await session(page => archive(page));
  const saved = slots.find(s=>s.id==="courier").current;
  assert.deepEqual(slots.find(s=>s.id==="spare"),spare);
  assert.equal(saved.extra.delivery,"done");
  assert.equal(saved.people[actor].cash,d.people[actor].cash+prices.delivery);
  assert.equal(saved.entries.filter(e=>e.id==="extra-payout").length,1);
  console.log(actor,"reopened, paid once and saved. Spare slot untouched.");
}

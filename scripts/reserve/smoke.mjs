import {chromium} from 'playwright';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,[join(process.argv[2],'serve.mjs')],{stdio:['ignore','pipe','inherit']});
try{
 await once(server.stdout,'data');
 const b=await chromium.launch({executablePath:process.env.WEST_CHROMIUM||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:1190,height:740}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(120000);
  await page.goto('http://127.0.0.1:4188/');
  await page.locator('#info').filter({hasText:'Original take'}).waitFor();
  const loc=s=>page.locator('#'+s);
  console.log(await loc('count').innerText(),await loc('title').innerText());
  await loc('state').selectOption('ready');
  console.log(await loc('count').innerText());
  assert(await page.locator('#list button').count()>=500);
  await page.locator('#list button').nth(2).click();
  await loc('next').selectOption({index:1});
  await loc('info').filter({hasText:'Close match'}).waitFor();
  await loc('play').click();
  await loc('side').click();
  await loc('scrub').press('End');
  await page.screenshot({path:process.argv[3]});
  await loc('note').fill('Test transition');
  await loc('save').click();
  await loc('state').selectOption('notes');
  assert.equal(await page.locator('#list button').count(),1);
  const download=page.waitForEvent('download');await loc('export').click();
  const f=await download;assert.equal(f.suggestedFilename(),'Kala-motion-notes.json');
  await loc('state').selectOption('');
  await loc('find').fill('K668');
  await page.locator('#list button').click();
  await loc('info').filter({hasText:'Original take'}).waitFor();
  await page.setViewportSize({width:390,height:740});
  await loc('front').click();
  await page.screenshot({path:process.argv[3]+'.mobile.png'});
  assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS both rig views, pairing, seeking, K668, responsive width, notes and download');
 }finally{await b.close()}
}finally{server.kill()}

const {chromium}=require('/root/.agents/skills/playwright-skill/node_modules/playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:720,height:480},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=fn=>{window.testFrame=fn;return 1}});
  await page.goto(process.env.APP_URL||'file://'+path.resolve(__dirname,'../../index.html'));
  await page.waitForFunction(()=>window.loaded,null,{polling:150,timeout:65000});
  assert.equal(await page.locator('#spin').getAttribute('aria-pressed'),'true');
  assert.ok(await page.evaluate(()=>{const before=az;testFrame(1000);return az!==before}));
  await page.locator('#spin').click();
  assert.ok(await page.evaluate(()=>{const before=az;testFrame(1100);return az===before}));
  await page.locator('#places').click();await page.locator('[data-scene="1"]').click();
  const pavement=await page.evaluate(()=>{
   const names=['Airfield grass','Main runway','Taxiways','Aprons'];
   const cells=names.flatMap(name=>{
    const pos=scene.getObjectByName(name).geometry.attributes.position.array;
    const out=[];for(let i=0;i<pos.length;i+=18)out.push([pos[i],pos[i+6],pos[i+2],pos[i+5]]);return out;
   });
   let area=0;for(let i=0;i<cells.length;i++){
    const [a,b,c,d]=cells[i];area+=(b-a)*(d-c);
    for(let j=0;j<i;j++){const [w,x,y,z]=cells[j];if(Math.min(b,x)>Math.max(a,w)&&Math.min(d,z)>Math.max(c,y))throw Error('Overlapping airport surfaces');}
   }
   if(area!==400000000)throw Error('Gaps in airport ground');
   for(const name of ['Runway paint','Taxiway and stand paint'])if(!scene.getObjectByName(name).material.polygonOffset)throw Error('Missing marking depth bias');
   el=.18;redraw();return cells.length;
  });
  assert.ok(pavement>100);
  if(process.env.RUNWAY_SHOT){await page.screenshot({path:process.env.RUNWAY_SHOT});await page.evaluate(()=>{el=.035;az+=.7;redraw()});await page.screenshot({path:process.env.RUNWAY_SHOT.replace('.png','-low.png')});}
  assert.deepEqual(errors,[]);console.log(`PASS: default turntable moves and stops; runway renders with ${pavement} non-overlapping pavement/grass cells and depth-biased markings`);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

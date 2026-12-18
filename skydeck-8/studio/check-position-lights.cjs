const {chromium}=require('/root/.agents/skills/playwright-skill/node_modules/playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:720,height:480}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.goto('file://'+path.resolve(__dirname,'../../index.html'));
  await page.waitForFunction(()=>window.loaded,null,{polling:150,timeout:65000});
  const lights=async angle=>page.evaluate(a=>{
   stopSpin();az=a*rad;el=.13;redraw();
   return positionLamps.filter(({glow})=>glow.visible).map(({glow})=>glow.name).sort();
  },angle);
  const port='Port red position light',starboard='Starboard green position light',aft='Aft white position light';
  assert.deepEqual(await lights(180),[port,starboard]);
  assert.deepEqual(await lights(-80),[port]);
  assert.deepEqual(await lights(80),[starboard]);
  assert.deepEqual(await lights(0),[aft,aft]);
  await page.evaluate(()=>{motion.sceneTo(2);timeTo(4)});
  assert.deepEqual(await lights(145),[starboard]);
  if(process.env.LIGHT_SHOT)await page.screenshot({path:process.env.LIGHT_SHOT});
  await page.evaluate(()=>setPaint(4));
  assert.deepEqual(await lights(180),[port,starboard]);
  assert.equal(await page.evaluate(()=>{let n=0;aircraft.traverse(o=>{if(o.isSprite)n++});return n}),4);
  assert.deepEqual(errors,[]);console.log('PASS: port red, starboard green, aft whites, night/airborne rendering and freighter rebuild');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

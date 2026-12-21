// Run with Playwright installed; APP_URL can point at an earlier build for comparison.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.goto(process.env.APP_URL||'file://'+path.resolve(__dirname,'../../index.html'));
  await page.waitForFunction(()=>window.loaded,null,{polling:150,timeout:150000});
  const result=await page.evaluate(()=>{
   const wing=aircraft.getObjectByName('Wing'),passenger=aircraft.getObjectByName('Fuselage');
   let cargo;const rows=[];
   for(const i of [4,1,4,0,4]){
    const start=performance.now();setPaint(i);const ms=performance.now()-start;
    const body=aircraft.getObjectByName('Fuselage');if(i===4&&!cargo)cargo=body;
    let vertices=0,indices=0,sprites=0;
    aircraft.traverseVisible(o=>{if(o.isMesh){vertices+=o.geometry.attributes.position.count;indices+=o.geometry.index?.count||0}});
    aircraft.traverse(o=>{if(o.isSprite)sprites++});
    rows.push({i,ms:Math.round(ms),vertices,indices,sprites,channels:motion.rig.channels.length,shading:occlusionSets.length,
     shared:wing===aircraft.getObjectByName('Wing'),reused:body===(i===4?cargo:passenger),nose:!!aircraft.getObjectByName('cargo Nose'),width:shell[1].map.image.width});
   }
   return rows;
  });
  console.table(result);
  for(const r of result){
   const cargo=r.i===4;
   assert.deepEqual([r.vertices,r.indices,r.channels,r.shading,r.sprites,r.nose],[...(cargo?[954129,4178802,216]:[1054485,4695798,234]),26,4,cargo]);
   assert.equal(r.width,await page.evaluate(()=>Math.min(8192,renderer.capabilities.maxTextureSize)));
   if(!process.env.BASELINE)assert.ok(r.shared&&r.reused);
  }
  const shot=await page.evaluate(()=>{select(0);redraw();return canvas.toDataURL()});
  if(process.env.SF_SHOT)require('node:fs').writeFileSync(process.env.SF_SHOT,Buffer.from(shot.split(',')[1],'base64'));
  const poses=await page.evaluate(()=>{
   motion.set('gear',1);motion.set('cargo',1);for(let k=0;k<100;k++)motion.update(.12);
   const nose=aircraft.getObjectByName('cargo Nose'),angle=nose.rotation.x;
   setPaint(1);const up=stance.closed.visible&&!stance.open.visible;
   setPaint(4);const restored=aircraft.getObjectByName('cargo Nose').rotation.x;
   return {up,angle,restored,closed:stance.closed.visible};
  });
  assert.ok(poses.up&&poses.closed&&poses.angle>1&&poses.restored===poses.angle,JSON.stringify(poses));
  assert.deepEqual(errors,[]);console.log('PASS: passenger/freighter meshes, paint resolution, lighting, pose and switching');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

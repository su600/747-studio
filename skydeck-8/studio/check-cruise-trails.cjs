const {chromium}=require('/root/.agents/skills/playwright-skill/node_modules/playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:430,height:860},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // This test advances motion explicitly; avoid the live WebGL loop racing it.
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.goto('file://'+path.resolve(__dirname,'../../index.html'));
  await page.waitForFunction(()=>window.loaded,null,{polling:100,timeout:70000});
  await page.evaluate(()=>{
   const near=(a,b,label)=>{if(Math.abs(a-b)>.06)throw Error(`${label}: ${a} != ${b}`)};
   const pitch=()=>aircraft.rotation.x/rad;
   motion.sceneTo(2);motion.update(10);near(pitch(),2,'cloud cruise pitch');
   if(motion.targetState.gear!==1||motion.s.gear<.999)throw Error('airborne scene did not automatically stow gear');
   motion.sceneTo(3);motion.update(10);near(pitch(),2,'ocean cruise pitch');
   if(aircraft.localToWorld(attitude.noseAxis.clone()).distanceTo(attitude.noseAxis)>1e-5)throw Error('pitch shifted fixed centre');
   motion.menu('locations');$('#trails').click();if($('#trails').getAttribute('aria-pressed')!=='true')throw Error('trails failed to enable with gear up');
   motion.menu('actions');$('#part-gear').click();if(motion.targetState.gear!==0||$('#trails').getAttribute('aria-pressed')!=='false')throw Error('lowering gear left trails on');
   motion.update(10);if(motion.s.gear>.001)throw Error('gear failed to deploy for exclusion test');
   $('#trails').click();if($('#trails').textContent!=='航迹云 · 收轮后开启')throw Error('trail request did not wait for gear retraction');
   if($('#trails').getAttribute('aria-pressed')!=='false')throw Error('trails enabled before gear retracted');
   motion.update(10);if(motion.s.gear<.999)throw Error('gear did not retract');
   if(!settleTrailRequest()||$('#trails').getAttribute('aria-pressed')!=='true')throw Error('trails did not enable after gear stowed');
   $('#part-gear').click();if(motion.targetState.gear!==0||$('#trails').getAttribute('aria-pressed')!=='false')throw Error('trails remained enabled while gear deploying');
   motion.sceneTo(1);motion.update(10);near(pitch(),0,'runway pitch');
   if(!$('#trails').disabled)throw Error('runway did not disable contrails');
   motion.sceneTo(0);motion.update(10);near(pitch(),0,'studio pitch');
   motion.menu('actions');$('#part-gear').click();motion.update(10); // stow the runway gear
   $('#part-gear').click();motion.update(10); // deploy it in the studio
   if($('#trails').getAttribute('aria-pressed')!=='false'||motion.s.gear>.001)throw Error('studio gear deployment did not disable trails');
   motion.menu('locations');$('#trails').click();motion.update(10);
   if(!settleTrailRequest()||$('#trails').getAttribute('aria-pressed')!=='true')throw Error('studio trail did not wait for gear retraction');
   motion.sceneTo(5);motion.update(10);near(pitch(),2,'grassland cruise pitch');
   if(motion.s.gear<.999)throw Error('airborne scene did not stow gear');
   // Measure the actual four ribbon centrelines with a stationary aircraft.
   photo.setTrails(false);photo.setTrails(true);photo.update(0,cam,5);
   const ribbon=scene.getObjectByName('Four contrails');
   if(!ribbon||!ribbon.visible)throw Error('trail geometry not visible');
   const pos=ribbon.geometry.attributes.position,segments=pos.count/8-1;
   if(segments!==120)throw Error(`trail sampling density changed: ${segments} segments`);
   const span=lane=>{
    const z=j=>{const k=(lane*(segments+1)+j)*2;return (pos.getZ(k)+pos.getZ(k+1))/2};
    return z(segments)-z(0);
   };
   const checkSpan=(expected,label)=>{for(let lane=0;lane<4;lane++)near(span(lane),expected,`${label} lane ${lane}`)};
   checkSpan(0,'reset');
   for(let i=0;i<60;i++)photo.update(.1,cam,5);
   checkSpan(420,'six seconds');
   for(let i=0;i<30;i++)photo.update(.1,cam,5);
   checkSpan(630,'nine seconds');
   for(let i=0;i<30;i++)photo.update(.1,cam,5);
   checkSpan(630,'maximum');
   photo.setTrails(false);photo.setTrails(true);photo.update(0,cam,5);
   checkSpan(0,'reset after full wake');
  });
  assert.deepEqual(errors,[]);console.log('PASS: cruise and gear interlock; four contrails grow to 630 m, cap at 9 s, and reset');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

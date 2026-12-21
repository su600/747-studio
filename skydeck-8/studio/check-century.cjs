// Browser/Canvas regression for the anniversary artwork and its belly atlas.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:900,height:480},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.APP_URL||'file://'+path.resolve(__dirname,'index.html'));
  await page.waitForFunction(()=>window.loaded,null,{polling:200,timeout:180000});
  const result=await page.evaluate(()=>{
   // Test the actual vector paths without aircraft lighting or surface seams.
   const canvas=document.createElement('canvas');canvas.width=950;canvas.height=540;
   const c=canvas.getContext('2d');c.fillStyle=jubilee;c.fillRect(0,0,canvas.width,canvas.height);
   c.setTransform(200,0,0,-200,50,510);centuryMark(c,0,0,4.35,2.35,jubileeWhite);
   const pixel=(x,y)=>c.getImageData(Math.round(50+x*200),Math.round(510-y*200),1,1).data[0];
   const marks={one:pixel(.68,.6),firstStroke:pixel(1.22,.85),firstHole:pixel(1.81,.85),secondStroke:pixel(2.87,.85),secondHole:pixel(3.46,.85),neck:pixel(.70,1.82),gap:pixel(.70,1.70)};
   // Four white feather ribbons produce three dark negative-space slits.
   let transitions=0,prev=false;
   for(let y=1.75;y<2.34;y+=.003){const white=pixel(1.78,y)>180;if(white!==prev){transitions++;prev=white}}
   setPaint(3);const century=ventralPaint.map,atlas=century.image.getContext('2d');
   const at=(z,y)=>atlas.getImageData(Math.round((z-17.6)*4096/30.72),Math.round(1024-125*y),1,1).data[0];
   // From below the aircraft, +z remains left-to-right while the UV y axis
   // is reversed: the bird is above, not below, the numerals.
   const ax=x=>29.6+12.2*x/4.35,ay=y=>3.4-6.8*y/2.35;
   const belly={one:at(ax(.68),ay(.6)),firstHole:at(ax(1.81),ay(.85)),secondHole:at(ax(3.46),ay(.85)),neck:at(ax(.70),ay(1.82))};
   // Just below the side/keel boundary the first zero must still be silver.
   const portStroke=at(46.75,-7.8);
   setPaint(1);const regular=ventralPaint.map,regularPixel=regular.image.getContext('2d').getImageData(2048,1024,1,1).data[0];
   setPaint(3);const reused=ventralPaint.map===century;
   return {marks,transitions,belly,portStroke,regularPixel,different:regular!==century,reused};
  });
  for(const name of ['one','firstStroke','secondStroke','neck'])assert.ok(result.marks[name]>200,`${name} is not white`);
  for(const name of ['firstHole','secondHole','gap'])assert.ok(result.marks[name]<30,`${name} is filled`);
  assert.ok(result.transitions>=6,`missing fine feather slits: ${result.transitions} transitions`);
  for(const name of ['one','neck'])assert.ok(result.belly[name]>170,`belly ${name} missing`);
  for(const name of ['firstHole','secondHole'])assert.ok(result.belly[name]<40,`belly ${name} filled`);
  assert.ok(Math.abs(result.portStroke-161)<5,`port zero clipped at atlas: ${result.portStroke}`);
  assert.ok(result.different&&result.reused&&result.regularPixel>200,'other liveries must retain the regular atlas');
  assert.deepEqual(errors,[]);
  if(process.env.CENTURY_SHOT){
   await page.evaluate(()=>{
    motion.set('gear',1);for(let i=0;i<100;i++)motion.update(.12);
    select(15);document.body.classList.add('clean');redraw();
   });
   await page.screenshot({path:process.env.CENTURY_SHOT});
  }
  console.log('PASS: bespoke 100, open counters, crane clearance/feather gaps, belly UV orientation and livery atlas switching');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

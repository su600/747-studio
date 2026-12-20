// Side projected lettering stays upright on both halves of the airframe.
const images={};
async function logos(){await Promise.all(Object.entries(EMBLEMS).map(async ([key,src])=>{let im=new Image();im.src=src;await im.decode();images[key]=im}))}
function raster(m,w,h,bounds,side,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d');
 const [z0,y0,l,H]=bounds;cx.setTransform(w/l,0,0,-h/H,-w*z0/l,h+h*y0/H);
 const rect=(z,y,d,a,color)=>{cx.fillStyle=color;cx.fillRect(z,y,d,a)};
 const poly=(color,...pts)=>{cx.beginPath();pts.forEach(([x,y])=>cx.lineTo(x,y));cx.closePath();cx.fillStyle=color;cx.fill()};
 const center=(z,y,f)=>{cx.save();cx.translate(z,y);cx.scale(-side,-1);f();cx.restore()};
 const img=(k,z,y,d,a)=>center(z,y,()=>{if(k==='ph'||k==='bird')cx.scale(-side,1);cx.drawImage(images[k],-d/2,-a/2,d,a)});
 function text(t,z,y,d,a,col,font='bold 120px Arial'){center(z,y,()=>{cx.fillStyle=col;cx.font=font;cx.textAlign='center';cx.textBaseline='middle';cx.scale(d/cx.measureText(t).width,a/90);cx.fillText(t,0,5)})}
 function star(x,y,r,n=5){cx.beginPath();for(let i=0;i<2*n;i++){const a=i*PI/n-PI/2;cx.lineTo(x+r*Math.cos(a)*(i%2?.4:1),y+r*Math.sin(a)*(i%2?.4:1))}cx.fill()}
 function flag(z,y,d,us){center(z,y,()=>{cx.scale(-side,1);const a=d*(us?.526:.665);cx.translate(-d/2,-a/2);cx.scale(d,a);
  if(us){cx.fillStyle='#f9f7ec';cx.fillRect(0,0,1,1);cx.fillStyle='#ad2335';for(let i=0;i<13;i+=2)cx.fillRect(0,i/13,1,1/13);cx.fillStyle='#152c51';cx.fillRect(0,0,.407,7/13);cx.fillStyle='white';for(let i=0;i<9;i++)for(let j=0;j<(i%2?5:6);j++)star(.033+j*.068+(i%2)*.034,.055+i*.053,.016)}
  else{cx.fillStyle='#df0b1f';cx.fillRect(0,0,1,1);cx.fillStyle='#ffed3c';cx.scale(.67,1);star(.25,.245,.147);for(let [x,b] of [[.49,.095],[.586,.197],[.59,.345],[.49,.45]])star(x,b,.05)}
 })}
 draw({cx,img,text,flag,rect,poly,center,star});
 m.map?.dispose();m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=8;m.needsUpdate=true;
}
const shell={1:paint.clone(),'-1':paint.clone()},fin={1:paint.clone(),'-1':paint.clone()};
// A shared, deterministic satin-paint roughness tile. The side projection spans
// 74.22 x 9.8 m: 8 x 1 repeats keep the grain roughly square on the fuselage.
// Mipmaps soften it at a distance; the livery atlas and its graphics stay intact.
function paintMicrotexture(){
 const size=128,grid=32,c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(size,size);let seed=7478;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const coarse=Array.from({length:grid*grid},random);
 const sample=(x,y)=>coarse[(y%grid)*grid+x%grid];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/4,b=y/4,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const low=mix(mix(sample(i,j),sample(i+1,j),u),mix(sample(i,j+1),sample(i+1,j+1),u),v);
  const value=Math.round(232+32*(low-.5)+14*(random()-.5)),p=4*(y*size+x);
  pixels.data[p]=pixels.data[p+1]=pixels.data[p+2]=value;pixels.data[p+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,1);
 return map;
}
const microtexture=paintMicrotexture();
for(const m of Object.values(shell)){m.roughnessMap=microtexture;m.roughness=.264}
function repaint(i,res=8192){
 makeKeelTexture(i===3);ventralPaint.color.set(['#d2d7dd','#f8f9fa','#82b6d2','#fff',sfInk,anaBelly,sunriseBelly][i]).multiply(paint.color);
 cowling.color.set(i===4?'#1c2028':i===2?'#1c496b':'#f4f6f8');
 blankPanel.color.set([0x152a56,0xeff1f2,0x1c496b,0xe7ebf0,0xffffff,0x174395,0xf8f9fa][i]);
 blankSeal.color.set([0x334979,0xbac0c8,0x315a74,0xb7c0cc,0xb7c0cc,0x778db6,0xb7c0cc][i]);
 const ink='#111c34',blue='#061635',ivory='#f8f9fa',reg=['B-2485','D-ABYA','VC-25B'][i];
 for(const h of [-1,1]){
  raster(gearLabels[h],512,192,[0,0,1,1],h,({rect,text})=>{
   rect(0,0,1,1,i===3?jubilee:ivory);text(['2485','YA','USA','YN','SF','ANA','6067'][i],.5,.5,.69,.62,i===3?jubileeWhite:ink)
  });
  raster(shell[h],res,res/8,[0,1,74.22,9.8],h,tools=>{const {cx,img,rect,text,poly,flag,center,star}=tools;
   rect(-1,0,80,12,ivory);
   if(i===0){
    const band=mainDeck.row;
    rect(0,0,78,band-.393,'#d2d7dd');rect(0,band-.396,78,.707,'#152a56');
    rect(0,band+.31,78,.094,'#f7faff');rect(0,band+.403,78,.15,'#163063');
    rect(0,band+.553,78,.04,'#749fc6');rect(0,band-.445,78,.052,'#6589a6');
    flag(12.72,7.43,1.95,false);
    // Slightly embolden the original transparent wordmarks, without replacing them.
    const heavier=(key,z,y,w,h,r)=>center(z,y,()=>{
     for(const [x,v] of [[-r,0],[r,0],[0,-r],[0,r],[0,0]])cx.drawImage(images[key],-w/2+x,-h/2+v,w,h);
    });
    if(h<0){
     heavier('air',19.8,7.44,7.25,.981,.012);
     heavier('cn',31.48,7.46,13.5,1.124,.018);
    }else{
     heavier('cn',23.15,7.46,13.5,1.124,.018);
     heavier('air',34.80,7.44,7.25,.981,.012);
    }
    text(reg,57.22,6.94,2.37,.38,ink);text('BOEING 747-8',62.86,6.01,2.82,.227,'white','italic bold 120px Arial');
   }else if(i===1){
    poly(blue,[52.56,1],[57.59,5.85],[61.46,9.25],[69.86,10],[72.9,7.06],[70.1,4.3],[64.84,1]);
    // 2018 Lufthansa redesign (D-ABYA): pure wordmark between decks + small Door 1 welcome crane.
    img('lh',15.65,7.14,7.90,1.04);
    center(8.62,6.18,()=>{
     const icon=document.createElement('canvas');icon.width=icon.height=256;
     const pen=icon.getContext('2d');pen.drawImage(images.bird,0,0,256,256);
     pen.globalCompositeOperation='source-in';pen.fillStyle=blue;pen.fillRect(0,0,256,256);
     cx.scale(-h,1);cx.drawImage(icon,-.19,-.19,.38,.38);
    });
    for(const z of ports.slice(0,2))rect(z+.62,mainDeck.row-.163,.255,.327,'#ffc02b');
    text(reg,52.81,5.28,2.11,.348,ink);
    for(let j=0;j<3;j++)rect(54.15,5.425-j*.106,.545,.107,['#101119','#cf1928','#ecb333'][j]);
    text('Boeing 747-8',11.99,5.36,2.32,.186,ink);text('Brandenburg',11.983,5.081,2.33,.173,ink);
   }else if(i===3)craneCentury(h,tools);
   else if(i===4)sfCargo(h,tools);
   else if(i===5)anaBody(h,tools);
   else if(i===6)sunriseBody(h,tools);
   else{
    // Public March 2023 blue/white VC-25B design, applied to the passenger shell.
    rect(0,0,78,5.64,'#82b6d2');rect(0,5.56,78,.8,'#1c496b');rect(0,6.36,78,.084,'#caa658');
    cx.beginPath();cx.moveTo(-.1,6.33);cx.lineTo(-.1,9.65);cx.lineTo(5.3,9.16);cx.bezierCurveTo(8.9,9.2,6.1,6.38,14.2,6.36);cx.closePath();cx.fillStyle='#1c496b';cx.fill();
    poly('#1c496b',[0,3.1],[6.8,3.92],[19,4.75],[34,5.33],[55,5.61],[77,5.61],[77,6.04],[0,6.04]);
    text('UNITED STATES  OF  AMERICA',30.94,7.36,30.4,1.085,'#171d25','120px Georgia, serif');
    center(11.64,7.32,()=>{for(let [r,color] of [[.814,'#b69b55'],[.755,'#132841'],[.562,'#e6d493'],[.53,'#2a4161']]){cx.beginPath();cx.arc(0,0,r,0,tau);cx.fillStyle=color;cx.fill()}
     cx.fillStyle='#f1dc9e';for(let j=0;j<36;j++)star(.66*Math.cos(j*tau/36),.66*Math.sin(j*tau/36),.035);
     poly('#c4a25b',[-.495,-.21],[-.14,-.11],[0,-.26],[.14,-.11],[.495,-.21],[.31,.04],[.12,.11],[.2,.37],[0,.29],[-.2,.37],[-.12,.11],[-.31,.04]);rect(-.121,-.08,.242,.225,'white');for(let j=-2;j<=2;j++)rect(j*.047,-.02,.024,.16,'#b72f37');rect(-.124,-.092,.25,.074,blue)});
   }
   if(i<2||i===5)center(7.93,8.58,()=>{for(let j=0;j<5;j++){cx.rotate(tau/5);poly('#252932',[0,-.437],[-.146,-.195],[.135,-.25]);poly('#768393',[-.146,-.195],[.135,-.25],[.033,-.062])}});
   // Small exit stencils, fuselage lap seams, drain and access covers.
   // The upper escape hatch interrupts the large lettering on the LH fuselage.
   if(i<3)rect(upperExit-upperDeck.width/2,upperDeck.sill,upperDeck.width,upperDeck.height,ivory);
   for(const z of (i===4?(h<0?[ports[0]]:[]):ports)){
    const {sill,row}=mainDeck,print=i===1&&z<57?ink:'#f5f6f7';
    text('EXIT',z,row+.436,.193,.055,'#b93937');text('OPEN',z-.141,row+.276,.172,.047,print);
    rect(z-.535,sill-.048,1.07,.041,'#4a5057');
    rect(z-.48,sill+.11,.17,.025,'#757e85');
   }
   for(let z=1.6;z<74;z+=1.016)rect(z,1,.008,9.8,'rgba(38,54,69,.10)');
   for(let y of [3.2,4.65,6.75,8.05])rect(0,y,74.22,.009,'rgba(38,54,69,.15)');
   for(let z of [7.12,7.39,17.45,42.67,54.35,56.13]){rect(z,4.28,.158,.126,'#8f999f');rect(z+.018,4.29,.12,.102,'#c7cdd2')}
  });
  raster(fin[h],2048,1024,[56.8,8.6,20,11],h,tools=>{const {img,rect,flag,text,poly}=tools;
   rect(55,8,25,13,[ivory,blue,ivory,jubilee,sfInk,'#0845ba',sunriseRed][i]);
   if(i===5)anaFin(h,tools);
   if(i===6)sunriseFin(h,tools);
   if(i===3)img('bird',69.98,13.56,4.36,4.36);
   if(i===4){sfRoundel(tools,70.45,13.54,2.62,true)}
   if(i===0)img('ph',69.91,13.49,4.39,5.06);
   if(i===1)img('bird',69.98,13.56,4.36,4.36);
   if(i===2){flag(70.61,13.89,4.2,true);text('UNITED STATES OF AMERICA',70.61,12.36,4.22,.216,'#111820','120px Georgia, serif')}
   rect(57,18.967,21,.015,'#a4adba');
  });
 }
 navyCap.color.set([ivory,blue,ivory,jubilee,sfInk,anaBlue,sunriseRed][i]);
}

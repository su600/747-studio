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
function af1Seal(cx,star,blue,outerRim=false){
 if(outerRim){cx.beginPath();cx.arc(0,0,.86,0,tau);cx.fillStyle='#f4f5f7';cx.fill()}
 for(let [r,color] of [[.814,'#b69b55'],[.755,'#132841'],[.562,'#e6d493'],[.53,'#2a4161']]){cx.beginPath();cx.arc(0,0,r,0,tau);cx.fillStyle=color;cx.fill()}
 cx.fillStyle='#f1dc9e';for(let j=0;j<36;j++)star(.66*Math.cos(j*tau/36),.66*Math.sin(j*tau/36),.035);
 cx.beginPath();for(const [x,y] of [[-.495,-.21],[-.14,-.11],[0,-.26],[.14,-.11],[.495,-.21],[.31,.04],[.12,.11],[.2,.37],[0,.29],[-.2,.37],[-.12,.11],[-.31,.04]])cx.lineTo(x,y);cx.closePath();cx.fillStyle='#c4a25b';cx.fill();
 cx.fillStyle='white';cx.fillRect(-.121,-.08,.242,.225);cx.fillStyle='#b72f37';for(let j=-2;j<=2;j++)cx.fillRect(j*.047,-.02,.024,.16);cx.fillStyle=blue;cx.fillRect(-.124,-.092,.25,.074);
}
function usafRoundel(cx,star,r){
 const bw=r*1.82,bh=r*.54,sh=bh/3,rim=r*.085;
 cx.fillStyle='#0c234b';cx.fillRect(-bw-rim,-bh/2-rim,2*(bw+rim),bh+2*rim);
 cx.beginPath();cx.arc(0,0,r+rim,0,tau);cx.fill();
 cx.fillStyle='#f8f9fa';cx.fillRect(-bw,-bh/2,2*bw,bh);
 cx.fillStyle='#b51d29';cx.fillRect(-bw,-sh/2,2*bw,sh);
 cx.beginPath();cx.arc(0,0,r,0,tau);cx.fillStyle='#0c234b';cx.fill();
 cx.fillStyle='#f8f9fa';star(0,0,r*.94);
}
function wavingUsFlag(cx,center,star,side,z,y,d){
 center(z,y,()=>{
  cx.scale(-side,1);
  const a=d*.535,N=64;
  const pt=(u,v)=>[
   (u-.5)*d+(.5-v)*d*.23+.018*d*Math.sin(u*PI*2.1),
   (v-.5)*a+a*(.088*Math.sin(u*PI*2.32-.38+v*.28)-.042*u)
  ];
  const ribbon=(u0,u1,v0,v1,col)=>{
   cx.beginPath();
   for(let k=0;k<=N;k++){const [px,py]=pt(mix(u0,u1,k/N),v0);k?cx.lineTo(px,py):cx.moveTo(px,py)}
   for(let k=N;k>=0;k--){const [px,py]=pt(mix(u0,u1,k/N),v1);cx.lineTo(px,py)}
   cx.closePath();cx.fillStyle=col;cx.fill();
  };
  for(let s=0;s<13;s++)ribbon(0,1,s/13,(s+1)/13+.004,s%2?'#f7f6ee':'#b31e2e');
  ribbon(0,.415,0,7/13,'#13294d');
  cx.fillStyle='#f9f9fb';
  for(let r=0;r<9;r++){
   const cols=r%2?5:6;
   for(let c=0;c<cols;c++){
    const u=.036+c*.066+(r%2)*.033,v=.056+r*.0535,[px,py]=pt(u,v),[qx,qy]=pt(u+.01,v);
    cx.save();cx.translate(px,py);cx.rotate(Math.atan2(qy-py,qx-px));star(0,0,a*.030);cx.restore();
   }
  }
  for(let k=0;k<N;k++){
   const u0=k/N,u1=(k+1)/N,slope=Math.cos(u0*PI*2.32-.38);
   if(Math.abs(slope)<.12)continue;
   ribbon(u0,u1,0,1,slope>0?`rgba(8,16,34,${(.085*slope).toFixed(3)})`:`rgba(255,255,255,${(-.065*slope).toFixed(3)})`);
  }
 });
}
// Project the same five-faceted Star Alliance badge consistently on either side.
// Shapes are traced from the supplied reference; inverse uses a light mark on dark paint.
function starAllianceBadge({center,poly,text},z,y,w,inverse=false){
 center(z,y,()=>{
  const s=w/402, point=([x,y])=>[(x-541)*s,(y-307)*s];
  const face=(color,a,b,c)=>poly(color,point(a),point(b),point(c));
  const blades=[
   [[541,116],[581,257],[438,211],[521,199]],
   [[742,263],[620,345],[608,197],[655,266]],
   [[664,496],[549,407],[685,353],[632,419]],
   [[418,498],[465,358],[560,471],[483,444]],
   [[340,263],[487,269],[410,391],[413,307]]
  ];
  const light=inverse?'#ffffff':'#dedfe2', mid=inverse?'#bdc4cd':'#92959a', dark=inverse?'#e4e8ec':'#393b40';
  const shades=[[mid,dark,light],[dark,light,mid],[dark,light,mid],[light,mid,dark],[light,dark,mid]];
  blades.forEach(([a,b,c,p],j)=>{
   face(shades[j][0],a,b,p);face(shades[j][1],b,c,p);face(shades[j][2],c,a,p);
  });
 });
 text('STAR ALLIANCE',z,y-w*.653,w*2.213,w*.167,inverse?'#f7f8fa':'#303238','normal 120px Arial');
}
function repaint(i,res=8192){
 const af1Navy='#0b1d3a',af1Red='#b51d29',af1Gold='#cca44b',lhLead=y=>63.18+1.1732*(y-11.1);
 makeKeelTexture(i===3);ventralPaint.color.set(['#d2d7dd','#f8f9fa','#82b6d2','#fff',sfInk,anaBelly,sunriseBelly,af1Navy][i]).multiply(paint.color);
 cowling.color.set(i===4?'#1c2028':i===2?'#1c496b':'#f4f6f8');
 blankPanel.color.set([0x152a56,0xeff1f2,0x1c496b,0xe7ebf0,0xffffff,0x174395,0xf8f9fa,0xb51d29][i]);
 blankSeal.color.set([0x334979,0xbac0c8,0x315a74,0xb7c0cc,0xb7c0cc,0x778db6,0xb7c0cc,0x8f1c26][i]);
 const ink='#111c34',blue='#061635',ivory='#f8f9fa',reg=['B-2485','D-ABYA','VC-25B'][i];
 for(const h of [-1,1]){
  raster(gearLabels[h],512,192,[0,0,1,1],h,({rect,text})=>{
   rect(0,0,1,1,i===3?jubilee:i===7?af1Navy:ivory);text(['2485','YA','USA','YN','SF','ANA','6067','30000'][i],.5,.5,.69,.62,i===3||i===7?jubileeWhite:ink)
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
    // Align fuselage dark-blue wrap seamlessly with fin leading sweep & rudder trailing root [72.66, 9.04].
    poly(blue,[lhLead(0),0],[lhLead(10.2),10.2],[72.78,10.2],[72.66,9.04],[72.56,7.80],[72.32,6.00],[72.10,0]);
    // 2018 Lufthansa redesign (D-ABYA): wordmark centered so "th" sits beneath the 15.37 m upper exit,
    // Star Alliance emblem aft of cockpit, and small Door 1 welcome crane.
    img('lh',16.05,7.16,8.48,1.09);
    starAllianceBadge(tools,7.93,8.58,.75);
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
   else if(i===7){
    // Official 2026 USAF Executive Airlift VC-25B livery: white upper hull, crimson window
    // cheatline, crisp white hairline + metallic gold stripe, and dark-navy lower hull.
    const bandCurve=(dyTop,dyBot)=>{
     cx.beginPath();
     cx.moveTo(-.2,5.30+dyTop);cx.bezierCurveTo(.7,5.56+dyTop,2.3,5.66+dyTop,4.8,5.66+dyTop);
     cx.lineTo(57.8,5.66+dyTop);cx.bezierCurveTo(63.8,5.70+dyTop,69.4,6.46+dyTop*.8,74.35,7.46+dyTop*.42);
     if(dyBot===null){cx.lineTo(74.35,0);cx.lineTo(-.2,0)}
     else{
      cx.lineTo(74.35,7.46+dyBot*.42);cx.bezierCurveTo(69.4,6.46+dyBot*.8,63.8,5.70+dyBot,57.8,5.66+dyBot);
      cx.lineTo(4.8,5.66+dyBot);cx.bezierCurveTo(2.3,5.66+dyBot,.7,5.56+dyBot,-.2,5.30+dyBot);
     }
     cx.closePath();
    };
    bandCurve(-.165,null);cx.fillStyle=af1Navy;cx.fill();
    bandCurve(-.052,-.168);cx.fillStyle=af1Gold;cx.fill();
    bandCurve(.605,0);cx.fillStyle=af1Red;cx.fill();
    text('UNITED STATES  OF  AMERICA',31.35,7.35,29.2,.98,'#101b30','120px Georgia, serif');
    center(16.35,4.60,()=>af1Seal(cx,star,blue,true));
    center(62.15,6.88,()=>usafRoundel(cx,star,.39));
   }else{
    // Public March 2023 blue/white VC-25B design, applied to the passenger shell.
    rect(0,0,78,5.64,'#82b6d2');rect(0,5.56,78,.8,'#1c496b');rect(0,6.36,78,.084,'#caa658');
    cx.beginPath();cx.moveTo(-.1,6.33);cx.lineTo(-.1,9.65);cx.lineTo(5.3,9.16);cx.bezierCurveTo(8.9,9.2,6.1,6.38,14.2,6.36);cx.closePath();cx.fillStyle='#1c496b';cx.fill();
    poly('#1c496b',[0,3.1],[6.8,3.92],[19,4.75],[34,5.33],[55,5.61],[77,5.61],[77,6.04],[0,6.04]);
    text('UNITED STATES  OF  AMERICA',30.94,7.36,30.4,1.085,'#171d25','120px Georgia, serif');
    center(11.64,7.32,()=>af1Seal(cx,star,blue,false));
   }
   if(i===0||i===5)starAllianceBadge(tools,7.93,8.58,.75);
   // Small exit stencils, fuselage lap seams, drain and access covers.
   // The upper escape hatch interrupts the large lettering on the LH fuselage.
   if(i<3||i===7)rect(upperExit-upperDeck.width/2,upperDeck.sill,upperDeck.width,upperDeck.height,ivory);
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
  raster(fin[h],2048,1024,[56.8,8.6,20,11],h,tools=>{const {cx,img,rect,flag,text,poly,center,star}=tools;
   rect(55,8,25,13,[ivory,blue,ivory,jubilee,sfInk,'#0845ba',sunriseRed,ivory][i]);
   if(i===5)anaFin(h,tools);
   if(i===6)sunriseFin(h,tools);
   if(i===3)img('bird',69.98,13.56,4.36,4.36);
   if(i===4){rect(55,8,25,13,'#181b21');sfFinRoot(cx);sfRoundel(tools,70.45,13.74,2.84,true)}
   if(i===0)img('ph',69.91,13.49,4.39,5.06);
   if(i===1){
    // Keep dorsal fin fillet forward of the straight leading-edge sweep crisp white to match fuselage.
    poly(ivory,[55,8],[lhLead(8),8],[lhLead(11.1),11.1],[55,11.1]);
    img('bird',69.98,13.56,4.36,4.36);
   }
   if(i===2){flag(70.61,13.89,4.2,true);text('UNITED STATES OF AMERICA',70.61,12.36,4.22,.216,'#111820','120px Georgia, serif')}
   if(i===7){
    wavingUsFlag(cx,center,star,h,69.55,13.88,4.92);
    text('30000',65.35,9.95,1.38,.24,ink);
   }
   rect(57,18.967,21,.015,'#a4adba');
  });
 }
 navyCap.color.set([ivory,blue,ivory,jubilee,sfInk,anaBlue,sunriseRed,ivory][i]);
}

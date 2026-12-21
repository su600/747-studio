// Original projected artwork for the two photography editions.
const jubilee='#071535',sfInk='#252a30',scarlet='#e42735';
function stencil(cx,key,color,z,y,w,h,side){
 const src=images[key],c=document.createElement('canvas');c.width=src.width;c.height=src.height;
 const p=c.getContext('2d');p.drawImage(src,0,0);p.globalCompositeOperation='source-in';p.fillStyle=color;p.fillRect(0,0,c.width,c.height);
 cx.save();cx.translate(z,y);cx.scale(-side,-1);cx.drawImage(c,-w/2,-h/2,w,h);cx.restore();
}
const jubileeWhite='#f5f6f5', jubileeSilver='#a1a7a8';
// Lower edge of the white crane, shared by the side projection and belly UVs.
// [station, height, slope]; Hermite tangents keep the sweep free of corners.
const craneLower=[[9.45,8.17,-.12],[16,7.28,-.18],[23,5.62,-.31],[30,3.03,-.53],[34,.5,-.3]];
function craneLowerY(z){
 if(z<=craneLower[0][0])return craneLower[0][1];
 for(let i=1;i<craneLower.length;i++){
  const [b,yb,sb]=craneLower[i];if(z>b)continue;
  const [a,ya,sa]=craneLower[i-1],d=b-a,t=(z-a)/d;
  return mix(ya,yb,t*t*(3-2*t))+d*t*(1-t)*((1-t)*sa-t*sb);
 }
 return .5;
}
function craneTailTip(h){return h<0?42.9:43.8}
function craneTailY(h,z){
 const tip=craneTailTip(h);
 if(z<=tip)return 5.72;
 // Invert the same cubic used for the lower edge of the navy tail wedge.
 const cubic=(a,b,c,d,t)=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t);
 let a=0,b=1;
 for(let i=0;i<16;i++){
  const t=(a+b)/2;if(cubic(tip,45,50.7,55.8,t)<z)a=t;else b=t;
 }
 return cubic(5.72,4.06,2.69,2.67,(a+b)/2);
}
// The anniversary mark is drawn as one piece, rather than typeset as 100.
// Local coordinates are upright, with the crane crossing the 1 and first zero.
// The same paths are used on the side and on the independently mapped belly.
function centuryMark(cx,x,y,w,height,color){
 // Top-down reference grid. Leave the ground visible between the bird and
 // both cut strokes, even where the background changes from white to navy.
 cx.save();cx.translate(x,y+height);cx.scale(w/1028,-height/504);cx.fillStyle=color;
 const fill=d=>cx.fill(new Path2D(d),'evenodd');
 fill('M96 112 L204 181 V502 H96 Z');
 fill(`M235 196 Q291 224 342 239 V311 C342 429 511 429 511 311 V191
       Q511 144 474 117 L550 43 Q619 97 619 191 V311
       C619 569 235 569 235 311 Z`);
 fill(`M644 191 C644 -64 1028 -64 1028 191 V313 C1028 568 644 568 644 313 Z
       M752 191 C752 78 920 78 920 191 V313 C920 426 752 426 752 313 Z`);
 // Beak, neck, four swept feathers and the narrow trailing point.
 fill(`M0 9 L39 26 52 15 176 73 169 80 105 52 99 58
       C185 116 255 119 307 14 Q394 4 523 27 L510 40 Q446 28 376 26
       L370 36 Q437 37 501 49 L488 62 Q425 52 362 50
       L354 61 Q413 60 479 70 L466 83 Q406 74 342 76
       L332 87 Q397 83 456 91 L444 104 Q332 89 263 134
       Q321 193 424 199 L404 219 C216 183 143 81 0 25 Z`);
 cx.restore();
}
const portCentury=[40.85,3.16,10.55,5.02];
function craneCentury(h,{cx,rect,text,poly,img}){
 const snow=jubileeWhite,tint=jubileeSilver;
 rect(-1,0,80,12,jubilee);
 // D-ABYN's white XXL crane: the leading feather threads the upper-deck
 // windows; the long underside edge wraps around the wing/body fairing.
 cx.beginPath();cx.moveTo(8.2,9.55);cx.lineTo(13.1,9.24);cx.lineTo(14.6,9.46);
 cx.bezierCurveTo(18.1,9.2,24.9,8.66,29.2,8.18);cx.lineTo(28.6,7.79);
 cx.bezierCurveTo(26.2,7.83,23.8,8.12,21,8.36);cx.lineTo(20.35,8.11);
 cx.bezierCurveTo(25.2,7.02,29.9,6.85,33.8,7.13);cx.bezierCurveTo(38.2,7.44,40.1,8.55,39.1,10.1);
 cx.lineTo(77,11);cx.lineTo(77,.5);cx.lineTo(34,.5);
 for(let z=34;z>9.45;z-=.16)cx.lineTo(z,craneLowerY(z));
 cx.lineTo(9.45,craneLowerY(9.45));cx.closePath();cx.fillStyle=snow;cx.fill();
 // Taper the navy tail into the white midsection instead of cutting it off
 // with a vertical seam. The number and years straddle this colour break.
 const tip=craneTailTip(h);
 cx.beginPath();cx.moveTo(tip,5.72);cx.bezierCurveTo(46.1,8.05,51.8,8.8,59.8,9.28);
 cx.lineTo(78,11);cx.lineTo(78,2.9);cx.bezierCurveTo(66,3.3,60,2.65,55.8,2.67);
 cx.bezierCurveTo(50.7,2.69,45,4.06,tip,5.72);cx.closePath();cx.fillStyle=jubilee;cx.fill();
 if(h<0){
  // Port anniversary mark; the starboard side has the paired years instead.
  centuryMark(cx,...portCentury,tint);
 }else{
  // Starboard: years only, with their order readable from outside.
  text('1926',50.35,5.89,7.48,2.86,tint,'900 120px Arial');
  rect(45.9,4.65,.14,2.48,tint);
  text('2026',41.47,5.89,7.46,2.86,tint,'900 120px Arial');
 }
 stencil(cx,'lh',snow,12.45,5.24,3.45,.66,h);img('bird',6.06,7.25,.85,.85);
 text('Boeing 747-8',11.42,4.69,1.72,.155,snow);text('Niedersachsen',11.48,4.46,1.84,.159,snow);
 for(const z of ports.slice(0,2))rect(z+.62,5.82,.24,.31,'#f1b118');
 // Same physical order on both sides; all characters remain upright.
 text('D-ABYN',56.86,5.26,2.25,.34,snow);
 rect(58.24,5.1,.56,.34,'#c4c8c5');rect(58.9,5.1,.56,.34,'#c4c8c5');
 for(let j=0;j<3;j++)rect(58.26,5.32-j*.101,.52,.101,['#17181c','#d51d2a','#edb72d'][j]);
 rect(58.92,5.12,.52,.30,'#153b80');cx.fillStyle='#efc843';
 for(let j=0;j<12;j++){const a=j*tau/12;cx.beginPath();cx.arc(59.18+.092*Math.cos(a),5.27+.092*Math.sin(a),.009,0,tau);cx.fill()}
 // Small Star Alliance badge aft of the flight deck, above the crane roundel.
 for(let j=0;j<5;j++){
  cx.save();cx.translate(7.27,9.09);cx.rotate(j*tau/5);
  poly(snow,[0,.305],[-.149,.125],[.008,.145]);poly('#9ca6b5',[0,.305],[.116,.061],[.008,.145]);cx.restore();
 }
 text('STAR ALLIANCE',7.27,8.69,.89,.067,snow);
}
function sfMark(c,r,inverse){
 c.save();c.scale(r,r);const ink=inverse?'#fafafa':'#14171d';c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=.205;
 for(let i=0;i<4;i++){c.beginPath();c.arc(0,0,.91,i*PI/2-.723,i*PI/2+.723);c.stroke()}
 c.beginPath();c.moveTo(-.09,-.34);c.bezierCurveTo(-.63,-.62,-.76,-.01,-.33,.058);c.bezierCurveTo(.02,.12,-.29,.43,-.59,.22);c.lineTo(-.59,.39);c.bezierCurveTo(-.03,.65,.13,-.01,-.29,-.095);c.bezierCurveTo(-.64,-.18,-.36,-.40,-.09,-.18);c.fill();
 c.fillRect(.06,-.41,.154,.85);c.fillRect(.06,-.41,.53,.15);c.fillRect(.06,-.075,.35,.143);
 c.fillStyle=scarlet;c.beginPath();c.arc(.47,.155,.137,0,tau);c.fill();c.restore();
}
function sfRoundel({cx,center},z,y,r,inverse){center(z,y,()=>sfMark(cx,r,inverse))}
// Use the same rising red boundary on the projected fuselage and fin textures.
function sfFinRoot(cx){
 cx.beginPath();cx.moveTo(62,8.28);cx.bezierCurveTo(67,8.67,70,9.65,74,11.92);
 cx.lineTo(74,8.54);cx.lineTo(62,8.28);cx.fillStyle=scarlet;cx.fill();
}
function sfCargo(h,tools){
 const {cx,text}=tools,night='#181b21',white='#f8f9fa';
 // B-2423 departure, port side. Cubic controls [station, reference height, local width]
 // in metres. Both edges use the same stations so a taper cannot invert on a bend.
 function ribbon(path,ink,top,bottom){
  const edge=(p,k)=>[p[0],k===null?0:p[1]-p[2]*k];
  cx.beginPath();cx.moveTo(...edge(path[0],top));
  for(let i=3;i<path.length;i+=3)cx.bezierCurveTo(...edge(path[i-2],top),...edge(path[i-1],top),...edge(path[i],top));
  cx.lineTo(...edge(path[path.length-1],bottom));
  for(let i=path.length-4;i>=0;i-=3)cx.bezierCurveTo(...edge(path[i+2],bottom),...edge(path[i+1],bottom),...edge(path[i],bottom));
  cx.closePath();cx.fillStyle=ink;cx.fill();
 }
 // The nose comb stays level through Door 1L. Its white gaps climb ABOVE the red
 // at the wing and pinch out against the crown, not under the stabilizer.
 const upper=[[-1,4.55,1],[6,4.55,1],[12,4.55,1],[17,4.55,1],
  [23,4.55,1],[28,5.02,1.06],[36,6.12,1.06],
  [44,7.22,1.06],[48,7.91,.77],[54,8.39,.43],
  [57,8.63,.26],[59,8.92,0],[61,9.4,0],
  [63,9.88,0],[69,10,0],[77,10,0]];
 ribbon(upper,night,0,null);
 const grey=cx.createLinearGradient(12,0,55,0);
 grey.addColorStop(0,'#484a4d');grey.addColorStop(.55,'#93979c');grey.addColorStop(1,'#55585e');
 const rim=[.15,.15,.15,.15,.15,.43,.44,.45,.30,.13,.045,0,0,0,0,0];
 ribbon(upper.map(([z,y],i)=>[z,y,rim[i]]),grey,-1,0);
 for(const [a,b] of [[0,.18],[.32,.47],[.65,.77]])ribbon(upper,white,a,b);
 // One red flank from behind the nose gear to the APU. Its slope levels off
 // aft of the cargo door, leaving a narrow black margin below the cone.
 const red=[[7.8,2.24,0],[12,2.91,.43],[17,2.92,.55],[22,3.05,.56],
  [29,3.232,.574],[34,4.16,.62],[42,5.72,.66],
  [50,7.28,.70],[52,7.55,.70],[58,8.02,.74],
  [64,8.49,.78],[69,8.76,.85],[75,9.06,.9]];
 ribbon(red,scarlet,0,1);
 sfFinRoot(cx);
 // Separate silver / white / white / graphite fan BELOW the red. Offset its
 // top edge from the red underside; compress the fan as the tailcone narrows.
 const spread=[0,0,0,0,.05,.53,.87,1.13,1.09,1.04,.96,.78,.61];
 const lower=red.map(([z,y,w],i)=>[z,y-w-.37*spread[i],spread[i]]);
 for(const [color,a,b] of [['#a5a9ae',0,.38],[white,.61,.77],['#e1e4e7',.98,1.16],['#60646b',1.48,1.96]])ribbon(lower,color,a,b);
 // The roundel leads towards the nose on both sides, titles follow aft.
 const logo=13.05,label=19.55;
 sfRoundel(tools,logo,6.79,1.61,false);
 text('AIRLINES',label,7.56,7.84,1.05,'#16191e','italic 900 120px Arial');
 Array.from('顺丰航空').forEach((ch,j)=>text(ch,label-h*(j-1.5)*2.23,5.98,1.36,1.02,'#181b21','bold 120px "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'));
 text('BOEING 747-8F',6.35,5.18,2.24,.18,sfInk,'italic bold 120px Arial');
}

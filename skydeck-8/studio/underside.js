// Underside atlas and independent, static gear-up/gear-down geometry.
// The side livery is height-projected and stretches at the keel. Remap only
// the lowest section by actual ring index, reusing the original face normals.
const sectionLayers=new WeakMap();
const ventralPaint=paint.clone(),doorLining=material(0x8a9188,.29,.58),
      cable=material(0x282c30,.09,.59),pipeAlloy=material(0xb9c0c0,.58,.32),
      amberBand=material(0xd99d51),bayTrim=material(0x626c6d,.26,.53);
function copiedFaces(parent,src,indices,mat,atlas=0){
 // Keep the freight cheatlines continuous across the moving belly panels.
 if(atlas&&typeof bodyFreighter!=='undefined'&&bodyFreighter&&typeof shell!=='undefined'){mat=shell[atlas];atlas=0}
 const a=src.attributes,g=new T.BufferGeometry(),ids=new Map(),pos=[],nor=[],uv=[],idx=[];
 for(const old of indices){
  if(!ids.has(old)){
   ids.set(old,ids.size);const z=a.position.getZ(old);
   pos.push(a.position.getX(old),a.position.getY(old),z);
   nor.push(a.normal.getX(old),a.normal.getY(old),a.normal.getZ(old));
   if(atlas)uv.push((z-17.6)/30.72,.5+atlas*(160-old%161)/131.072);
   else uv.push(a.uv.getX(old),a.uv.getY(old));
  }
  idx.push(ids.get(old));
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 return mesh(parent,g,mat);
}
// Three shallow submerged inlets: a pair to port and one to starboard.
// The coordinates are photo estimates, not a measured duct layout.
const scoops=[{h:-1,t:.693,z:25.79,L:1.48},{h:-1,t:.586,z:26.36,L:1.30},{h:1,t:.642,z:25.86,L:1.55}];
function intakeWidth(u){return .003+.019*(u*u*(2.17-1.17*u))}
function cutRamps(parent,g,h){
 const a=g.attributes.position;
 // Refine only the forward shoulders. Interpolate the original rim samples
 // so the duct insert and shell share their full boundary, even at the lip.
 const step=8,nu=14,nv=17;
 const patch=sheet(parent,ventralPaint,nu*step,nv*step,(u,v)=>{
   const i=Math.min(nu-1,Math.floor(nu*u)),j=Math.min(nv-1,Math.floor(nv*v));
   const k=(i+160)*161+j+123,s=u*nu-i,r=v*nv-j;
   const get=n=>V().fromBufferAttribute(a,n);
   const p=get(k).lerp(get(k+161),s).lerp(get(k+1).lerp(get(k+162),s),r);
   const t=(123+nv*v)/80-1;
   for(const b of scoops){
    if(b.h!==h)continue;
    const f=(p.z-b.z)/b.L+1;if(f<=0||f>=1.035)continue;
    const edge=Math.abs(t-b.t)/intakeWidth(clamp(f));
    const depth=.107*f*f*smooth((1-edge)/.26)*smooth((1.035-f)/.064);
    p.x-=h*depth*.72;p.y+=depth*.69;
   }
   return [p.x,p.y,p.z,(p.z-17.6)/30.72,.5+h*(1-t)/1.6384];
 },h<0);
 // Interpolate original normals along the perimeter for a smooth join.
 const N=patch.geometry.attributes.normal;
 for(let i=0;i<=nu*step;i++)for(let j=0;j<=nv*step;j++){
  if(i&&i<nu*step&&j&&j<nv*step)continue;
  const k=(160+Math.floor(i/step))*161+123+Math.floor(j/step),n=g.attributes.normal;
  const q=V().fromBufferAttribute(n,k).lerp(V().fromBufferAttribute(n,k+(i%step?161:1)),((i%step)||(j%step))/step).normalize();N.setXYZ(i*(nv*step+1)+j,q.x,q.y,q.z);
 }
}
function mapBelly(parent,half,h){
 const g=half.geometry,tri=g.index.array,skin=[],rest=[];
 for(let k=0;k<tri.length;k+=3){
  const a=tri[k],b=tri[k+1],c=tri[k+2],i=Math.floor(Math.min(a,b,c)/161),j=Math.min(a%161,b%161,c%161);
  if(i>=160&&i<174&&j>=123&&j<140)continue;
  (i>=137&&i<250&&j>=96?skin:rest).push(a,b,c);
 }
 g.setIndex(rest);copiedFaces(parent,g,skin,ventralPaint,h);cutRamps(parent,g,h);
}
const keelTextures=new Map();
function makeKeelTexture(century=false){
 if(typeof document==='undefined')return;
 if(keelTextures.has(century)){
  ventralPaint.map=keelTextures.get(century);return;
 }
 const c=document.createElement('canvas');c.width=4096;c.height=2048;
 const ctx=c.getContext('2d');ctx.fillStyle=century?jubilee:'#fff';ctx.fillRect(0,0,c.width,c.height);
 ctx.setTransform(4096/30.72,0,0,-125,-17.6*4096/30.72,1024);
 if(century){
  // Find where the side-projected lower edge crosses each barrel section,
  // then convert the angle to the angular UVs used by the belly and doors.
  function atlasY(z,y){
   let a=PI/2,b=PI;
   for(let j=0;j<18;j++){
    const mid=(a+b)/2;if(section(z,mid)[1]>y)a=mid;else b=mid;
   }
   // 160 meridians per half, each 1/8 atlas unit (see copiedFaces).
   return Math.min(8.2,20*(1-(a+b)/2/PI));
  }
  const start=17.6,end=start+30.72;
  for(const side of [-1,1]){
   const low=[],high=[];
   for(let i=0;i<=256;i++){
    const z=mix(start,end,i/256),tail=craneTailTip(side);
    const outer=z<tail?8.2:atlasY(z,craneTailY(side,z));
    // Leave the side projection intact at the atlas edge, but carry a rounded
    // navy field along the centre of the belly for the anniversary mark.
    // A half ellipse gives a broad, blunt end rather than a pointed tip.
    const aft=Math.max(0,(z-43.2)/3.95);
    const field=4.45*smooth((z-19.5)/5.5)*Math.sqrt(Math.max(0,1-aft*aft));
    const inner=Math.min(outer,Math.max(z>=34?0:atlasY(z,craneLowerY(z)),field));
    low.push([z,side*inner]);high.push([z,side*outer]);
   }
   ctx.beginPath();ctx.moveTo(...low[0]);
   for(const edge of [low,high.reverse()])for(const pt of edge)ctx.lineTo(...pt);
   ctx.closePath();ctx.fillStyle=jubileeWhite;ctx.fill();
  }
  // The port 100 crosses onto the angular atlas below meridian 96. Warp
  // the side artwork along the same meridians as the mesh (including the
  // wing fairing), keeping its holes transparent over both base colours.
  const [left,sill]=portCentury,scale=c.width/30.72;
  const first=Math.floor((left-start)*scale),band=document.createElement('canvas');
  band.width=c.width-first;band.height=320;
  const ink=band.getContext('2d');
  ink.setTransform(scale,0,0,-125,-start*scale-first,band.height+sill*125);
  centuryMark(ink,...portCentury,jubileeSilver);
  const src=ink.getImageData(0,0,band.width,band.height).data;
  const strip=ctx.getImageData(first,1024,band.width,1024),dst=strip.data;
  for(let x=0;x<band.width;x++){
   const z=start+(x+first+.5)/scale;
   let prev=section(z,PI)[1];
   for(let j=1;j<=66;j++){
    const next=section(z,PI*(1-j/160))[1];
    for(let r=Math.round((j-1)*125/8);r<Math.min(1024,Math.round(j*125/8));r++){
     const y=mix(prev,next,(r+.5)*8/125-j+1);
     const row=Math.floor(band.height-(y-sill)*125);
     if(row<0||row>=band.height)continue;
     const a=4*(row*band.width+x),b=4*(r*band.width+x);
     for(let k=0;k<3;k++)dst[b+k]=mix(dst[b+k],src[a+k],src[a+3]/255);
    }
    prev=next;
   }
  }
  ctx.putImageData(strip,first,1024);
  // Longitudinal reading direction, centered on the UV seam. Gear doors use
  // this very same atlas, so the artwork follows them when the gear is closed.
  // Viewed from below the transverse UV axis is reversed: keep the bird above
  // the numerals rather than reflecting the design across the centreline.
  centuryMark(ctx,29.6,3.4,12.2,-6.8,jubileeWhite);
 }
 let seed=74816;const rnd=()=>((seed=48271*seed%2147483647)/2147483647);
 function arc(path,width=.009,ink='#443e353f',dotSpacing=0){
  ctx.beginPath();for(const pt of path)ctx.lineTo(...pt);ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();
  if(dotSpacing)for(let k=1;k<path.length;k++){
   const [x,y]=path[k-1],a=path[k][0]-x,b=path[k][1]-y,L=Math.hypot(a,b);
   for(let j=.04;j<L;j+=dotSpacing){const s=x+(a*j-b*.032)/L,t=y+(b*j+a*.032)/L;
    ctx.fillStyle='#4d473e57';ctx.beginPath();ctx.arc(s,t,.008,0,tau);ctx.fill();}
  }
 }
 function soft(x,y,w,height,opacity){
  ctx.save();ctx.translate(x,y);ctx.scale(w,height);const wash=ctx.createRadialGradient(0,0,0,0,0,1);
  wash.addColorStop(0,`rgba(89,79,68,${opacity})`);wash.addColorStop(1,'rgba(84,77,62,0)');ctx.fillStyle=wash;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Tonal changes along the replaceable panels; keep the centreline continuous.
 for(const s of [-1,1]){
  ctx.save();ctx.scale(1,s);
  const cuts=[23.75,25.12,26.51,27.86,29.27,30.34,31.66,33.04,34.37,37.67,40.16,41.46,42.6,43.52];
  for(let i=0;i<cuts.length-1;i++){
   const x=cuts[i],w=cuts[i+1]-x;
   for(const [y,H] of [[.085,1.97],[2.06,.41],[2.48,.57],[3.06,1.64]]){
    if(i>7&&i<11&&y<3.06)continue;
    ctx.fillStyle=`rgba(77,73,65,${.008+rnd()*.049})`;ctx.fillRect(x,y,w,H);
    arc([[x,y],[x,y+H]],.009,'#4e515331',.103);
    arc([[x,y],[x+w,y]],.011,'#4f52524d',.118);
   }
  }
  arc([[21.98,4.4],[23.16,4.73],[26.37,4.94],[33.67,4.96],[39.92,4.99],[43.36,4.66]],.015,'#272b374c',.124);
  arc([[22.25,4.3],[24.93,4.65],[33.31,4.68],[40.25,4.69],[43.65,4.42]],.009,'#5759573b');
  arc([[37.76,1.91],[40.11,1.91]],.009,'#584e4333',.094);
  arc([[22.77,2.55],[24.33,2.25],[34.2,2.25]],.019,'#5e616442',.085);
  arc([[24.74,1.86],[34.17,1.86]],.008,'#4443374e',.095);
  arc([[34.45,.19],[34.45,1.91],[34.68,2.18],[36.41,2.18],[37.55,1.22]],.012,'#53535a43',.108);
  arc([[41.47,1.72],[42.28,1.63],[43.58,1.14],[44.62,.53]],.012,'#4c4b493b',.104);
  for(const x of [24.48,26.03,27.19,29.98,31.99,33.49,42.25]){
   ctx.strokeStyle='#5559526b';ctx.lineWidth=.008;ctx.strokeRect(x,2.6,.19,.172);
   ctx.fillStyle='#4543407b';ctx.fillRect(x+.041,2.659,.028,.052);
  }
  for(const x of [25.9,30.9,33.6,38.6,41.01])soft(x+.49,x<27?3.53:.87,1.6,.35,.135);
  for(let q=0;q<1350;q++){
   const x=22+22*rnd(),y=.045+4.81*rnd(),d=.03+rnd()**3*.61;
   ctx.fillStyle=`rgba(92,80,66,${rnd()*.061})`;ctx.fillRect(x,y,d,.006+.023*rnd());
  }
  for(const z of [25.21,26.93,29.44,32.96,41.43])soft(z,.082,1.06,.12,.061);
  ctx.restore();
 }
 for(const b of scoops){
   const yy=(1-b.t)*10*b.h;
   ctx.beginPath();
   for(const sign of [-1,1])for(let k=0;k<=48;k++){
    const f=sign<0?k/48:1-k/48;
    ctx.lineTo(b.z-b.L*(1-f),yy+sign*10*intakeWidth(f));
   }
   ctx.closePath();const g=ctx.createLinearGradient(b.z-b.L,0,b.z,0);
   g.addColorStop(0,'#c1c6ca');g.addColorStop(.81,'#6a737d');g.addColorStop(.936,'#25292d');g.addColorStop(1,'#161e24');
   ctx.fillStyle=g;ctx.fill();ctx.lineWidth=.012;ctx.strokeStyle='#48505a';ctx.stroke();
   soft(b.z+.35,yy,.65,.21,.24);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 keelTextures.set(century,map);ventralPaint.map=map;
 ventralPaint.roughness=paint.roughness;ventralPaint.needsUpdate=true;
}
// Inner structure is illustrative; no assumption of a fully simulated gear cycle.
function wellHardware(parent,at,u0,u1,v0,v1,roof,nose,openFore=false){
 const rails=[[at(u0,v0),at(u1,v0)],[at(u0,v1),at(u1,v1)],[at(u0,v0),at(u0,v1)],[at(u1,v0),at(u1,v1)]];
 const [a]=rails[0],op=rails[1];
 const cx=(a[0]+op[1][0])*.5,cz=(a[2]+op[1][2])*.5;
 for(const [k,[p,q]] of rails.entries()){
  if((nose&&k===1)||(openFore&&k===2)||Math.hypot(p[0]-q[0],p[2]-q[2])<.53)continue;
  const point=(u,v,off)=>{const x=mix(p[0],q[0],u),z=mix(p[2],q[2],u),len=Math.hypot(x-cx,z-cz)||1;
    return [x+(cx-x)*off/len,mix(mix(p[1],q[1],u),roof,v),z+(cz-z)*off/len]};
  for(const v of [.135,.86])line(parent,doorLining,.023,seq(10,t=>point(t,v,.025)),7);
  for(let n=1;n<6;n++){
   const u=n/6;line(parent,bayTrim,.021,[point(u,.11,.028),point(u,.88,.028)],7);
   oval(parent,metal,point(u,.12,.046),[.032,.032,.032],8);
  }
  if(k===1||k===2)continue;
  for(let r=0;r<(nose?2:4);r++){
   const v=.29+r*.105;
   line(parent,r===0||r===3?cable:pipeAlloy,.014,seq(21,t=>point(.035+t*.93,v+.16*smooth((t-.65)/.18),.078)),7);
   for(const t of [.185,.59,.88]){
    const y=v+.16*smooth((t-.65)/.18);
    line(parent,t===.59?amberBand:metal,.019,[point(.035+t*.93,y,.078),point(.035+t*.93+.014,y,.078)],7);
   }
  }
 }
}

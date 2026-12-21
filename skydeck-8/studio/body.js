// 747-8 passenger profile. D6-58326-3 Rev E, figs 2.2.2, 2.3.2, 2.5.2 & 2.7.1.
// z, half breadth, keel, maximum beam height, crown. Passenger model: the
// first stations are fitted to the side and plan views of 7478p3vue.dwg,
// scaled to 76.25 m and registered to the upper deck. Not OEM loft data.
// The lower line blends to our weight-on-wheels datum behind the radome.
const drawingSection=loft([
 [0,.0003,5.3906,5.391,5.3914],[.005,.032,5.322,5.391,5.460],
 [.018,.091,5.259,5.392,5.525],[.045,.174,5.180,5.393,5.606],
 [.10,.284,5.074,5.395,5.717],[.20,.422,4.938,5.401,5.860],
 [.40,.626,4.747,5.411,6.068],[.60,.795,4.601,5.425,6.231],
 [.82,.948,4.456,5.438,6.392],[1.136,1.116,4.267,5.451,6.601],
 [1.5,1.284,4.072,5.471,6.815],[2,1.478,3.835,5.496,7.072],
 // Ease out of the radome, then carry a straight rake through the centre post.
 [2.7,1.704,3.553,5.53,7.398],[3.2,1.852,3.378,5.553,7.622],
 [3.9,2.028,3.164,5.59,7.968],[4.05,2.064,3.124,5.60,8.061],
 [4.14,2.085,3.099,5.605,8.129],[4.21,2.101,3.081,5.61,8.192],
 [4.75,2.219,2.943,5.64,8.705],[5.00,2.271,2.885,5.653,8.942],
 [5.16,2.303,2.849,5.661,9.066],[5.38,2.345,2.804,5.67,9.196],
 [5.75,2.414,2.735,5.689,9.346],[6.15,2.485,2.671,5.706,9.49],
 [6.7,2.579,2.605,5.724,9.615],[7.7,2.719,2.501,5.751,9.731],
 [9,2.882,2.4,5.779,9.790],[10.5,3.029,2.331,5.799,9.809],
 [12,3.133,2.293,5.81,9.81],[14,3.226,2.27,5.82,9.81],
 [15.49,3.25,2.27,5.82,9.81],[22.9,3.25,2.27,5.82,9.81],
 [26,3.25,2.27,5.82,9.73],[29,3.25,2.27,5.82,9.54],[32,3.25,2.27,5.82,9.21],
 [35.4,3.25,2.27,5.82,8.96],[40,3.25,2.27,5.82,8.95],[50.8,3.25,2.27,5.82,8.95],
 [54,3.2,2.48,5.98,8.95],[57,3.1,2.97,6.20,8.95],[61,2.89,3.84,6.61,8.96],
 [64,2.44,4.50,6.93,9.12],[66,2.02,4.98,7.25,9.16],[69,1.54,5.64,7.46,9.08],
 [72,1.11,6.21,7.7,9.04],[73.6,.86,6.6,7.86,8.98],[74.15,.73,7.01,8.01,8.88],
 [74.22,.7,7.19,8.06,8.86]
]);
// Set on every build; switching variants requires rebuilding the entire aircraft.
let bodyFreighter=false;
// Fit the seam centre to the window belt without moving the windshield.
function cross(z,k){
 const v=drawingSection(z,k);
 // Approximate the short freighter upper deck, merging into the common crown.
 if(bodyFreighter&&k===4&&z>=16.5)
   return mix(v,8.95,smooth((z-16.5)/10)*(1-smooth((z-32)/8)));
 if(k===1||z>=4.12)return v;
 const lift=.179+(k===2?.037:k===4?-.037:0)*smooth(z/.67);
 return v+lift*(1-smooth((z-.87)/3.25));
}
// Consecutive meridian samples and skin inversions reuse the exact station.
// Do not quantize z: close stations at the radome are intentionally distinct.
let stationZ,stationVariant,stationWidth,stationMid,stationBottom,stationTop,stationDeck;
function section(z,a,d=0){
  if(z!==stationZ||bodyFreighter!==stationVariant){
    stationZ=z;stationVariant=bodyFreighter;
    stationWidth=cross(z,1);stationMid=cross(z,3);stationBottom=cross(z,2);stationTop=cross(z,4);
    stationDeck=smooth((z-3.7)/2.8)*(bodyFreighter?smooth((26.5-z)/9):smooth((35.4-z)/10.2));
  }
  const c=Math.cos(a),w=stationWidth,y=stationMid,b=stationBottom,top=stationTop,deck=stationDeck;
  // Flatten the shoulder tangent where the upper cabin meets the main cabin.
  const x=Math.sin(a)*(w*(1-.093*deck*Math.max(0,c)**3)+d);
  const base=y+c*((c>0?top-y:y-b)+d);
  if(z>20.6&&z<47&&a>PI/2)return fairSection(z,a,d,x,base);
  // The flight deck narrows above the radome. Blend the windshield shoulders
  // into the upper deck, without pinching the main-deck windows or door leaves.
  const shoulder=smooth((z-3.18)/1.42)*smooth((9.42-z)/3.03)*smooth((base-7.15)/1.29);
  const inset=.214+.031*smooth((z-5.12)/1.14)-.025*smooth((base-8.42)/.43);
  // Add roundness in the upper quarters while retaining beam and crown.
  const fullness=.235*smooth((z-.95)/1.55)*(1-smooth((z-3.05)/1.47))
      +.206*smooth((z-6.29)/1.73)*(1-smooth((z-8.1)/4.0));
  return [x*(1-inset*shoulder+fullness*Math.max(0,c)**2),base,z];
}
function skin(z,y,side,d=0){const mid=cross(z,3),c=(y-mid)/(y>mid?cross(z,4)-mid:mid-cross(z,2));
 let a=Math.acos(Math.max(-1,Math.min(1,c)));
 if(z>20.6&&z<47&&a>PI/2){
   let lo=PI/2,hi=PI;
   for(let i=0;i<16;i++) {a=(lo+hi)/2;if(section(z,a)[1]>y)lo=a;else hi=a}
 }
 return [side*(section(z,a)[0]+d),y,z]}
// §2.7.1 gives the main-deck door leaf and clear opening separately.
// Select one level ground attitude inside all five §2.3.2 sill envelopes.
const ports=[9.5,22.9,34.7,46.3,60.8];
const mainDeck={sill:5.005,width:1.19,opening:1.07,height:1.93,row:5.97};
// Upper-deck proportions and window pitch are photo estimates, not dimensioned in §2.7.
const upperDeck={sill:7.705,width:1.16,opening:1.05,height:1.82,row:8.54};
const upperExit=15.37, blankPanel=paint.clone(), blankSeal=nickel.clone();
// Visually fitted transverse seam, perpendicular to the centreline.
const radomeStation=1.018;
function addBody(parent,lacquer,rig=null,freighter=false){
 bodyFreighter=!!freighter;
 const noseVisor=freighter&&rig?rig.moving('cargo Nose',(node,s)=>{
  pivot(node,[0,8.10,4.00],[1,0,0],1.16*smooth(s.cargo));
 }):null;
 const rim=seq(208,t=>V(...section(radomeStation,t*tau,.0025))).slice(0,-1);
 const joint=new T.CatmullRomCurve3(rim,true,'centripetal');
 mesh(noseVisor||parent,new T.TubeGeometry(joint,208,.005,8,true),material(0x7a8390,.25,.43));
 if(noseVisor){
  // Sealed avionics bulkhead below cargo floor (y<4.92) & recessed main-deck hold above (D6-58326-3 §2.7.8).
  const cutAt=a=>4.02+.34*Math.sin(a*.88)+.16*smooth(a/PI);
  for(const s of [-1,1]){
   const bulkZ=a=>{const [,y]=section(4.2,a);return cutAt(a)+(y>4.92?.85:.05)};
   sheet(parent,cabinShade,1,36,(u,v)=>{const a=PI*v,z=bulkZ(a),[x,y]=section(z,a,-.035);return [s*x*u,y,z]},s>0);
   sheet(parent,lining,6,36,(u,v)=>{const a=PI*v,z=mix(cutAt(a)+.01,bulkZ(a),u),[x,y]=section(z,a,-.03);return [s*x,y,z]},s>0);
   sheet(noseVisor,jamb,1,28,(u,v)=>{const a=PI*v,z=cutAt(a)-.03,[x,y]=section(z,a,-.03);return [s*x*(.86+.14*u),y,z]},s<0);
   const base=[s*1.82,5.42,4.35],lug=[s*1.76,5.88,3.82];
   const jack=rig.moving(`Hinge ${s}-nose-visor`,(node,st)=>{
    node.visible=st.cargo>.02;
    const endP=V(...lug).applyQuaternion(noseVisor.quaternion).add(noseVisor.position),d=endP.clone().sub(V(...base));
    node.position.copy(V(...base)).lerp(endP,.5);node.scale.z=Math.max(.01,d.length());node.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());
   });
   panel(jack,metal,[0,0,0],[.055,.055,1]);
  }
  panel(parent,metal,[0,4.94,4.82],[3.52,.08,1.02]);
 }
 for(const h of [-1,1]){
  // Close spacing near the radome. Project the livery orthogonally, not by polar angle.
  const shellHalf=sheet(parent,lacquer[h],420,160,(u,v)=>{
    let z=74.22*(.5-.5*Math.cos(u*PI));const [x,y]=section(z,PI*v);
    return [h*x,y,z,z/74.22,(y-1)/9.8];
  },h<0);
  // Cut in the original surface grid, matching the sill samples of the doors.
  const articulated=!!sectionLayers.get(parent)?.rig;
  // The moving truck is wider than the old strut-only opening. The static
  // model retains its original pocket; the rig uses a shared, deeper bay.
  gearWell(parent,shellHalf,161,212,221,articulated?138:140,articulated?153:151,articulated?4.65:2.81);
  // Preserve the deployed strut opening; add stowage ahead of it, toward the radome.
  const noseStart=articulated?66:81,noseSplit=81,noseEnd=94,noseRim=articulated?146:151;
  gearWell(parent,shellHalf,161,noseStart,noseEnd,noseRim,160,3.49);
  // Widen the transfer opening to contain the wing-truck swept envelope.
  if(articulated)gearWell(parent,shellHalf,161,200,212,126,157,3.94);
  mapBelly(parent,shellHalf,h);
  bellyDetails(parent,h);
  const deployed=rig?.gearParts.noseLeg||sectionLayers.get(parent)?.open||parent;
  const station=i=>74.22*(.5-.5*Math.cos(i*PI/420));
  const doorLine=(z,t)=>{const [x,y]=section(z,PI*(1-t*(160-noseRim)/160),.009);return [x*h,y,z]};
  const noseStations=[...new Set([noseStart,noseSplit,noseEnd])].map(station);
  for(const z of noseStations)line(parent,lipMat,.008,seq(10,t=>doorLine(z,t)));
  const doorStation=t=>mix(station(noseStart),station(noseEnd),t);
  line(parent,lipMat,.009,seq(39,t=>doorLine(doorStation(t),1)));
  const closed=sectionLayers.get(parent)?.closed;
  if(closed)line(closed,lipMat,.008,seq(50,t=>doorLine(doorStation(t),.023)));
  // Two landing lamps inset in each root and twin nose taxi lights.
  const bulb=material(0xf6f2d7,.36,.095,{emissive:0x726543});
  for(const x of [5.1,5.745]){
    const z=24.5+(x-3.25)*.947,y=4.04+(x-3.25)*.048;
    for(const [mat,r,lift] of [[rubber,.148,.006],[metal,.115,.018],[bulb,.084,.027]]){
      const ring=oval(parent,mat,[h*(x+lift*.68),y-.06,z-lift*.73],[r,.74*r,.049],22);
      ring.rotation.y=-h*.758;
    }
  }
  panel(deployed,metal,[h*.137,1.572,7.63],[.284,.083,.135]);
  oval(deployed,rubber,[h*.197,1.561,7.576],[.119,.117,.12]);oval(deployed,bulb,[h*.197,1.561,7.49],[.097,.097,.05]);
  const plate=material(0xffffff,.07,.48);gearLabels[h]=plate;
  const front=rig?.gearParts[h<0?'noseLeft':'noseRight'];
  if(articulated)sheet(front.leaf,plate,12,6,(u,v)=>front.point(.24+.52*u,.79-.61*v,-.006));
  else sheet(front||deployed,plate,2,2,(u,v)=>[h*(.55+.21*(.753-.325*v)+.04),3.06-1.28*(.753-.325*v),7.175+1.125*u]);
  function path(mat,w,z1,z2,y,offset=.01){line(parent,mat,w,seq(32,t=>skin(mix(z1,z2,t),y,h,offset)))}
  // Recessed window seals, anodized trim & a separate curved, reflective pane.
  function windowAt(z,y,width,height,kind='cabin'){
    const plug=kind==='plug',power=kind==='door'?.45:.742;
    const edge=(u,s,d)=>{let a=u*tau;let val=x=>Math.sign(x)*Math.abs(x)**power;
      return skin(z+width*.5*s*val(Math.cos(a)),y+height*.5*s*val(Math.sin(a)),h,d)};
    sheet(parent,nickel,24,1,(u,v)=>edge(u,1.083-.085*v,.005+.007*v),h>0);
    sheet(parent,plug?blankSeal:rubber,24,1,(u,v)=>edge(u,1-.091*v,.012-.005*v),h>0);
    sheet(parent,plug?blankPanel:glass,24,2,(u,v)=>edge(u,.91*(1-v*.999),.007+.007*v),h>0);
  }
  // Place windows on a regular pitch, leaving service and galley blanks.
  // In particular, don't stretch a row until it hits a door surround.
  const rows=[ [2.112,13,[12]], [11.13,21,[1]], [23.94,15,[0,1,2,3,4]],
               [31.56,4,[0,2]], [35.96,19,[0,1,17,18]], [47.64,25,[0,1,2,3,22,23,24]] ];
  if(!freighter)for(const [start,count,blanks] of rows)for(let i=0;i<count;i++){
    const z=start+i*.508;
    if(ports.some(p=>Math.abs(z-p)<mainDeck.width/2+.23))continue;
    windowAt(z,mainDeck.row,.281,.376,blanks.includes(i)?'plug':'cabin');
  }
  // 747-8I: 10 windows ahead of the exit on either side; port stairwell has
  // two isolated aft windows, starboard has 16 continuous windows.
  // 747-8F (D6-58326-3 §2.2.1): 3 supernumerary windows per side, no forward cabin row.
  const upperRows=freighter?[[11.15,3]]:
    h<0?[[9.856,10],[16.395,15],[25.539,2]]:[[9.856,10],[16.395,16]];
  for(const [start,count] of upperRows){
    for(let i=0;i<count;i++)windowAt(start+i*.508,upperDeck.row,.267,.329);
  }
  // Rounded pressure-door perimeters and escape handles.
  function frame(z,y,w,H,r,m,t,dep){let pts=[];
   for(let n=0;n<4;n++)for(let i=0;i<=6;i++){
    const a=PI*.5*(n+i/6),dz=(n===0||n===3?1:-1)*(w*.5-r)+r*Math.cos(a),dy=(n<2?1:-1)*(H*.5-r)+r*Math.sin(a);
    pts.push(skin(z+dz,y+dy,h,dep));
    if(i===6){const N=n%2===0?8:14;for(let j=1;j<N;j++)pts.push(skin(z+(n%2?dz:dz*(1-j*2/N)),y+(n%2?dy*(1-j*2/N):dy),h,dep))}
   }pts.push(pts[0]);line(parent,m,t,pts);
  }
  function door(z,deck,number){
    const {sill,width:w,opening,height:H,row}=deck,upper=deck===upperDeck,y=sill+H/2;
    // Seal outside the clear opening; door windows follow the adjacent row datum.
    frame(z,y,w,H,.128,seam,.011,.014);
    const fixed=parent;
    if(rig)parent=makeDoor(fixed,shellHalf,h,z,y,w,H,rig,upper?'upper':'doors',number);
    frame(z,y,opening,H-.025,.109,nickel,.009,.017);
    frame(z,y,opening-.026,H-.05,.095,seam,.005,.016);
    if(!upper)windowAt(z+.208,row,.259,.367,'door');
    const lever=z-(upper?.337:.137);
    frame(lever,row-.018,.112,.492,.042,seam,.008,.017);
    line(parent,metal,.022,seq(14,t=>skin(lever,row-.238+t*.422,h,.038)),8);
    path(rubber,.013,lever-.084,lever+.084,row+.063,.047);
    for(const dy of [-.425,.435])path(metal,.018,z-w/2-.028,z-w/2+.042,y+dy,.021);
    path(seam,.028,z-w*.47,z+w*.47,sill+.011,.024);
    path(nickel,.011,z-w*.453,z+w*.453,sill+.053,.028);
    if(!upper)path(red,.009,z-.122,z+.122,row+.372,.016);
    parent=fixed;
  }
  // D6-58326-3 §2.7.1 Note (1): 1 passenger door (left side only) on 747-8F;
  // 10 passenger doors (5 each side) on 747-8I; starboard 8.0 m crew exit on 747-8F.
  if(!freighter)ports.forEach((z,i)=>door(z,mainDeck,i+1));
  else if(h===-1)door(ports[0],mainDeck,1);
  if(!freighter)door(upperExit,upperDeck,1);
  else if(h===1)door(8.0,{sill:7.82,width:.82,opening:.72,height:1.42,row:8.54},1);
  // Illustrative 134 x 120 inch main-deck cargo leaf, port side only.
  if(freighter&&h===-1){
    const z=50.9,w=3.40,H=3.05,y=5.005+H/2;
    frame(z,y,w,H,.18,seam,.018,.018);
    const fixed=parent;
    if(rig)parent=makeDoor(fixed,shellHalf,h,z,y,w,H,rig,'cargo',51);
    frame(z,y,w-.085,H-.085,.14,nickel,.014,.021);
    for(let i=-1;i<=1;i++)frame(z+i*w*.31,y-H*.38,.19,.073,.032,seam,.013,.02);
    parent=fixed;
  }
  if(h===1)for(const [z,w,H] of [[13.3,3.12,1.62],[50.67,3.12,1.62],[54.28,1.11,1.12]]){
    frame(z,3.89,w,H,.17,seam,.018,.018);
    const fixed=parent;
    if(rig)parent=makeDoor(fixed,shellHalf,h,z,3.89,w,H,rig,'cargo',Math.round(z));
    frame(z,3.89,w-.085,H-.085,.13,nickel,.014,.021);
    for(let i=-1;i<=1;i++)frame(z+i*w*.31,3.89-H*.35,.19,.073,.032,seam,.013,.02);
    parent=fixed;
  }
  addWindshield(parent,h,rig);
  if(freighter){
    // Nose cargo visor cut ahead of the windshield & nose well (D6-58326-3 §2.7.8).
    const noseCutZ=a=>4.02+.34*Math.sin(a*.88)+.16*smooth(a/PI);
    if(noseVisor){
      const g=shellHalf.geometry,pos=g.attributes.position,ix=g.index.array,visor=[],aft=[];
      for(let k=0;k<ix.length;k+=3){
        const a=ix[k],b=ix[k+1],c=ix[k+2],zc=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
        const ang=PI*((a%161+b%161+c%161)/3)/160;
        (zc<noseCutZ(ang)?visor:aft).push(a,b,c);
      }
      g.setIndex(aft);copiedFaces(noseVisor,g,visor,lacquer[h],0);
    }
    line(noseVisor||parent,seam,.013,seq(96,t=>{
      const a=PI*t,z=noseCutZ(a),[x,y]=section(z,a,.013);return [h*x,y,z];
    }),7);
  }
  // Pitot probes, TAT probes, static ports and skin joints.
  for(const [z,y] of [[3.53,5.02],[4.18,5.14],[5.54,4.55],[5.88,6.76]]){
   const host=noseVisor&&z<4.05?noseVisor:parent;
   const p=skin(z,y,h,.02);oval(host,nickel,p,[.032,.078,.16]);line(host,metal,.022,[p,[p[0]+h*.16,y,z-.05],[p[0]+h*.20,y,z-.35]],9)}
  {
   const zt=4.32,[xt,yt]=section(zt,.22,.015),pt=[h*xt,yt,zt];
   oval(parent,metal,pt,[.024,.032,.09]);line(parent,dark,.014,[pt,[h*(xt+.03),yt+.065,zt-.11]],7);
  }
  for(const z of [7.35,12.62,18.4,23.52,28.2,33.92,40,45.31,51.9,56.66,62.4,65.33,71.8]){
    // Do not draw the fuselage joint through the freighter cargo leaf.
    if(freighter&&h===-1&&z===51.9)continue;
    line(parent,materialJoint,.005,seq(88,t=>{const [x,y]=section(z,t*PI,.002);return [x*h,y,z]}));
  }
 }
 // Flight-deck overhead crew emergency escape hatch & external rescue handle (aft of cockpit header).
 {
   const zc=6.72,hw=.27,hl=.30;
   // Superellipse (n=5) keeps every straight edge densely sampled along the curved fuselage crown.
   line(parent,seam,.010,seq(64,t=>{
     const ang=t*tau,ca=Math.cos(ang),sa=Math.sin(ang);
     const dx=hw*Math.sign(ca)*Math.pow(Math.abs(ca),.36);
     const dz=hl*Math.sign(sa)*Math.pow(Math.abs(sa),.36),z=zc+dz;
     let lo=0,hi=.35;
     for(let k=0;k<16;k++){const m=(lo+hi)/2;if(section(z,m,0)[0]<Math.abs(dx))lo=m;else hi=m}
     const [x,y]=section(z,(lo+hi)/2,.011);
     return [dx<0?-x:x,y,z];
   }),6);
   const yLatch=cross(zc+.15,4);
   oval(parent,metal,[0,yLatch+.012,zc+.15],[.068,.014,.046],12);
   oval(parent,red,[0,yLatch+.018,zc+.15],[.046,.012,.024],10);
 }
 // APU tail pipe & lip
 sheet(parent,metal,36,4,(u,v)=>[.69*Math.sin(u*tau)*(1-v*.27),8.04+.83*Math.cos(u*tau)*(1-v*.35),74.17+v*.21]);
 oval(parent,dark,[0,8.04,74.315],[.565,.595,.059]);
 // Forward low-profile GPS/TCAS teardrop domes on upper-deck crown.
 for(const z of freighter?[10.65]:[10.65,13.45]){
   oval(parent,paint,[0,cross(z,4)-.01,z],[.095,.042,.22],18);
 }
 // Passenger 747-8I sculpted teardrop Ku/Ka-band SATCOM broadband radome & secondary aft antenna pod.
 if(!freighter){
   sheet(parent,paint,36,24,(u,v)=>{
     const t=v,z=mix(36.92,39.62,t);
     const env=Math.pow(Math.sin(PI*t),.68)*(1-.26*t);
     const w=.64*env,h=.31*env*(1+.14*Math.cos(PI*t));
     const a=u*tau,dx=w*Math.sin(a),baseY=cross(z,4)-.045-.035*(dx*dx);
     return [dx,baseY+Math.max(0,h*Math.cos(a)),z];
   });
   oval(parent,paint,[0,cross(45.25,4)-.02,45.25],[.18,.095,.59],28);
 }
 // Swept dorsal VHF/ATC blade antennas on aft spine ahead of the vertical fin dorsal fillet.
 for(const z of [48.85,56.15]){
   const y=cross(z,4);oval(parent,paint,[0,y,z],[.082,.050,.30]);
   sheet(parent,paint,8,6,(u,v)=>[(1-v*.63)*.036*Math.sin(u*tau),y+v*.42,z+v*.19+.15*Math.cos(u*tau)*(1-v*.53)]);
 }
 for(let [y,z] of [[9.81,20.2],[1.826,32.42]]){if(freighter&&y>5)y=cross(z,4);oval(parent,metal,[0,y,z],[.135,.055,.16]);oval(parent,red,[0,y+(y>5?.049:-.049),z],[.093,.069,.093])}
}
// Front and side silhouettes cross-checked against photos 001963945 and
// 001940573. Set the header in world height, NOT in fuselage polar angles.
const headerY=8.91;
function addWindshield(parent,h,rig=null){
  // Lower aft corner station, upper aft station, lower height at each post.
  const posts=[[5.195,5.512,8.432],[5.92,5.735,8.354],[6.385,6.085,8.265]];
  const lower=u=>u<.32?mix(8.346,8.284,u/.32):mix(8.284,8.432,(u-.32)/.68);
  // A front pane spans in X, whereas its neighbours wrap aft in Z. Invert
  // the tapered nose at each sample rather than cutting through the shell.
  function point(n,u,v,d){
    const B=posts[n],A=posts[n-1],right=mix(B[0],B[1],v);
    const y=mix(n?mix(A[2],B[2],u):lower(u),headerY,v);
    let x,z;
    if(n===0){
      x=mix(.013,skin(right,mix(B[2],headerY,v),1)[0],u);
      let left=3.68,end=right;
      for(let i=0;i<23;i++){
        const mid=(left+end)/2;
        if(skin(mid,y,1)[0]<x)left=mid;else end=mid;
      }
      z=(left+end)/2;
    }else{
      z=mix(mix(A[0],A[1],v),right,u);x=skin(z,y,1)[0];
    }
    const f=smooth(x/1.15);
    return [h*(x+d*f),y,z-d*(1-.84*f)];
  }
  for(let n=0;n<3;n++){
    // Recessed glass aperture, pale structural posts, dark edge seals. The
    // two inner glass edges leave a wider centre mullion for the wipers.
    const margin=n===0?.049:n===1?.145:.078;
    function patch(mat,left,right,bottom,top,d){
      const rows=n===0?32:16;
      sheet(parent,mat,rows,12,(u,v)=>{
        const round=.042,dy=Math.max(0,Math.abs(v-.5)-(.5-round));
        // Shared frame corners meet exactly; only the glass and seal are rounded.
        const corner=mat===nickel?0:(round-Math.sqrt(Math.max(0,round*round-dy*dy)))*.56;
        const s=mix(left+corner,1-right-corner,u);
        const low=n?mix(posts[n-1][2],posts[n][2],s):lower(s);
        // Physical top inset in metres keeps the glass and its frame parallel.
        return point(n,s,mix(bottom,1-top/(headerY-low),v),d);
      },h>0);
    }
    patch(nickel,0,0,0,0,.010);
    const postInset=n===0?.04:n===1?.126:.046;
    patch(rubber,margin,postInset,.05,.026,.018);
    patch(glass,margin+.018,postInset+.022,.079,.042,.023);
    if(n===0){
      // Two straight sections below the front glass meet at the shallow V.
      for(const [l,r] of [[.04,.314],[.328,.983]])
        line(parent,seam,.009,seq(16,t=>point(0,mix(l,r,t),.004,.032)),7);
      if(rig){bladeMotion(rig,h,point);continue}
      line(parent,dark,.015,seq(15,t=>point(0,.193+.724*t,-.041+.024*t,.052)),7);
      line(parent,seam,.012,seq(12,t=>point(0,.13+.457*t,-.175+.155*t,.056)),6);
      oval(parent,nickel,point(0,.128,-.17,.056),[.034,.027,.034]);
    }
  }
}
const gearLabels={},cowling=paint.clone();
const materialJoint=material(0x8d9ba7,.34,.46,{transparent:true,opacity:.38,depthWrite:false});

// 747-8I lower centre section. Units: m, origin beneath the radome.
// Gear footprint from Boeing D6-58326-3, §7.2. §2.2.2 rounded track
// dimensions differ by 1 cm. Use §7.2 consistently for all four bogies.
const trucks={wing:{x:5.5,z:7.74+28.12},body:{x:1.92,z:7.74+28.12+3.07}};
// Parameter runs from the maximum beam to the keel. The lower fillet is
// concave near the wing, then turns into a broad shallow transverse belly.
// The formerly radial expansion left a round tube with no wing-root shoulder.
const lowerContour=loft([
 [0,3.25,5.82],[.086,3.223,5.344],[.141,3.188,5.067],
 [.183,3.277,4.885],[.228,3.659,4.74],[.295,4.155,4.467],
 [.35,4.32,4.045],[.404,4.282,3.538],[.483,4.025,3.073],
 [.573,3.51,2.819],[.626,3.296,2.633],[.712,2.942,2.193],
 [.75,2.737,2.036],[.8,2.305,1.916],[.89,1.22,1.855],
 [.96,.465,1.836],[1,0,1.833]
]);
// Longitudinal guide rails taken from the visible side breaks on D-ABYO
// and D-ABYF. Each profile station has its own leading / trailing intersection
// with the pressure shell. The underside does not taper like a scaled cylinder.
const edgeStations=loft([
 [0,28.7,38.5],[.14,26.6,39.75],[.203,24.65,41.02],
 [.294,22.78,42.88],[.39,21.37,44.27],[.455,20.99,45.04],
 [.512,21.064,45.36],[.59,21.51,45.21],[.69,22.32,44.65],
 [.76,22.91,44.31],[.85,23.47,44.01],[1,23.87,43.85]
]);
// station, additional half breadth at shoulder, crown change, keel depth correction
const fairRails=loft([
 [20.6,-.74,-.17,.085],[22.25,-.535,-.11,.061],[24.25,-.274,-.025,.028],
 [26.25,-.09,.014,.003],[30.6,.032,.044,-.009],[34.25,.017,.022,-.005],
 [36.96,0,0,0],[40.27,0,0,0],[41.5,-.087,-.078,.009],
 [43.1,-.362,-.23,.062],[45.38,-.84,-.41,.12],[47,-.92,-.43,.14]
]);
function fairSection(z,a,d,x,y){
 const t=clamp(2*a/PI-1),lead=edgeStations(t,1),aft=edgeStations(t,2);
 const lower=smooth((t-.55)/.22);
 const nose=smooth((z-lead+.38)/mix(2.85,3.46,lower));
 const tail=smooth((aft-z+.48)/mix(3.24,3.89,lower));
 const sideBlend=nose*tail;
 const vertical=smooth((z-21.16)/5.6)*smooth((45.85-z)/5.52);
 const shoulder=smooth((t-.13)/.195)*(1-smooth((t-.44)/.295));
 const targetX=lowerContour(t,1)+shoulder*fairRails(z,1)+d*Math.sin(a);
 const targetY=lowerContour(t,2)+d*Math.cos(a)+shoulder*fairRails(z,2)+lower*fairRails(z,3);
 const yy=mix(y,targetY,vertical);
 // Preserve the broad, shallow centre section and finite crease where the
 // forward and aft lobes land on the fuselage, not a box at the wing root.
 return [mix(x,targetX,sideBlend),yy,z];
}
const bayInside=material(0x434949,.13,.72),bayBeam=material(0x747b74,.25,.6),
  lipMat=material(0x707b86,.21,.52),jointMat=material(0x7c8995,.14,.58),
  hatchSeal=material(0x51484a,.22,.56),latchMark=material(0xa34634,.18,.41);
// Soft contact shading at the wing fillet and landing-gear recesses. Apply
// after batching so this stays in the GLB without changing shared materials.
const occlusionSets=[];
function gearShading(up){
 for(const [attr,normal,stowed] of occlusionSets){attr.array.set(up?stowed:normal);attr.needsUpdate=true}
}
function shadeUnderside(root,shell){
 for(const part of root.children){
  if(!part.isMesh)continue;
  const bodySkin=Object.values(shell).includes(part.material)||part.material===ventralPaint;
  const wingDoor=root.name==='Closed doors'&&part.material.userData.isWingDoor;
  if(!bodySkin&&root.name!=='Wing'&&!wingDoor)continue;
  const p=part.geometry.attributes.position,colors=new Float32Array(3*p.count),clean=new Float32Array(3*p.count);
  let needsSwitch=false;
  if(!bodySkin)part.material=part.material.clone();
  part.material.vertexColors=true;
  const sq=a=>a*a;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    const rootBand=smooth((z-24)/3)*smooth((41.1-z)/2.8);
    let light=1-rootBand*.33*Math.exp(-sq((x-4.06)/1.05)-sq((y-3.49)/1.13));
    if(y<3.15)light-=.094*smooth((3.15-y)/1.15)*rootBand;
    clean.set([light,light,light],3*i);
    if(root.name!=='Closed doors'&&z>30&&z<45&&y<4.3&&x<9){
     needsSwitch=true;
     for(const {x:cx,z:cz} of Object.values(trucks)){
      const r=sq(Math.max(0,Math.abs(x-cx)-.53)/.72)+sq(Math.max(0,Math.abs(z-cz)-.78)/.83);
      light-=.42*Math.exp(-r)*smooth((4.3-y)/.65);
     }
    }
    light=Math.max(.22,light);colors.set([light,light,light],3*i);
  }
  part.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  if(needsSwitch)occlusionSets.push([part.geometry.attributes.color,colors.slice(),clean]);
 }
}
const bodyDoorSplit=(v0,v1,articulated)=>Math.round((v0+v1)/2)+(articulated?1:0);
// Remove a rectangular sub-grid from an indexed surface, retaining the exact
// rim samples. Stitch sidewalls to the cut instead of painting a black rectangle.
function gearWell(parent,surface,stride,u0,u1,v0,v1,roof){
 const g=surface.geometry,p=g.attributes.position,src=g.index.array,kept=[],lids=[];
 const layers=sectionLayers.get(parent),nose=roof===3.49,wing=stride!==161;
 const transfer=!wing&&!nose&&roof===3.94;
 // Approximate common-bay headroom for the swept trucks and nose tyres.
 if(nose&&layers?.rig)roof=4.35;
 if(transfer)roof=5.7;
 const at=(i,j)=>V().fromBufferAttribute(p,i*stride+j).toArray();
 for(let k=0;k<src.length;k+=3){
   const i=src[k],j=src[k+1],l=src[k+2];
   const u=Math.min(Math.floor(i/stride),Math.floor(j/stride),Math.floor(l/stride)),v=Math.min(i%stride,j%stride,l%stride);
   if(u<u0||u>=u1||v<v0||v>=v1)kept.push(i,j,l);else lids.push(i,j,l);
 }
 g.setIndex(kept);
 if(layers){
   const side=Math.sign(at(u0,v0)[0]);
   const capMaterial=wing?surface.material.clone():nose?surface.material:ventralPaint;
   if(wing)capMaterial.userData.isWingDoor=true;
   if(layers.rig)wellLeaves(layers,g,lids,stride,u0,u1,v0,v1,at,capMaterial,side,nose,wing);
   else copiedFaces(layers.closed,g,lids,capMaterial,wing||nose?0:side);
   if(layers.rig&&(transfer||wing))strutPassage(layers,surface,side,wing);
   parent=layers.open;
 }
 const rim=[];
 for(let i=u0;i<u1;i++)rim.push(at(i,v0));
 for(let j=v0;j<v1;j++)rim.push(at(u1,j));
 for(let i=u1;i>u0;i--)rim.push(at(i,v1));
 for(let j=v1;j>v0;j--)rim.push(at(u0,j));
 rim.push(rim[0]);
 if(layers&&wing){
  const edge=rim.map(([x,y,z])=>[x,y-.008,z]);
  line(layers.closed,jointMat,.011,edge,6);
  const a=at(u0,v0),b=at(u1,v0);
  for(let k=0;k<3;k++){
   const p=V(...a).lerp(V(...b),.19+.31*k);oval(layers.closed,metal,[p.x,p.y-.012,p.z],[.069,.012,.025],10);
  }
 }
 if(layers&&!wing&&!nose&&!transfer){
  const mid=bodyDoorSplit(v0,v1,!!layers.rig);
  const track=Array.from({length:u1-u0+1},(_,i)=>at(u0+i,mid));
  line(layers.closed,jointMat,.012,track,6);
  line(layers.closed,jointMat,.012,rim,6);
 }
 const wellStart=parent.children.length;
 const walls=sheet(parent,bayInside,rim.length-1,transfer?6:1,(u,t)=>{const [x,y,z]=rim[Math.round(u*(rim.length-1))];return [x,mix(y,roof,t),z]});
 if(transfer){
  // The body and wing trucks pass into this common bay from aft and outboard.
  const ix=Array.from(walls.geometry.index.array),n=u1-u0,m=v1-v0;
  walls.geometry.setIndex(ix.slice(6*6*(n+m)));
  // Enclose the upper bay above both side entrances: no line of sight into the cabin.
  for(const [count,edge,low] of [[n,i=>at(i+u0,v0),4.8],[m,j=>at(u1,j+v0),3.75]]){
   sheet(parent,bayInside,count,6,(u,v)=>{const [x,,z]=edge(Math.round(u*count));return [x,mix(low,roof,v),z]});
   for(let j=1;j<count;j+=3){const [x,,z]=edge(j);line(parent,bayBeam,.026,[[x,low,z],[x,roof,z]])}
  }
  // Frame the open lower passage without placing a wall in the truck path.
  line(parent,bayBeam,.035,seq(m,u=>{const [x,,z]=at(u1,v0+Math.round(u*m));return [x,3.75,z]}));
  sheet(parent,bayInside,n,m,(u,v)=>{const [x,,z]=at(u0+Math.round(u*n),v0+Math.round(v*m));return [x,roof,z]});
  for(let i=u0+1;i<u1;i+=2)line(parent,bayBeam,.032,[v0,v1].map(j=>{const [x,,z]=at(i,j);return [x,roof-.033,z]}));
  // The lower lip follows the broad wing fairing, not the narrower cabin.
  // Draw the ceiling and ribs back inside the pressure shell above the tyres.
  for(const part of parent.children.slice(wellStart)){
   const geo=part.geometry,pos=geo.attributes.position;
   for(let k=0;k<pos.count;k++){
    const x=pos.getX(k),limit=3.65-.83*smooth((pos.getY(k)-3.76)/.86);
    if(Math.abs(x)>limit)pos.setX(k,Math.sign(x)*limit);
   }
   geo.computeVertexNormals();
  }
  return;
 }
 if(wing&&layers?.rig){
  // The inboard wall and transverse ribs used to bisect the folding leg.
  // Keep the outboard structure, with an uninterrupted passage to the bay.
  const n=u1-u0,m=v1-v0;
  walls.geometry.setIndex(Array.from(walls.geometry.index.array).slice(n*6,(n+m)*6));
  return;
 }
 if(nose){const ix=Array.from(walls.geometry.index.array);ix.splice(6*(u1-u0+v1-v0),6*(u1-u0));walls.geometry.setIndex(ix)}
 // The enlarged body pocket joins the forward wheel bay. Remove the shared
 // end wall instead of letting the truck pass through an internal partition.
 if(!wing&&!nose&&roof===4.65){
  const ix=Array.from(walls.geometry.index.array),n=u1-u0,m=v1-v0;
  ix.splice(6*(2*n+m),6*m);walls.geometry.setIndex(ix);
 }
 sheet(parent,bayInside,u1-u0,v1-v0,(u,t)=>{const [x,,z]=at(Math.round(mix(u0,u1,u)),Math.round(mix(v0,v1,t)));return [x,roof,z]});
 const openFore=!wing&&!nose&&roof===4.65,foreStart=2*(u1-u0)+(v1-v0);
 for(let j=0;j<rim.length-1;j+=2){
   if(openFore&&j>=foreStart)continue;
   const [x,y,z]=rim[j];if(nose&&Math.abs(x)<.05)continue;if(roof-y>.095)line(parent,bayBeam,.019,[[x,y+.061,z],[x,roof,z]]);
 }
 for(let i=u0+1;i<u1;i+=2){const a=at(i,v0),b=at(i,v1);line(parent,bayBeam,.031,[[a[0],roof-.032,a[2]],[b[0],roof-.032,b[2]]])}
 if(!nose)line(parent,lipMat,.019,openFore?rim.slice(0,foreStart+1):rim,7);
 else line(parent,lipMat,.013,rim.slice(0,u1-u0+1),6);
 wellHardware(parent,at,u0,u1,v0,v1,roof,nose,openFore);
}
function bellyDetails(parent,h){
 // Local coordinates are axial station and skin fraction; the small constant
 // offset follows the outside normal (d is not a global vertical translation).
 const skin=(z,t,d=.011)=>{const [x,y]=section(z,PI*.5*(1+t),d);return [h*x,y,z]};
 function trace(points,r=.011,mat=jointMat){
   const coords=[];
   for(let i=1;i<points.length;i++){
     let [a,b]=points[i-1],[c,d]=points[i];const n=Math.max(3,Math.ceil(Math.hypot(c-a,(d-b)*9)*6));
     for(let j=0;j<n;j++)coords.push(skin(mix(a,c,j/n),mix(b,d,j/n)));
   }
   const layers=sectionLayers.get(parent);
   const dest=layers?.rig&&points[0][0]>=34.37&&points[0][0]<37.67?layers.closed:parent;
   coords.push(skin(...points.at(-1)));line(dest,mat,r,coords);
 }
 // Inner doors and stepped wing-gear door path seen from below. A small
 // longitudinal gap between doors is maintained at the centreline.
 trace([[34.37,.985],[37.67,.985],[37.67,.891],[40.16,.891],[40.16,.985],[41.08,.985],[41.39,.936],[41.39,.765],[40.58,.697],[37.7,.697],[37.7,.746]],.016);
 trace([[34.37,.985],[34.37,.803],[34.62,.774],[34.62,.6],[34.89,.54],[36.39,.54],[36.62,.612],[36.62,.722],[37.65,.758]],.014);
 trace([[34.62,.774],[36.5,.774],[37.65,.884]],.013);
 trace([[37.72,.705],[37.72,.557],[38.34,.515],[40.23,.527],[40.58,.697]],.012);
 trace([[36.62,.612],[37.72,.557]],.011);
 trace([[37.67,.891],[37.67,.754],[40.16,.754],[40.16,.891]],.009);
 trace([[34.37,.985],[34.22,.996],[41.17,.996],[41.39,.936]],.006,materialJoint);
 trace([[40.16,.757],[41.39,.765]],.012);
 trace([[24.78,.714],[27.28,.7],[31.46,.7],[34.62,.713]],.007,materialJoint);
 trace([[25.36,.481],[27.21,.51],[34.91,.512],[37.34,.473],[40.64,.49],[42.65,.542]],.01,lipMat);
 // Small flush service hatches. These follow the skin and do not represent
 // the rows of full-depth pack grilles that were on the early model.
 function hatch(z,t,length,width){
   const a=length/2,b=width/22;
   trace([[z-a+.059,t-b],[z+a-.059,t-b],[z+a,t-b+.005],[z+a,t+b-.005],[z+a-.059,t+b],[z-a+.059,t+b],[z-a,t+b-.005],[z-a,t-b+.005],[z-a+.059,t-b]],.011,lipMat);
   sheet(parent,ventralPaint,8,8,(u,v)=>{const Z=z+(u-.5)*(length-.056),T=t+(v-.5)*(2*b-.005);
    return [...skin(Z,T,.009+.004*Math.sin(u*PI)*Math.sin(v*PI)),(Z-17.6)/30.72,.5+h*(1-T)/1.6384]},h<0);
   trace([[z-a+.056,t-b+.003],[z-a+.056,t+b-.003]],.017,hatchSeal);
   trace([[z-a+.071,t-b+.005],[z-a+.071,t+b-.005]],.012,metal);
   for(const s of [-1,1]){
    oval(parent,seam,skin(z+a-.068,t+s*(b-.007),.018),[.021,.012,.021],10);
    trace([[z+a-.093,t+s*(b-.003)],[z+a-.039,t+s*(b-.003)]],.01,latchMark);
   }
   for(const c of [-.24,0,.24])oval(parent,metal,skin(z+c*length,t-b+.003,.017),[.009,.007,.009],8);
 }
 // D-ABYO underflight view: forward pair, single offset aft hatch.
 hatch(31.09,.937,.56,.462);
 if(h===-1)hatch(33.74,.924,.53,.439);
 if(h===1){
  sheet(parent,bayTrim,8,5,(u,v)=>skin(28.63+.453*u,.982+.018*v,.011));
  trace([[28.65,.983],[29.08,.983],[29.08,.999]],.009,lipMat);
 }
 for(const b of scoops)if(b.h===h){
  line(parent,nickel,.014,seq(12,v=>skin(b.z+.064,b.t+.044*(v-.5),.012)),7);
  for(const side of [-1,1])line(parent,lipMat,.006,seq(22,u=>skin(b.z-b.L*(1-u),b.t+side*intakeWidth(u),.008)),5);
 }
 // The fore and aft boundary arcs are not parallel rings around the tube.
 for(const edge of [1,2])line(parent,lipMat,.006,seq(96,u=>{const t=.17+.83*u;return skin(edgeStations(t,edge),t,.008)}));
 trace([[40.92,.455],[42.02,.491],[43.22,.593],[43.79,.734],[43.34,.87],[43.22,.996]],.008,materialJoint);
 trace([[41.07,.807],[42.07,.781],[42.92,.793],[43.59,.848]],.007,materialJoint);
 if(h===1)trace([[41.26,1],[44.61,1]],.008,lipMat);
}

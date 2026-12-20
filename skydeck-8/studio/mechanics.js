// Moving subassemblies live alongside the baked static meshes. All pivots
// and their offsets are in the same nose-referenced, metre-based datum.
function pivot(node,origin,axis,angle,offset=[0,0,0]){
 const p=V(...origin);node.quaternion.setFromAxisAngle(V(...axis).normalize(),angle);
 node.position.copy(p).sub(p.clone().applyQuaternion(node.quaternion)).add(V(...offset));
}
function createRig(root){
 const channels=[],gearParts={};
 function moving(name,apply){const node=group(name,root);channels.push({node,apply});return node}
 function finish(){for(const {node} of channels)if(node.children.length)batch(node)}
 function pose(state){for(const {node,apply} of channels)apply(node,state)}
 return {gearParts,moving,pivot,finish,pose,channels};
}
const jamb=material(0xc8c9c5,.13,.61),lining=material(0x49515d,.06,.76),cabinShade=material(0x18212d,.05,.92),
 doorLight=material(0xffedcd,.12,.37,{emissive:0xffce81,emissiveIntensity:.55});
// Replace a rectangular block of the fuselage grid with a transition ring
// around the door. Its outside edge reuses the original vertex samples.
function makeDoor(parent,half,h,z,y,w,H,rig,key,number){
 const cargo=key==='cargo',upper=key==='upper';
 const width=w-.052,height=H-.03, geo=half.geometry,attr=geo.attributes.position;
 const station=i=>attr.getZ(i*161);
 let a=0,b=0;while(station(a+1)<z-w/2-.028)a++;while(station(b)<z+w/2+.028)b++;
 let c=160,d=0;
 for(let i=a;i<=b;i++){
   let j=0;while(j<159&&attr.getY(i*161+j)>y+H/2+.032)j++;c=Math.min(c,j-1);
   while(j<160&&attr.getY(i*161+j)>y-H/2-.032)j++;d=Math.max(d,j);
 }
 const ix=geo.index.array,keep=[];
 for(let k=0;k<ix.length;k+=3){const m=Math.min(ix[k],ix[k+1],ix[k+2]),i=Math.floor(m/161),j=Math.min(ix[k]%161,ix[k+1]%161,ix[k+2]%161);
  if(i<a||i>=b||j<c||j>=d)keep.push(ix[k],ix[k+1],ix[k+2]);}
 geo.setIndex(keep);
 const face=half.material,uv=p=>[...p,p[2]/74.22,(p[1]-1)/9.8];
 const lip=(u,v,dep=0)=>{let dz=(u-.5)*width,dy=(.5-v)*height;
   const r=.112,px=Math.max(0,Math.abs(dz)-width/2+r),py=Math.max(0,Math.abs(dy)-height/2+r),L=Math.hypot(px,py);
   if(L>r){dz-=Math.sign(dz)*px*(1-r/L);dy-=Math.sign(dy)*py*(1-r/L)}
   return skin(z+dz,y+dy,h,dep)};
 // Capture the build's section: later variant rebuilds must not move this pivot.
 const topHinged=cargo||upper;
 const doorPivot=skin(z,y+(topHinged?height/2:0),h);
 const door=rig.moving(`${key} ${h<0?'L':'R'}${number}`, (node,s)=>{
   const t=key==='doors'?s.doors[number-1]:s[key];
   if(cargo){pivot(node,doorPivot,[0,0,1],h*1.94*t,[h*.055*t,0,0]);return}
   if(upper){
     // D6-58326-3 §2.7.4 & N6067E photo 628238: canopy-style upper exit swings upward ~80°.
     const lift=smooth((t-.08)/.92),unlatch=smooth(t/.22);
     pivot(node,doorPivot,[0,0,1],h*1.40*lift,[h*.045*unlatch,.028*lift,0]);
     return;
   }
   const swing=smooth((t-.13)/.87),push=smooth(t/.36);
   pivot(node,doorPivot,[0,1,0],h*.115*swing,[h*(.49*push+(number===5?.34:0)*swing),.074*push,-(width+.21)*swing]);
 });
 const depth=upper?.62:cargo?.84:.96;
 sheet(door,face,16,32,(u,v)=>uv(lip(u,v,.002)),h<0);
 sheet(door,jamb,16,32,(u,v)=>lip(u,v,-.086),h>0);
 sheet(parent,cabinShade,14,30,(u,v)=>lip(u,v,-depth),h<0);
 for(let edge=0;edge<4;edge++){
  const vertex=i=>V().fromBufferAttribute(attr,i).toArray();
  const n=edge%2?d-c:b-a;
  function outer(t){const q=t*n,k=Math.min(n-1,Math.floor(q)),f=q-k;
   const get=j=>vertex(edge===0?(a+j)*161+c:edge===1?b*161+c+j:edge===2?(b-j)*161+d:a*161+d-j);
   const p=get(k),r=get(k+1);return p.map((x,i)=>mix(x,r[i],f))}
  const at=(t,r)=>edge===0?lip(t,0,r):edge===1?lip(1,t,r):edge===2?lip(1-t,1,r):lip(0,1-t,r);
  const N=n*Math.ceil(32/n);
  sheet(parent,face,N,5,(u,v)=>{const start=outer(u),end=at(u,0);if(!v)return uv(start);
    return uv(skin(mix(start[2],end[2],v),mix(start[1],end[1],v),h))},h<0);
  sheet(parent,edge===0?lining:edge===2?dark:jamb,N,3,(u,v)=>at(u,-depth*v),h<0);
  sheet(door,nickel,N,1,(u,v)=>at(u,-.086*v));
  line(parent,rubber,.014,seq(34,t=>at(t,-.026)),6);
  line(parent,metal,.018,seq(34,t=>at(t,-.091)),6);
  if(edge===0&&!cargo)line(parent,doorLight,.028,seq(18,t=>at(.13+.74*t,-depth*.61)),8);
 }
 for(const dy of [-.63,0,.63]){
  const p=lip(.87,.5-dy*.55,-.107);panel(door,metal,p,[.056,.061,.145]);
 }
 if(upper){
  for(const sideU of [.09,.91]){
   const start=skin(z+(sideU-.5)*width*.92,y+height*.26,h,-.065),end=lip(sideU,.30,-.055);
   const strut=rig.moving(`Hinge ${h}-${key}-${number}-${sideU<.5?'fwd':'aft'}`,(node,s)=>{
    node.visible=s.upper>.035;
    const endP=V(...end).applyQuaternion(door.quaternion).add(door.position),v=endP.clone().sub(V(...start));
    node.position.copy(V(...start)).lerp(endP,.5);node.scale.z=Math.max(.01,v.length());node.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());
   });
   panel(strut,metal,[0,0,0],[.032,.032,1]);
  }
 }else if(!cargo){
  const start=skin(z-width*.5,y,h,-.05),end=lip(.59,.5,-.067);
  const hinge=rig.moving(`Hinge ${h}-${key}-${number}`,(node,s)=>{
    const t=upper?s.upper:s.doors[number-1];node.visible=t>.035;
    const endP=V(...end).applyQuaternion(door.quaternion).add(door.position),v=endP.clone().sub(V(...start));
    node.position.copy(V(...start)).lerp(endP,.5);node.scale.z=Math.max(.01,v.length());node.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());
  });
  panel(hinge,metal,[0,0,0],[.069,.092,1]);
  for(const dy of [-.63,.59])panel(parent,metal,skin(z-width/2,y+dy,h,-.082),[.11,.091,.06]);
 }
 return door;
}
// Sample full blade/arm positions on the curved windshield ahead of time.
// The callback interpolates the vertex buffers without allocating each frame.
function bladeMotion(rig,h,point){
 const steps=16,poses=[];
 let previous=-1;
 const node=rig.moving(`Wiper ${h}`,(o,s)=>{
  if(previous===s.wiper)return;previous=s.wiper;
  const f=clamp(s.wiper)*steps,i=Math.min(steps-1,Math.floor(f));
  for(let j=0;j<o.children.length;j++){
   const g=o.children[j].geometry,a=g.attributes.position,l=poses[i][j],r=poses[i+1][j];
   for(let k=0;k<a.array.length;k++)a.array[k]=mix(l[k],r[k],f-i);
   a.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;
  }
 });
 for(let i=0;i<=steps;i++){
  const t=i/steps,base=point(0,.133,-.162,.065),blade=u=>point(0,.182+u*(.732-.24*t),-.035+u*.014+t*(.158+.773*u),.055);
  const mid=blade(.54),g=i===0?node:group('sample');
  line(g,dark,.015,seq(22,blade),7);
  line(g,seam,.014,seq(10,u=>[mix(base[0],mid[0],u),mix(base[1],mid[1],u)+.018,mix(base[2],mid[2],u)-.078*Math.sin(PI*u)]),6);
  poses.push(g.children.map(p=>p.geometry.attributes.position.array.slice()));
  if(i)g.children.forEach(m=>m.geometry.dispose());
 }
 oval(node.parent,nickel,point(0,.133,-.162,.061),[.033,.026,.034]);
}

// Run with node check-gear.cjs. Sample actual tyre vertices against the
// assembled skin, moving covers (including ribs), well sheets/hardware, and tyres.
// This is not a continuous triangle/triangle clearance or linkage certification test.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['geometry','underside','keel','mechanics','covers','body','wings','gear']
 .map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert',code+`
const root=group('test'),rig=createRig(root),layers={rig,open:group('Open wells',root),closed:group('Closed doors',root)};
const gear=group('Gear',root),body=group('Fuselage',root),wing=group('Wing',root);
sectionLayers.set(body,layers);sectionLayers.set(wing,layers);
addGear({gear,...rig,surfaceDoors:true,paint,metal,navy});
addBody(body,{1:paint,'-1':paint},rig);addWings({plane:wing,...rig,paint,metal,navy});
const channels=rig.channels.map(c=>c.node),wheels=[];
for(const node of channels.filter(n=>/Truck$|^noseLeg$/.test(n.name)))
 for(const m of node.children)if(m.isMesh&&m.material.color.getHex()===0x242728)wheels.push({mesh:m,name:node.name});
assert.equal(wheels.length,18);
const surfaces=[];
// Use only structural sheets, not decorative rivets, braces or other aircraft parts.
for(const m of body.children)if(m.isMesh&&(m.geometry.attributes.position.count===67781||m.material===ventralPaint&&m.geometry.attributes.position.count>2000))surfaces.push([m,'skin']);
for(const m of wing.children)if(m.isMesh&&m.userData.fixedWingSkin)surfaces.push([m,'wing skin']);
for(const m of layers.open.children)if(m.isMesh&&m.material===bayInside)surfaces.push([m,'well']);
for(const n of channels.filter(n=>/^Cover /.test(n.name)))for(const m of n.children.slice(0,2))surfaces.push([m,n.name]);
const passage=channels.filter(n=>/^Passage /.test(n.name));
assert.equal(passage.length,2);
for(const n of passage)for(const m of n.children)surfaces.push([m,n.name]);
assert.equal(surfaces.filter(([,n])=>n==='wing skin').length,4);
assert.equal(surfaces.filter(([,n])=>n==='skin').length,6);
assert.equal(channels.filter(n=>/^Cover /.test(n.name)).length,16);
// Combine hardware into one local-space mesh per cover and one for the wells.
// This includes rails, ribs and seals without multiplying the query count.
function hardware(parent,items,name){
 const g=group('test '+name,parent),mat=new T.MeshBasicMaterial();
 for(const source of items){if(!source.isMesh)continue;const c=source.clone();c.material=mat;g.add(c)}
 batch(g);g.updateMatrixWorld(true);if(g.children.length)surfaces.push([g.children[0],name]);
}
for(const n of channels.filter(n=>/^Cover /.test(n.name)))hardware(n,n.children.slice(2),n.name+' hardware');
hardware(layers.open,layers.open.children.filter(m=>m.isMesh&&m.material!==bayInside),'well hardware');
// Spatial hash of triangle AABBs in each mesh's local coordinates.
const cell=.5,key=(x,y,z)=>x+','+y+','+z;
function prepare([mesh,name]){
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,grid=new Map(),tris=[];
 for(let k=0;k<(ix?ix.count:p.count);k+=3){
  const a=V().fromBufferAttribute(p,ix?ix.getX(k):k),b=V().fromBufferAttribute(p,ix?ix.getX(k+1):k+1),c=V().fromBufferAttribute(p,ix?ix.getX(k+2):k+2);
  const min=V(Math.min(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.min(a.z,b.z,c.z));
  const max=V(Math.max(a.x,b.x,c.x),Math.max(a.y,b.y,c.y),Math.max(a.z,b.z,c.z));
  if(max.y<0||min.y>6||max.z<4||min.z>43||min.x>8||max.x< -8)continue;
  const id=tris.push([a,b,c])-1;
  for(let x=Math.floor(min.x/cell);x<=Math.floor(max.x/cell);x++)for(let y=Math.floor(min.y/cell);y<=Math.floor(max.y/cell);y++)for(let z=Math.floor(min.z/cell);z<=Math.floor(max.z/cell);z++){
   const q=key(x,y,z);if(!grid.has(q))grid.set(q,[]);grid.get(q).push(id);
  }
 }
 mesh.geometry.computeBoundingBox();
 return {mesh,name,grid,tris};
}
const targets=surfaces.map(prepare),ray=new T.Ray(),hit=V(),seen=new Set();
function intersects(s,a,b){
 const d=b.clone().sub(a),len=d.length();if(len<1e-8)return false;ray.set(a,d.multiplyScalar(1/len));seen.clear();
 for(let x=Math.floor(Math.min(a.x,b.x)/cell);x<=Math.floor(Math.max(a.x,b.x)/cell);x++)
 for(let y=Math.floor(Math.min(a.y,b.y)/cell);y<=Math.floor(Math.max(a.y,b.y)/cell);y++)
 for(let z=Math.floor(Math.min(a.z,b.z)/cell);z<=Math.floor(Math.max(a.z,b.z)/cell);z++)for(const id of s.grid.get(key(x,y,z))||[]){
  if(seen.has(id))continue;seen.add(id);const [p,q,r]=s.tris[id];
  if(ray.intersectTriangle(p,q,r,false,hit)&&hit.distanceToSquared(a)<len*len-1e-10)return true;
 }
 return false;
}
const results=new Map(),previous=new Map(),tyreHits=new Map(),steps=80,poses=[];
const noseWheel=wheels.find(w=>w.name==='noseLeg').mesh;
const bodyLegs=channels.filter(n=>/^(body|wing).*Leg$/.test(n.name));
// The fairing and lower wing used to span the gap between the two open
// doors. Include those fixed sheets and the well linings, not just the lids.
const wingCovers=targets.filter(s=>/^(Cover |Passage |wing skin|skin|well)/.test(s.name));
const bellyCovers=targets.filter(s=>/^Cover (Body|Wheel bay)/.test(s.name));
// Test actual mesh edges, including struts, stays, trunnions and hydraulics.
const legEdges=bodyLegs.flatMap(leg=>leg.children.filter(m=>m.isMesh).map(mesh=>{
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,edges=new Set(),pairs=[];
 for(let i=0;i<(ix?ix.count:p.count);i+=3){
  const tri=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);
  for(let k=0;k<3;k++){
   const a=Math.min(tri[k],tri[(k+1)%3]),b=Math.max(tri[k],tri[(k+1)%3]),key=a*p.count+b;
   if(!edges.has(key)){edges.add(key);pairs.push([a,b]);}
  }
 }
 mesh.geometry.computeBoundingBox();
 return {mesh,leg,p,pairs};
}));
let lastNoseZ=Infinity;
// Test sampled vertices against the other tyre's rotational meridian. This is
// conservative at the flattened contact patch, and is not a swept tyre test.
function insideTyre(mesh,world){
 const q=world.clone().applyMatrix4(mesh.matrixWorld.clone().invert()),p=mesh.geometry.attributes.position;
 const radius=Math.hypot(q.y,q.z),inner=p.getZ(0),rows=p.count/81;
 let outer=0;
 for(let i=0;i<rows-1;i++){
  const a=p.getX(i*81),b=p.getX((i+1)*81);
  if(q.x<Math.min(a,b)||q.x>Math.max(a,b)||Math.abs(b-a)<1e-8)continue;
  outer=Math.max(outer,mix(p.getZ(i*81),p.getZ((i+1)*81),(q.x-a)/(b-a)));
 }
 return radius>inner+1e-5&&radius<outer-1e-5;
}
for(let step=0;step<=steps;step++){
 const t=step/steps;rig.pose({gear:t,wiper:0,flaps:0,spoilers:0,doors:Array(5).fill(0),upper:0,cargo:0});root.updateMatrixWorld(true);
 poses.push(channels.filter(n=>/Truck$|Leg$|^Cover |^Passage /.test(n.name)).map(n=>n.matrix.toArray()));
 const nose=V().setFromMatrixPosition(noseWheel.matrixWorld);
 assert(nose.z<=lastNoseZ+1e-8,'nose axle must not sweep aft during retraction');
 if(step===0)assert(Math.abs(nose.z-7.74)<1e-6&&Math.abs(nose.y-.561)<1e-6,'deployed axle station changed');
 if(step===steps)assert(nose.z<6.606&&nose.y>2.9,'nose axle must finish inside the forward bay');
 lastNoseZ=nose.z;
 for(const s of targets){
  s.inv=s.mesh.matrixWorld.clone().invert();
  s.bounds=s.mesh.geometry.boundingBox.clone().applyMatrix4(s.mesh.matrixWorld);
 }
 for(const {mesh,leg,p,pairs} of legEdges)for(const cover of (leg.name.startsWith('wing')?wingCovers:bellyCovers)){
  if(!mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).intersectsBox(cover.bounds))continue;
  const transform=cover.inv.clone().multiply(mesh.matrixWorld);
  const vertices=Array.from({length:p.count},(_,i)=>V().fromBufferAttribute(p,i).applyMatrix4(transform));
  if(pairs.some(([a,b])=>intersects(cover,vertices[a],vertices[b]))){
   const key=leg.name+' / '+cover.name,v=results.get(key)||{count:0,first:t,last:t};v.count++;v.last=t;results.set(key,v);
  }
 }
 for(const w of wheels){
  const m=w.mesh,p=m.geometry.attributes.position,center=V().setFromMatrixPosition(m.matrixWorld),old=previous.get(m),current=[];
  for(let row=0;row<p.count/81;row+=2)for(let j=0;j<80;j+=4){
   const point=V().fromBufferAttribute(p,row*81+j).applyMatrix4(m.matrixWorld);current.push(point);
   for(const other of wheels){
    if(other.name===w.name||point.distanceToSquared(V().setFromMatrixPosition(other.mesh.matrixWorld))>2.1)continue;
    if(insideTyre(other.mesh,point)){
     const k=[w.name,other.name].sort().join(' / '),v=tyreHits.get(k)||{count:0,first:t,last:t};v.count++;v.last=t;tyreHits.set(k,v);
    }
   }
   for(const s of targets){
    const a=center.clone().applyMatrix4(s.inv),b=point.clone().applyMatrix4(s.inv);
    // Radial test detects a sheet cutting a tyre at the sampled pose.
    let found=intersects(s,a,b);
    if(!found&&old){const prev=old.points[current.length-1].clone().applyMatrix4(old.invs.get(s));found=intersects(s,prev,b)}
    if(found){const k=w.name+' / '+s.name;const v=results.get(k)||{count:0,first:t,last:t};v.count++;v.last=t;results.set(k,v)}
   }
  }
  current.invs=new Map(targets.map(s=>[s,s.inv.clone()]));previous.set(m,{points:current,invs:current.invs});
 }
}
for(const [k,v] of results)console.log(k,JSON.stringify(v));
for(const [k,v] of tyreHits)console.log('Tyre / tyre',k,JSON.stringify(v));
assert.equal(results.size,0,'sampled tyre or strut intersects a tested sheet or hardware');
assert.equal(tyreHits.size,0,'sampled vertices intersect another tyre');
for(let step=steps;step>=0;step--){
 rig.pose({gear:step/steps,wiper:0,flaps:0,spoilers:0,doors:Array(5).fill(0),upper:0,cargo:0});root.updateMatrixWorld(true);
 const now=channels.filter(n=>/Truck$|Leg$|^Cover |^Passage /.test(n.name));
 now.forEach((n,i)=>n.matrix.elements.forEach((v,j)=>assert(Math.abs(v-poses[step][i][j])<1e-8,'reverse pose')));
}
console.log('PASS: wing strut edges against skin, wells and doors; 18 tyres, 81 reversible poses; sampled radial/swept vertices against selected skin, covers and well hardware, plus sampled tyre pairs.');
`)(require('../three.min.js'),assert);

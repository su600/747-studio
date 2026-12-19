// Sample mesh edges against opposite triangles throughout the flap stroke.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['geometry','underside','keel','mechanics','covers','body','wings'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert',code+`
const root=group('test'),plane=group('Wing',root),rig=createRig(root);
sectionLayers.set(plane,{rig,open:group('Open',root),closed:group('Closed',root)});
addWings({plane,...rig,paint,metal,navy});
const channels=rig.channels.map(c=>c.node),flaps=channels.filter(n=>/^flap-/.test(n.name)),
 adjacent=channels.filter(n=>/^(aileron|spoiler)-/.test(n.name));
const pods=[...plane.children,...flaps.flatMap(n=>n.children)].filter(n=>n.userData.flapFairing);
assert.equal(pods.filter(m=>m.userData.flapFairing==='fixed').length,10);
assert.equal(pods.filter(m=>m.userData.flapFairing==='tail'&&flaps.includes(m.parent)).length,10);
const cache=new Map(),ray=new T.Ray(),hit=V();
function data(mesh){
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,tri=[],edges=new Map();
 for(let i=0;i<(ix?ix.count:p.count);i+=3){
  const a=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);tri.push(a);
  for(let k=0;k<3;k++){const m=a[k],n=a[(k+1)%3];edges.set(Math.min(m,n)*p.count+Math.max(m,n),[m,n]);}
 }
 return {p,tri,edges:[...edges.values()]};
}
function shape(mesh){
 if(!cache.has(mesh))cache.set(mesh,data(mesh));
 const {p,tri,edges}=cache.get(mesh),pts=Array.from({length:p.count},(_,i)=>V().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
 return {pts,tri,edges,box:new T.Box3().setFromPoints(pts)};
}
function intersect(a,b){
 if(!a.box.intersectsBox(b.box))return false;
 const segment=new T.Box3();
 for(const [i,j] of a.edges){
  const p=a.pts[i],q=a.pts[j];segment.setFromPoints([p,q]);if(!segment.intersectsBox(b.box))continue;
  const dir=q.clone().sub(p),length=dir.length();if(length<1e-8)continue;
  ray.set(p,dir.multiplyScalar(1/length));
  for(const [k,l,m] of b.tri)
   if(ray.intersectTriangle(b.pts[k],b.pts[l],b.pts[m],false,hit)&&hit.distanceToSquared(p)<length*length-1e-9)return true;
 }
 return false;
}
for(const spoilers of [0,.5,1])for(let i=0;i<=20;i++){
 const flap=i/20;rig.pose({gear:0,flaps:flap,spoilers});root.updateMatrixWorld(true);
 const panels=[...flaps,...adjacent].map(n=>[n,n.children.slice(0,n.name.startsWith('spoiler')?2:1).map(shape)]);
 for(const [node,parts] of panels.slice(0,flaps.length))for(const [other,targets] of panels.slice(flaps.length))
  for(const a of parts)for(const b of targets)
   assert(!(intersect(a,b)||intersect(b,a)),node.name+' / '+other.name+' at flaps '+flap+', spoilers '+spoilers);
 for(const pod of pods){
  const a=shape(pod);
  for(const [panel,parts] of panels)for(const b of parts)
   assert(!(intersect(a,b)||intersect(b,a)),pod.userData.flapFairing+' / '+panel.name+' at flaps '+flap+', spoilers '+spoilers);
 }
}
console.log('PASS: fixed and articulated fairings and adjacent wing surfaces clear one another at 63 sampled configurations');
`)(require('../three.min.js'),assert);

// Verify leading-edge Krueger flaps clear all four engine pylons and fixed
// wing skins throughout the deployment stroke.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['geometry','underside','keel','mechanics','covers','body','wings','engines'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert',code+`
const root=group('test'),wing=group('Wing',root),eng=group('Engines',root),rig=createRig(root);
sectionLayers.set(wing,{rig,open:group('Open',root),closed:group('Closed',root)});
addWings({plane:wing,...rig,paint,metal,navy});
addEngines({plane:eng,...rig,paint,metal,navy});
rig.finish();root.updateMatrixWorld(true);
const channels=rig.channels.map(c=>c.node),kruegers=channels.filter(n=>/^slat-/.test(n.name));
assert.equal(kruegers.length,22,'11 Krueger panels per wing');
const cell=.5,key=(x,y,z)=>x+','+y+','+z,ray=new T.Ray(),hit=V(),seen=new Set();
function buildIndex(meshes){
 const grid=new Map(),tris=[];
 for(const mesh of meshes){
  const p=mesh.geometry.attributes.position,ix=mesh.geometry.index;
  for(let k=0;k<(ix?ix.count:p.count);k+=3){
   const a=V().fromBufferAttribute(p,ix?ix.getX(k):k).applyMatrix4(mesh.matrixWorld),
         b=V().fromBufferAttribute(p,ix?ix.getX(k+1):k+1).applyMatrix4(mesh.matrixWorld),
         c=V().fromBufferAttribute(p,ix?ix.getX(k+2):k+2).applyMatrix4(mesh.matrixWorld);
   const id=tris.push([a,b,c])-1;
   for(let x=Math.floor(Math.min(a.x,b.x,c.x)/cell);x<=Math.floor(Math.max(a.x,b.x,c.x)/cell);x++)
   for(let y=Math.floor(Math.min(a.y,b.y,c.y)/cell);y<=Math.floor(Math.max(a.y,b.y,c.y)/cell);y++)
   for(let z=Math.floor(Math.min(a.z,b.z,c.z)/cell);z<=Math.floor(Math.max(a.z,b.z,c.z)/cell);z++){
    const q=key(x,y,z);if(!grid.has(q))grid.set(q,[]);grid.get(q).push(id);
   }
  }
 }
 return {grid,tris};
}
function hits(index,a,b){
 const d=b.clone().sub(a),len=d.length();if(len<1e-8)return false;
 ray.set(a,d.multiplyScalar(1/len));seen.clear();
 for(let x=Math.floor(Math.min(a.x,b.x)/cell);x<=Math.floor(Math.max(a.x,b.x)/cell);x++)
 for(let y=Math.floor(Math.min(a.y,b.y)/cell);y<=Math.floor(Math.max(a.y,b.y)/cell);y++)
 for(let z=Math.floor(Math.min(a.z,b.z)/cell);z<=Math.floor(Math.max(a.z,b.z)/cell);z++)
  for(const id of index.grid.get(key(x,y,z))||[]){
   if(seen.has(id))continue;seen.add(id);const [p,q,r]=index.tris[id];
   if(ray.intersectTriangle(p,q,r,false,hit)&&hit.distanceToSquared(a)>1e-9&&hit.distanceToSquared(a)<len*len-1e-9)return true;
  }
 return false;
}
const engineMeshes=[];eng.traverse(o=>{if(o.isMesh&&!/-fan|-blocker|-sleeve/.test(o.parent?.name||''))engineMeshes.push(o)});
const engIndex=buildIndex(engineMeshes);
const skinIndex=buildIndex(wing.children.filter(m=>m.userData.fixedWingSkin));
const panelEdges=kruegers.map(node=>{
 const m=node.children.find(o=>o.isMesh),p=m.geometry.attributes.position,ix=m.geometry.index,edges=new Map();
 for(let i=0;i<(ix?ix.count:p.count);i+=3){
  const a=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);
  for(let k=0;k<3;k++){const u=a[k],v=a[(k+1)%3];edges.set(Math.min(u,v)*p.count+Math.max(u,v),[u,v]);}
 }
 return {node,m,p,edges:[...edges.values()]};
});
for(let step=0;step<=20;step++){
 const t=step/20;rig.pose({gear:0,flaps:t,spoilers:0,reverse:0,fan:0});root.updateMatrixWorld(true);
 for(const {node,m,p,edges} of panelEdges){
  const pts=Array.from({length:p.count},(_,i)=>V().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));
  for(const [i,j] of edges){
   assert(!hits(engIndex,pts[i],pts[j]),node.name+' intersects engine/pylon at flaps='+t);
   if(step>0)assert(!hits(skinIndex,pts[i],pts[j]),node.name+' intersects fixed wing skin at flaps='+t);
  }
 }
}
console.log('PASS: 22 Krueger flap panels clear all 4 engine pylons and fixed wing skins across 21 deployment steps');
`)(require('../three.min.js'),assert);

// Model-level checks for the articulated wing/fairing door, not a 747-8 drawing validation.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
if(!process.argv[2]){for(const variant of ['passenger','freighter'])cp.execFileSync(process.execPath,[__filename,variant],{stdio:'inherit'});process.exit(0)}
const code=['geometry','underside','keel','mechanics','covers','body','wings','gear'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert','freighter',code+`
const shell={1:paint.clone(),'-1':paint.clone()};
const root=group('test'),rig=createRig(root),layers={rig,open:group('Open wells',root),closed:group('Closed doors',root)},gear=group('Gear',root),body=group('Fuselage',root),wing=group('Wing',root);
sectionLayers.set(body,layers);sectionLayers.set(wing,layers);addGear({gear,...rig,surfaceDoors:true,paint,metal,navy});addBody(body,shell,rig,freighter);addWings({plane:wing,...rig,paint,metal,navy});
const find=n=>rig.channels.find(c=>c.node.name===n).node;
const parts={};
const vkey=v=>v.toArray().map(x=>x.toFixed(5)).join(','),edgeKey=(a,b)=>[vkey(a),vkey(b)].sort().join('|');
function meshEdges(mesh){const g=mesh.geometry,p=g.attributes.position,ix=g.index,edges=new Set();for(let i=0;i<ix.count;i+=3){let v=[0,1,2].map(j=>V().fromBufferAttribute(p,ix.getX(i+j)));for(let j=0;j<3;j++)edges.add(edgeKey(v[j],v[(j+1)%3]))}return edges}
function triangleSet(mesh){const g=mesh.geometry,p=g.attributes.position,ix=g.index,tri=new Set();for(let i=0;i<ix.count;i+=3)tri.add([0,1,2].map(j=>vkey(V().fromBufferAttribute(p,ix.getX(i+j)))).sort().join('|'));return tri}
for(const [suffix,side] of [['L',-1],['R',1]]){
 const inn=find('Cover Wing '+suffix+' inner'),out=find('Cover Wing '+suffix+' outer'),pass=find('Passage '+suffix),bay=find('Cover Wheel bay '+suffix+' outer'),bridge=inn.children.find(m=>m.name==='Passage bridge');assert(bridge);
 const belly=inn.children.find(m=>m!==bridge&&m.material===bridge.material),wingSkins=inn.children.filter(m=>m.material===inn.children[0].material),be=meshEdges(belly),we=new Set(wingSkins.flatMap(m=>[...meshEdges(m)])),ce=meshEdges(bridge);
 for(const [arr,target] of [[bridge.userData.bodyEdge,be],[bridge.userData.wingEdge,we]])for(let i=1;i<arr.length;i++){const e=edgeKey(V(...arr[i-1]),V(...arr[i]));assert(target.has(e)&&ce.has(e),suffix+' bridge is not edge-connected')}
 // Every original fairing triangle in the split strip is retained exactly once.
 const shells=body.children.filter(m=>m.isMesh&&m.geometry.attributes.position.count===67781),shell=shells.find(m=>Math.sign(m.geometry.attributes.position.getX(200*161+110))===side),p=shell.geometry.attributes.position;
 const innerTris=triangleSet(belly),bayTris=triangleSet(pass.children[0]);
 for(let i=200;i<210;i++)for(let j=110;j<126;j++){
  const ids=[i*161+j,(i+1)*161+j,(i+1)*161+j+1,i*161+j+1];
  for(const tri of [[0,1,3],[1,2,3]]){let k=tri.map(t=>vkey(V().fromBufferAttribute(p,ids[t]))).sort().join('|');assert((j<118?innerTris:bayTris).has(k),suffix+' missing original fairing triangle '+i+','+j)}
 }
 const ip=inn.children[0].geometry.attributes.position,maxX=Math.max(...Array.from({length:ip.count},(_,i)=>Math.abs(ip.getX(i)))),hinge=[];
 for(let i=0;i<ip.count;i++){let p=V().fromBufferAttribute(ip,i);if(Math.abs(Math.abs(p.x)-maxX)<1e-5)hinge.push(p)}hinge.sort((a,b)=>a.z-b.z);
 parts[suffix]={inn,out,pass,bay,bridge,hinge:[hinge[0],hinge.at(-1)],shell};
}
const state={gear:0,wiper:0,flaps:0,spoilers:0,doors:Array(5).fill(0),upper:0,cargo:0};
for(let step=0;step<=80;step++){
 state.gear=step/80;rig.pose(state);root.updateMatrixWorld(true);
 for(const suffix of ['L','R']){const {inn,out,pass,bay,hinge}=parts[suffix];for(let i=0;i<16;i++)assert(Math.abs(pass.matrix.elements[i]-bay.matrix.elements[i])<1e-9,suffix+' passage left its carrier');for(const p of hinge)assert(p.clone().applyMatrix4(inn.matrixWorld).distanceTo(p.clone().applyMatrix4(out.matrixWorld))<1e-6,suffix+' fold axis detached')}
 const l=parts.L.bridge,r=parts.R.bridge,lp=l.geometry.attributes.position,rp=r.geometry.attributes.position;assert.equal(lp.count,rp.count);for(let i=0;i<lp.count;i++){let a=V().fromBufferAttribute(lp,i).applyMatrix4(l.matrixWorld),b=V().fromBufferAttribute(rp,i).applyMatrix4(r.matrixWorld);a.x=-a.x;assert(a.distanceTo(b)<1e-5,'asymmetric bridge '+step+','+i)}
}
// Check vertical silhouette coverage at centroids of the entire original belly
// passage, including portions hidden behind the lower wing. Excludes hardware.
const surfaces=[];
for(const m of body.children)if(m.isMesh&&(m.geometry.attributes.position.count===67781||(m.material===ventralPaint||Object.values(shell).includes(m.material))&&m.geometry.attributes.position.count>2000))surfaces.push(m);
for(const m of wing.children)if(m.isMesh&&m.userData.fixedWingSkin)surfaces.push(m);
for(const {node} of rig.channels)if(/^Cover |^Passage /.test(node.name))for(let i=0;i<node.children.length;i++){let m=node.children[i];if(m.isMesh&&(i===0||m.material===ventralPaint||Object.values(shell).includes(m.material)||m.material===node.children[0].material))surfaces.push(m)}
const grid=new Map(),cell=.5,k=(x,z)=>x+','+z;
for(const m of surfaces){const p=m.geometry.attributes.position,ix=m.geometry.index;for(let i=0;i<ix.count;i+=3){let tri=[0,1,2].map(j=>V().fromBufferAttribute(p,ix.getX(i+j)).applyMatrix4(m.matrixWorld)),b=new T.Box3().setFromPoints(tri);if(b.max.x< -6||b.min.x>6||b.max.z<34||b.min.z>38||b.max.y>7||b.min.y<1)continue;for(let x=Math.floor(b.min.x/cell);x<=Math.floor(b.max.x/cell);x++)for(let z=Math.floor(b.min.z/cell);z<=Math.floor(b.max.z/cell);z++){let key=k(x,z);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(tri)}}}
const ray=new T.Ray(V(),V(0,1,0)),hit=V();let samples=0;
for(const suffix of ['L','R']){const p=parts[suffix].shell.geometry.attributes.position;for(let i=200;i<210;i++)for(let j=100;j<126;j++){
 const ids=[i*161+j,(i+1)*161+j,(i+1)*161+j+1,i*161+j+1];for(const ii of [[0,1,3],[1,2,3]]){let c=V();for(const n of ii)c.add(V().fromBufferAttribute(p,ids[n]));c.multiplyScalar(1/3);ray.origin.set(c.x,-1,c.z);let found=false;for(const tri of grid.get(k(Math.floor(c.x/cell),Math.floor(c.z/cell)))||[]){if(ray.intersectTriangle(...tri,false,hit)&&hit.y<=c.y+.04){found=true;break}}assert(found,suffix+' closed silhouette hole at '+i+','+j);samples++}
}}
// The viewer batches each animated node after assembly; verify that this
// optimisation does not change the moving door envelope.
const poses=[0,.3,.55,1],bounds=[];
for(const t of poses){state.gear=t;rig.pose(state);root.updateMatrixWorld(true);bounds.push(['L','R'].flatMap(s=>['inn','out','pass'].map(k=>new T.Box3().setFromObject(parts[s][k],true))))}
state.gear=1;rig.pose(state);rig.finish();
for(let i=0;i<poses.length;i++){state.gear=poses[i];rig.pose(state);root.updateMatrixWorld(true);let now=['L','R'].flatMap(s=>['inn','out','pass'].map(k=>new T.Box3().setFromObject(parts[s][k],true)));now.forEach((b,j)=>{assert(b.min.distanceTo(bounds[i][j].min)<1e-4&&b.max.distanceTo(bounds[i][j].max)<1e-4,'batch changed door bounds at '+poses[i])})}
console.log('PASS '+(freighter?'freighter':'passenger')+': shared bridge edges, 640 retained fairing triangles, 81 symmetric poses and hinge/carrier invariants; '+samples+' closed-passage silhouette samples, before/after batching.');
`)(require('../three.min.js'),assert,process.argv[2]==='freighter');

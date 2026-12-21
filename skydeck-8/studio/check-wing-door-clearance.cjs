const fs=require('fs'),assert=require('node:assert/strict'),cp=require('node:child_process');const dir=__dirname;
if(!process.argv[2]){for(const variant of ['passenger','freighter'])for(const side of ['L','R'])cp.execFileSync(process.execPath,[__filename,side,variant],{stdio:'inherit'});process.exit(0)}
const sign=process.argv[2]==='L'?-1:1,suffix=sign<0?'L':'R';const code=['geometry','underside','keel','mechanics','covers','body','wings','gear'].map(n=>fs.readFileSync(dir+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert','side','suffix','freighter',code+`
const shell={1:paint.clone(),'-1':paint.clone()};
const root=group('test'),rig=createRig(root),layers={rig,open:group('Open wells',root),closed:group('Closed doors',root)},gear=group('Gear',root),body=group('Fuselage',root),wing=group('Wing',root);
sectionLayers.set(body,layers);sectionLayers.set(wing,layers);addGear({gear,...rig,surfaceDoors:true,paint,metal,navy});addBody(body,shell,rig,freighter);addWings({plane:wing,...rig,paint,metal,navy});
const inn=rig.channels.find(c=>c.node.name==='Cover Wing '+suffix+' inner').node,out=rig.channels.find(c=>c.node.name==='Cover Wing '+suffix+' outer').node,pass=rig.channels.find(c=>c.node.name==='Passage '+suffix).node,bay=rig.channels.find(c=>c.node.name==='Cover Wheel bay '+suffix+' outer').node;
const pick=n=>n.children.filter((m,i)=>m.isMesh&&(i===0||m.material===n.children[0].material||m.material===ventralPaint||Object.values(shell).includes(m.material)||m.name==='Passage bridge'));
const moving=[...pick(inn).map((m,i)=>['inner-'+i,m]),...pick(out).map((m,i)=>['outer-'+i,m]),['passage',pass.children[0]],['bay',bay.children[0]]];
const fixed=wing.children.filter(m=>m.userData.fixedWingSkin).map(m=>[m.userData.upperWingSkin?'upper':'lower',m]);
console.log('meshes',moving.map(([s,m])=>s+':'+m.geometry.index.count).join(' '),'fixed',fixed.length);
const cell=.5,key=(x,y,z)=>x+','+y+','+z;
function prepare([name,mesh]){
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,tris=[],grid=new Map(),edges=new Map(),pts=new Map();let q=v=>v.toArray().map(x=>x.toFixed(5)).join(',');
 for(let k=0;k<ix.count;k+=3){let tri=[0,1,2].map(j=>V().fromBufferAttribute(p,ix.getX(k+j)));let b=new T.Box3().setFromPoints(tri);if((side>0?(b.max.x<2||b.min.x>9):(b.max.x< -9||b.min.x> -2))||b.max.z<33||b.min.z>38)continue;let id=tris.push(tri)-1;
  for(let n=0;n<3;n++){let a=q(tri[n]),b=q(tri[(n+1)%3]),e=[a,b].sort().join('|');pts.set(a,tri[n]);pts.set(b,tri[(n+1)%3]);edges.set(e,(edges.get(e)||0)+1)}
  for(let x=Math.floor(b.min.x/cell);x<=Math.floor(b.max.x/cell);x++)for(let y=Math.floor(b.min.y/cell);y<=Math.floor(b.max.y/cell);y++)for(let z=Math.floor(b.min.z/cell);z<=Math.floor(b.max.z/cell);z++){let k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(id)}
 }
 const border=[...edges].filter(([e,n])=>n===1).map(([e])=>e.split('|').map(k=>pts.get(k)));mesh.geometry.computeBoundingBox();return {name,mesh,tris,grid,border};
}
const a=moving.map(prepare),b=fixed.map(prepare),ray=new T.Ray(),hit=V(),tmp=V();
function segtri(p,q,tri){let d=q.clone().sub(p),len=d.length();if(len<1e-8)return null;ray.set(p,d.multiplyScalar(1/len));if(!ray.intersectTriangle(...tri,false,hit))return null;let t=hit.distanceTo(p);return t>=-1e-8&&t<=len+1e-8?hit.clone():null}
function onBound(p,border){let d=Infinity;for(const [a,b] of border){let q=new T.Line3(a,b).closestPointToPoint(p,true,tmp);d=Math.min(d,p.distanceTo(q))}return d}
function axis(node,x){let p=node.children[0].geometry.attributes.position,ed=[];for(let i=0;i<p.count;i++){let v=V().fromBufferAttribute(p,i);if(Math.abs(v.x-x)<.002)ed.push(v)}ed.sort((a,b)=>a.z-b.z);return [ed[0],ed.at(-1)]}
const ipos=inn.children[0].geometry.attributes.position;const seamX=Math.max(...Array.from({length:ipos.count},(_,i)=>Math.abs(ipos.getX(i))));const ia=axis(inn,side*seamX),oa=axis(out,side*6.37),stats=new Map(),state={gear:0,wiper:0,flaps:0,spoilers:0,doors:Array(5).fill(0),upper:0,cargo:0};
for(let step=0;step<=40;step++){
 state.gear=step/40;rig.pose(state);root.updateMatrixWorld(true);
 const fold=new T.Line3(...ia.map(v=>v.clone().applyMatrix4(out.matrixWorld))),fixedAxis=new T.Line3(...oa);
 for(let ai=0;ai<a.length;ai++)for(const target of [...b,...a.slice(0,ai)]){
  const source=a[ai];if(target.mesh.parent===source.mesh.parent)continue;
  const wa=source.mesh.geometry.boundingBox.clone().applyMatrix4(source.mesh.matrixWorld),wb=target.mesh.geometry.boundingBox.clone().applyMatrix4(target.mesh.matrixWorld);if(!wa.intersectsBox(wb))continue;
  const trans=target.mesh.matrixWorld.clone().invert().multiply(source.mesh.matrixWorld),si=trans.clone().invert();
  for(const tri0 of source.tris){let tri=tri0.map(v=>v.clone().applyMatrix4(trans)),box=new T.Box3().setFromPoints(tri),seen=new Set();
   for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)for(let y=Math.floor(box.min.y/cell);y<=Math.floor(box.max.y/cell);y++)for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++)for(const id of target.grid.get(key(x,y,z))||[]){
    if(seen.has(id))continue;seen.add(id);const t=target.tris[id],bt=new T.Box3().setFromPoints(t);if(!bt.intersectsBox(box))continue;
    for(let n=0;n<6;n++){let p=n<3?segtri(tri[n],tri[(n+1)%3],t):segtri(t[n-3],t[(n-2)%3],tri);if(!p)continue;
     let world=p.clone().applyMatrix4(target.mesh.matrixWorld),ds=onBound(p.clone().applyMatrix4(si),source.border),dt=onBound(p,target.border),df=world.distanceTo(fold.closestPointToPoint(world,false,V())),dh=world.distanceTo(fixedAxis.closestPointToPoint(world,false,V()));let key=source.name+' / '+target.name,rec=stats.get(key)||{count:0,interior:0,first:state.gear,maxAxis:0,maxInterior:0,example:null};rec.count++;rec.maxAxis=Math.max(rec.maxAxis,Math.min(df,dh));if(ds>.003&&dt>.003&&Math.min(df,dh)>.003){rec.interior++;let depth=Math.min(ds,dt,df,dh);if(depth>rec.maxInterior){rec.maxInterior=depth;rec.example={gear:state.gear,world:world.toArray().map(n=>+n.toFixed(4)),sourceEdge:+ds.toFixed(4),targetEdge:+dt.toFixed(4),foldAxis:+df.toFixed(4),outerAxis:+dh.toFixed(4)}}}stats.set(key,rec);
    }
   }
  }
 }
}
for(const [k,v] of stats)assert.equal(v.interior,0,suffix+' '+k+' interior intersections: '+JSON.stringify(v.example));
console.log('PASS '+(freighter?'freighter ':'passenger ')+suffix+': 41 poses, both triangle-edge directions; no intersections >3 mm from both mesh boundaries and hinge axes');
`)(require(dir+'/../three.min.js'),assert,sign,suffix,process.argv[3]==='freighter');

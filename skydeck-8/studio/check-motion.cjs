// Run from studio with `node check-motion.cjs`.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['geometry','underside','keel','mechanics','covers','body','tail','wings','gear','engines'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert',code+`
const root=group('test'),rig=createRig(root),layers={rig,open:group('Open wells',root),closed:group('Closed doors',root)},make=(name,fn)=>{let plane=group(name,root);sectionLayers.set(plane,layers);fn({plane,gear:plane,...rig,surfaceDoors:true,paint,metal,navy});batch(plane)};
make('Gear',addGear);make('Fuselage',({plane})=>addBody(plane,{1:paint,'-1':paint},rig));make('Empennage',({plane})=>addTail(plane,{1:paint,'-1':paint},rig));make('Wing',addWings);make('Engine',addEngines);rig.finish();
const groups=rig.channels.map(c=>c.node),match=re=>groups.filter(o=>re.test(o.name));
for(const [re,count] of [[/-fan$/,4],[/-sleeve$/,4],[/Truck$/,4],[/^Wiper/,2],[/^doors /,10],[/^upper /,2],[/^cargo /,3],[/^Cover /,16],[/^spoiler-/,12],[/^flap-.*-aft$/,2],[/^flap-.*-main$/,4],[/^rudder-/,2],[/^elevator-/,4]])assert.equal(match(re).length,count,re.source);
// Measure the actual swept blade vertices rather than the intake OD.
for(const fan of match(/-fan$/)){
 const x=Number(fan.name.slice(5,-4)),y=Math.abs(x)>16?3.67:2.65;
 let radius=0;
 fan.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getX(i)-x,p.getY(i)-y));
 });
 assert(Math.abs(2*radius-104.7*0.0254)<0.00001,fan.name+' diameter '+2*radius);
}
function pose(t){rig.pose({gear:t,flaps:t,spoilers:t,reverse:t,fan:t*1.8,wiper:t,doors:Array(5).fill(t),upper:t,cargo:t,aileron:2*t-1,elevator:2*t-1,rudder:2*t-1});root.updateMatrixWorld(true);
 for(const o of groups){assert(o.matrix.elements.every(Number.isFinite));assert(o.children.length)}
 for(const w of match(/^Wiper/))for(const o of w.children)assert(o.geometry.attributes.position.array.every(Number.isFinite));
 return groups.map(o=>o.matrix.toArray().map(x=>Math.round(x*1e7)));}
pose(0);
const trailingPoint=node=>{
 const mesh=node.children.find(o=>o.isMesh),p=mesh.geometry.attributes.position;
 let j=0;for(let i=1;i<p.count;i++)if(p.getZ(i)>p.getZ(j)+1e-6)j=i;
 return V().fromBufferAttribute(p,j);
};
const flapTips=match(/^flap-/).map(node=>[node,trailingPoint(node)]);
pose(1);
for(const [node,tip] of flapTips){
 const deployed=tip.clone().applyMatrix4(node.matrix);
 assert(deployed.z>tip.z+.30&&deployed.y<tip.y-.25,node.name+' must extend aft and down');
}
for(const flap of match(/^flap-1-/)){
 const counterpart=groups.find(o=>o.name===flap.name.replace('flap-1-','flap--1-'));
 const p=V(10,5,40),q=p.clone();q.x=-q.x;
 p.applyMatrix4(flap.matrix);q.applyMatrix4(counterpart.matrix);q.x=-q.x;
 assert(p.distanceTo(q)<1e-6,flap.name+' must mirror the opposite wing');
}
const start=pose(0);
for(const cover of match(/^Cover Body /)){
 const angle=cover.quaternion.angleTo(new T.Quaternion());
 assert(angle>Math.PI/2&&angle<2,cover.name+' should hang alongside the strut');
}
const mid=pose(.5);for(const re of [/Truck$/,/^noseLeg/,/^flap-/,/^spoiler-/,/-sleeve$/ ,/-fan$/, /^(doors|upper|cargo) /]){
 const selected=match(re);assert(selected.length);for(const o of selected){let i=groups.indexOf(o);assert.notDeepEqual(mid[i],start[i],o.name)}}
for(const o of match(/^Cover Nose bay/))assert(o.quaternion.angleTo(new T.Quaternion())>1.5);
for(const o of match(/^Cover Wheel bay . outer/)){
 const inner=groups.find(n=>n.name===o.name.replace('outer','inner'));
 assert(inner.quaternion.angleTo(o.quaternion)>2.5,'outer bay panel must fold back against its carrier');
 const bounds=new T.Box3().setFromObject(o,true);
 assert(bounds.max.x<1.4&&bounds.min.x>-1.4,'folded panel must park near keel');
}
const bodyTrucks=match(/^body.*Truck$/);
for(const t of [.4,.5,.6,.7,.76]){
 pose(t);
 for(const truck of bodyTrucks)assert(truck.quaternion.angleTo(new T.Quaternion())<1e-6,truck.name+' must stay level while folding forward');
}
pose(.46);
for(const cover of match(/^Cover Wing .* outer$/))assert(cover.quaternion.angleTo(new T.Quaternion())>1.5,cover.name+' must clear the truck before closing');
pose(.65);
for(const cover of match(/^Cover Wing /))assert(cover.quaternion.angleTo(new T.Quaternion())<1e-6,cover.name+' must seat flush');
pose(.89);for(const o of match(/^Cover /)){
 const angle=o.quaternion.angleTo(new T.Quaternion());
 assert(/^Cover Wing /.test(o.name)?angle<1e-6:angle>.01,o.name);
}
for(let i=0;i<=240;i++){
 pose(i/240);
 for(const o of match(/^Cover Wheel bay /)){
  assert(new T.Box3().setFromObject(o,true).min.y>.01,o.name+' below ground at '+i/240);
  const p=o.children[0].geometry.attributes.position,side=o.name.includes(' L ')?-1:1;
  for(let k=0;k<p.count;k++)assert(side*V().fromBufferAttribute(p,k).applyMatrix4(o.matrix).x>0,'door crossed keel');
 }
}
pose(1);for(const o of match(/^Cover /))assert(o.quaternion.angleTo(new T.Quaternion())<1e-6);
for(const o of match(/Truck$|^noseLeg/))assert(!o.visible);for(const o of match(/-sleeve$/))assert(Math.abs(o.position.z-.8)<1e-6);
assert.deepEqual(pose(.5),mid);assert.deepEqual(pose(0),start);for(const o of match(/Truck$|^noseLeg/))assert(o.visible);
console.log('PASS:',groups.length,'moving assemblies, reversible poses, gear visibility, finite wipers, doors and engine travel');
`)(require('../three.min.js'),assert);

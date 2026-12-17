// Regression checks against constructed geometry (no browser or network needed).
const fs=require('node:fs'),assert=require('node:assert/strict');
const run=new Function('THREE',['geometry.js','underside.js','keel.js','body.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+`
 const groupBody=group('body'),cockpit=group('windshield');
 addBody(groupBody,{'1':paint,'-1':paint});
 for(const h of [-1,1])addWindshield(cockpit,h);
 function panes(root){return root.children.filter(o=>o.material===glass).map(o=>{
  o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
  return {center:b.getCenter(V()),size:b.getSize(V()),box:b};
 })}
 const doors=panes(groupBody).filter(p=>ports.some(z=>Math.abs(p.center.z-z-.208)<.0001));
 const header=cockpit.children.filter(o=>o.material===nickel && o.geometry.type==='BufferGeometry').map(o=>{
  const a=o.geometry.attributes.position;return Array.from({length:a.count},(_,i)=>a.getY(i)).filter((_,i)=>i%13===12);
 });
 const belly=seq(250,t=>section(20.6+26.4*t,PI));
 return {doors,header,belly,front:panes(cockpit),all:panes(groupBody)};
`);
const {doors,header,belly,front,all}=run(require('../three.min.js'));
assert.equal(doors.length,10);
assert.equal(front.length,6);assert.equal(header.length,6);
for(const y of header.flat())assert(Math.abs(y-8.91)<1e-5,'windshield header');
for(const p of front){
  assert(p.size.y>.38 && p.size.y<.71);assert(p.size.z>.4);
  assert(Math.abs(p.box.max.y-8.868)<1e-5,'glass top edge');
}
for(const p of all.filter(p=>p.center.y<7))assert(Math.abs(p.center.y-5.97)<1e-5,'main row');
for(const p of all.filter(p=>p.center.y>7&&p.center.z>9))assert(Math.abs(p.center.y-8.54)<1e-5,'upper row');
for(const [x,y] of belly)assert(Math.abs(x)<1e-6&&y>=1.75&&y<2.28);
console.log('PASS: 10 main-door lights on window line; six windshield panels share one header; level upper row; keel centered.');

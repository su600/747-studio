// Regression checks against constructed geometry (no browser or network needed).
const fs=require('node:fs'),assert=require('node:assert/strict');
const run=new Function('THREE',['geometry.js','underside.js','keel.js','body.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+`
 const groupBody=group('body'),cockpit=group('windshield'),freighter=group('freighter');
 addBody(groupBody,{'1':paint,'-1':paint});
 for(const h of [-1,1])addWindshield(cockpit,h);
 function panes(root){return root.children.filter(o=>o.material===glass).map(o=>{
  o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
  return {center:b.getCenter(V()),size:b.getSize(V()),box:b};
 })}
 const doors=panes(groupBody).filter(p=>ports.some(z=>Math.abs(p.center.z-z-.208)<.0001));
 const header=cockpit.children.filter(o=>o.material===nickel && o.geometry.type==='BufferGeometry').map(o=>{
  const a=o.geometry.attributes.position;
  if(Math.abs(a.getX(0))<.05){
   const rake=Math.atan2(a.getY(12)-a.getY(0),a.getZ(12)-a.getZ(0))*180/Math.PI;
   if(rake<42||rake>45)throw new Error('unexpected centre windshield rake: '+rake);
  }else if(a.getZ(12)>=a.getZ(0)&&a.getZ(a.count-1)>=a.getZ(a.count-13)){
   throw new Error('side glass must sweep aft toward the sill');
  }
  return Array.from({length:a.count},(_,i)=>a.getY(i)).filter((_,i)=>i%13===12);
 });
 const belly=seq(250,t=>section(20.6+26.4*t,PI));
 addBody(freighter,{'1':paint,'-1':paint},null,true);
 return {doors,header,belly,front:panes(cockpit),all:panes(groupBody),cargo:panes(freighter)};
`);
const {doors,header,belly,front,all,cargo}=run(require('../three.min.js'));
assert.equal(doors.length,10);
assert.equal(front.length,6);assert.equal(header.length,6);
for(const y of header.flat())assert(Math.abs(y-8.91)<1e-5,'windshield header');
for(const p of front){
  assert(p.size.y>.38 && p.size.y<.71);assert(p.size.z>.4);
  assert(Math.abs(p.box.max.y-8.868)<1e-5,'glass top edge');
}
for(const p of all.filter(p=>p.center.y<7))assert(Math.abs(p.center.y-5.97)<1e-5,'main row');
function upperWindows(panes,side){
 return panes.filter(({center:{x,y,z}})=>side*x>0&&y>7&&z>9).map(({center:{y,z}})=>{
  assert(Math.abs(y-8.54)<1e-5,'upper row');return z;
 }).sort((a,b)=>a-b);
}
function assertRows(ps,side,counts,gaps){
 const zs=upperWindows(ps,side);
 assert.deepEqual([zs.filter(z=>z<15.37).length,zs.filter(z=>z>15.37).length],counts);
 const found=[];
 for(let i=1;i<zs.length;i++){
  const distance=zs[i]-zs[i-1];
  if(distance>.510)found.push(i);else assert(Math.abs(distance-.508)<1e-5,'upper window pitch');
 }
 assert.deepEqual(found,gaps,'unexpected break in upper-deck window rows');
}
assertRows(all,-1,[10,17],[10,25]); // Port stairwell windows are separated from the cabin row.
assertRows(all,1,[10,16],[10]); // Starboard only breaks at the exit.
for(const side of [-1,1])assertRows(cargo,side,[3,0],[]); // 747-8F: 3 supernumerary windows per side.
const cargoDoorPanes=cargo.filter(p=>p.center.y<7);
assert.equal(cargoDoorPanes.length,1,'747-8F has Door 1L only on main deck');
assert(cargoDoorPanes[0].center.x<0&&Math.abs(cargoDoorPanes[0].center.z-9.5-.208)<.001,'Door 1L station');
for(const [x,y] of belly)assert(Math.abs(x)<1e-6&&y>=1.75&&y<2.28);
console.log('PASS: 10 main-door lights on 747-8I; Door 1L + 3 upper supernumerary windows on 747-8F; six windshield panels share one header; 747-8I upper-deck counts and gaps (27 port / 26 starboard); keel centered.');

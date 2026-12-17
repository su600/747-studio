// Verify the assembled geometry rather than only its configuration values.
const fs=require('node:fs'),assert=require('node:assert/strict');
const run=new Function('THREE','assert',['geometry.js','underside.js','keel.js','body.js','wings.js','gear.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+`
const half=group('Fuselage'),wing=group('Wing'),gear=group('Gear');
const layers={open:group('Open wells'),closed:group('Closed doors')};
sectionLayers.set(half,layers);sectionLayers.set(wing,layers);
const shell={1:paint.clone(),'-1':paint.clone()};addBody(half,shell);
addWings({plane:wing,paint,metal,navy});addGear({gear,paint,metal,navy});
// The lower cross-section must not fold back over itself. Check every 10 cm.
for(let i=0;i<=270;i++){
  let last=6;
  for(let j=0;j<=160;j++){
    const [x,y]=section(20+i/10,PI*.5*(1+j/160));
    assert(x>=-1e-6&&y<last+.00001&&y>1.75,'Invalid lower contour');last=y;
    if(j===160)assert(x<.00001,'keel split');
  }
}
for(const g of [half,wing,layers.open,layers.closed]){batch(g);shadeUnderside(g,shell);g.updateMatrixWorld(true)}
function up(part,x,z,doors=layers.open){
 const ray=new T.Raycaster(V(x,0,z),V(0,1,0));return ray.intersectObjects([part,doors],true)[0].distance;
}
for(const h of [-1,1]){
 const bodyInside=up(half,h*1.92,38.93),wingInside=up(wing,h*5.5,35.86);
 assert(bodyInside>2.64&&bodyInside<2.88,'solid body skin across gear opening');
 assert(wingInside>4.27&&wingInside<4.52,'solid wing skin across gear opening');
 assert(up(half,h*1.92,35.4)<1.95&&up(wing,h*5.5,33.7)<3.68,'missing lower skin');
 assert(up(half,h*.19,7.74)>3.31,'nose well not open');
 assert(up(half,h*.19,7.74,layers.closed)<2.88,'missing nose door');
 assert(up(half,h*1.92,38.93,layers.closed)<1.95,'missing body door');
 assert(up(wing,h*5.50,35.86,layers.closed)<3.96,'missing wing door');
}
gear.updateMatrixWorld(true);
const wheels=[];
gear.traverse(o=>{if(!o.isMesh)return;const b=new T.Box3().setFromObject(o,true);if(b.min.y<.001){assert(b.min.y>-.00001);wheels.push(b.getCenter(V()))}});
assert.equal(wheels.length,18,'tyres on ground');
for(const [x,z] of [[5.50,35.86],[1.92,38.93]])for(const h of [-1,1])for(const dx of [-.595,.595])for(const dz of [-.72,.72]){
 assert(wheels.some(p=>Math.abs(p.x-x*h-dx)<.001&&Math.abs(p.z-z-dz)<.001),'wheel location');
}
console.log('PASS: 271 contours, five open pockets and closed covers, §7.2 main wheel footprint, 18 tyre contacts.');
`);
run(require('../three.min.js'),assert);

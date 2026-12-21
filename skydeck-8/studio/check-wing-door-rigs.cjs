// Match the unit-test single rig against the viewer's shared-wing / per-airframe rigs.
const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['geometry','underside','keel','mechanics','covers','body','wings','gear'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('THREE','assert',code+`
const shell={1:paint.clone(),'-1':paint.clone()};
function assemble(split,freighter){
 const root=group('test'),wingRig=createRig(root),wingLayers={rig:wingRig,open:group('wing open',root),closed:group('wing closed',root)},wing=group('wing',root);
 if(split){sectionLayers.set(wing,wingLayers);addWings({plane:wing,...wingRig,paint,metal,navy});wingRig.finish()}
 const frame=split?group('airframe',root):root,bodyRig=split?createRig(frame):wingRig;
 const layers=split?{rig:bodyRig,open:group('body open',frame),closed:group('body closed',frame),wingReference:wingLayers}:wingLayers;
 const body=group('body',frame),gear=group('gear',frame);sectionLayers.set(body,layers);addGear({gear,...bodyRig,surfaceDoors:true,paint,metal,navy});addBody(body,shell,bodyRig,freighter);
 if(!split){sectionLayers.set(wing,wingLayers);addWings({plane:wing,...wingRig,paint,metal,navy})}
 return {root,wingRig,bodyRig,pose(s){wingRig.pose(s);if(split)bodyRig.pose(s);root.updateMatrixWorld(true)}};
}
const state={gear:0,wiper:0,flaps:0,spoilers:0,doors:Array(5).fill(0),upper:0,cargo:0};
for(const variant of [false,true]){
 const whole=assemble(false,variant),split=assemble(true,variant);
 for(const t of [0,.05,.14,.3,.44,.55,.72,1,.55,0]){
  state.gear=t;whole.pose(state);split.pose(state);
  for(const side of ['L','R']){
   const leaf=whole.wingRig.channels.find(c=>c.node.name==='Cover Wing '+side+' inner').node;
   const separate=split.bodyRig.channels.find(c=>c.node.name==='Wing fairing '+side).node;
   const bridge=leaf.children.find(m=>m.name==='Passage bridge'),separateBridge=separate.children.find(m=>m.name==='Passage bridge');
   assert(bridge&&separateBridge,'missing bridge');
   for(let i=0;i<16;i++)assert(Math.abs(leaf.matrixWorld.elements[i]-separate.matrixWorld.elements[i])<1e-7,'split door transform '+side+' @'+t);
   for(const [a,b] of [[bridge,separateBridge],[leaf.children.find(m=>m!==bridge&&m.material===bridge.material),separate.children[0]]]){
    const ap=a.geometry.attributes.position,bp=b.geometry.attributes.position;assert.equal(ap.count,bp.count);
    for(let i=0;i<ap.count;i++)assert(V().fromBufferAttribute(ap,i).applyMatrix4(a.matrixWorld).distanceTo(V().fromBufferAttribute(bp,i).applyMatrix4(b.matrixWorld))<1e-6,'split skin '+side+' @'+t);
   }
  }
 }
 console.log('PASS '+(variant?'freighter':'passenger')+': production wing/body rig split matches common-rig door geometry across 10 reversible poses.');
}
`)(require('../three.min.js'),assert);

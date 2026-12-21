// Run the unchanged gear checks with the viewer's two-rig assembly, adding
// both wing-fairing meshes to the collision targets and reversible-pose test.
const fs=require('node:fs');
let test=fs.readFileSync(__dirname+'/check-gear.cjs','utf8');
function replaceOnce(from,to){if(test.split(from).length!==2)throw Error('check-gear adapter out of date: '+from.slice(0,60));test=test.replace(from,to)}
replaceOnce(`const root=group('test'),rig=createRig(root),layers={rig,open:group('Open wells',root),closed:group('Closed doors',root)};
const gear=group('Gear',root),body=group('Fuselage',root),wing=group('Wing',root);
sectionLayers.set(body,layers);sectionLayers.set(wing,layers);
addGear({gear,...rig,surfaceDoors:true,paint,metal,navy});
addBody(body,{1:paint,'-1':paint},rig);addWings({plane:wing,...rig,paint,metal,navy});`,
`const root=group('test'),wingRig=createRig(root),wingLayers={rig:wingRig,open:group('Wing wells',root),closed:group('Wing closed',root)};
const wing=group('Wing',root);sectionLayers.set(wing,wingLayers);addWings({plane:wing,...wingRig,paint,metal,navy});wingRig.finish();
const frame=group('airframe',root),bodyRig=createRig(frame),layers={rig:bodyRig,open:group('Open wells',root),closed:group('Closed doors',root),wingReference:wingLayers};
const gear=group('Gear',frame),body=group('Fuselage',frame);sectionLayers.set(body,layers);
addGear({gear,...bodyRig,surfaceDoors:true,paint,metal,navy});addBody(body,{1:paint,'-1':paint},bodyRig);
const rig={channels:[...wingRig.channels,...bodyRig.channels],pose(s){wingRig.pose(s);bodyRig.pose(s)}};`);
replaceOnce(`for(const n of passage)for(const m of n.children)surfaces.push([m,n.name]);`,
`for(const n of passage)for(const m of n.children)surfaces.push([m,n.name]);
const fairings=channels.filter(n=>/^Wing fairing /.test(n.name));assert.equal(fairings.length,2);
for(const n of fairings)for(const m of n.children)surfaces.push([m,n.name]);`);
replaceOnce(`^(Cover |Passage |wing skin|skin|well)`,`^(Cover |Passage |Wing fairing |wing skin|skin|well)`);
const poses='/Truck$|Leg$|^Cover |^Passage /';
if(test.split(poses).length!==3)throw Error('check-gear pose selector changed');
test=test.split(poses).join('/Truck$|Leg$|^Cover |^Passage |^Wing fairing /');
new Function('require','__dirname',test)(require,__dirname);

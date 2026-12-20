// Photography poses, not flight dynamics. Positive X pitches the nose up;
// positive Z lowers the port wing. Maintain a fixed centre of rotation.
const attitude=(()=>{
 const pad=$('#attitude'),held=new Map(),keys={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,1],ArrowRight:[0,-1]};
 const noseAxis=new THREE.Vector3(0,6.667,0);
 let pitch=0,bank=0,p=0,b=0;
 const active=()=>ready&&motion.location!==1&&!motion.locked&&!$('dialog').open;
 function nudge(key,n){const [x,y]=keys[key];p=Math.max(-15,Math.min(20,p+x*n));b=Math.max(-35,Math.min(35,b+y*n));}
 function begin(id,key){if(!active()||held.has(id))return;held.set(id,{key,age:0});nudge(key,1)}
 function level(){held.clear();p=b=0}
 function apply(){
  aircraft.rotation.set(pitch*rad,0,bank*rad,'XYZ');
  aircraft.position.copy(noseAxis).sub(noseAxis.clone().applyQuaternion(aircraft.quaternion));
  aircraft.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;
  $('#level').title=`俯仰 ${Math.round(pitch)}° / 侧倾 ${Math.round(-bank)}° · 点击回平（0）`;invalidate();
 }
 function sceneChanged(id){
  pad.hidden=id===1;$('#runwayLock').hidden=id!==1;held.clear();
  // Airborne scenery uses a modest +2° pitch attitude as its level-cruise pose.
  // The runway and studio remain geometrically level; this is a display pose,
  // not a flight-dynamics or flight-path-angle calculation.
  p=pitch=id>1?2:0;b=bank=0;apply();
 }
 function update(dt){
  if(!active()){held.clear();return}
  for(const item of held.values()){item.age+=dt;if(item.age>.2)nudge(item.key,dt*14)}
  if(pitch===p&&bank===b)return;
  const ease=(v,d)=>Math.abs(v-d)<.015?d:mix(v,d,1-Math.exp(-15*dt));
  pitch=ease(pitch,p);bank=ease(bank,b);apply();
 }
 window.addEventListener('keydown',e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('select,input,textarea,[contenteditable]'))return;
  if(e.key==='0'){level();return}if(!Object.hasOwn(keys,e.key))return;
  e.preventDefault();if(!e.repeat)begin(e.key,e.key);
 });
 window.addEventListener('keyup',e=>held.delete(e.key));
 window.addEventListener('blur',()=>held.clear());document.addEventListener('visibilitychange',()=>held.clear());
 // Suppress touch callouts and context menus only on the attitude controls.
 pad.addEventListener('contextmenu',e=>e.preventDefault());
 pad.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 for(const button of pad.querySelectorAll('[data-direction]')){
  button.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);begin(e.pointerId,button.dataset.direction)};
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>held.delete(e.pointerId);
  button.onclick=e=>{if(e.detail===0&&active())nudge(button.dataset.direction,1)};
 }
 $('#level').onpointerup=e=>{if(e.pointerType==='touch')level()};
 $('#level').onclick=level;
 return {update,level,sceneChanged,noseAxis,state:()=>({pitch,bank,targetPitch:p,targetBank:b})};
})();

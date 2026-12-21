const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'}),canvas=renderer.domElement;
document.body.append(canvas);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
// A fixed luminance grain layer keeps still images stable even during orbit.
const grain=document.createElement('canvas');grain.width=grain.height=192;
{
 const g=grain.getContext('2d'),p=g.createImageData(192,192);let seed=747;
 for(let i=0;i<p.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;p.data[i]=p.data[i+1]=p.data[i+2]=seed>>>24;p.data[i+3]=255}
 g.putImageData(p,0,0);const film=document.createElement('div');film.setAttribute('aria-hidden','true');film.style.cssText=`position:fixed;inset:0;z-index:1;pointer-events:none;background:url(${grain.toDataURL()});opacity:.034;mix-blend-mode:overlay`;document.body.insertBefore(film,$('#planeData'));
}
const scene=new T.Scene(),aircraft=group('Boeing 747-8 Intercontinental',scene),cam=new T.PerspectiveCamera(31,1,.12,30000),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,30000);
let camera=cam,az,el,dist,mode=0,zoom=1,spin=false,dirty=false,ready=false,night=false,activePaint=0;
const target=V(0,6,38),centerOf=V(0,6,38),rad=PI/180;
const stance={open:group('Open wells',aircraft),closed:group('Closed doors',aircraft)};
stance.closed.visible=false;
let motion,photo,timeSlot=2,trails=false,trailPending=false,frameDelta=0;
const skies=[['#787d9c','#ffd9ad','#bbabb1'],['#86b5df','#e2eef5','#c9d5da'],['#aec3d6','#f6f8f9','#d7dfe5'],['#5b6286','#ffc088','#9a766a'],['#0c1734','#485e87','#1b2a43']];
function timeTo(i){timeSlot=i;studioIcons.time(i);night=i===4;document.body.classList.toggle('night',night);document.body.style.background=`linear-gradient(180deg,${skies[i][0]},${skies[i][1]} 54%,${skies[i][2]})`;photo.setTime(i);renderer.shadowMap.needsUpdate=true;invalidate()}
const key=new T.DirectionalLight(0xfff5e3,1.94),fill=new T.HemisphereLight(0xf1f7ff,0xc8d2e2,1.21),rim=new T.DirectionalLight(0xd9edff,1.04);
key.target.position.copy(centerOf);key.position.set(-54,96,5);rim.position.set(35,30,62);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:4,far:206});key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00038;key.shadow.normalBias=.074;
const bounce=new T.DirectionalLight(0xfff2de,0);bounce.position.set(-61,-24,8);bounce.target=key.target;
scene.add(key,key.target,fill,rim,bounce);
// Analytic reflection dome with softboxes, horizon cards and dark floor.
function studio(){
 const c=document.createElement('canvas');c.width=1024;c.height=512;let x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);
 for(let [stop,color] of [[0,'#c3d7eb'],[.29,'#e1eeff'],[.45,'#a0b6d3'],[.49,'#627793'],[.52,'#243243'],[.68,'#6c7a8a'],[1,'#99a2aa']])g.addColorStop(stop,color);
 x.fillStyle=g;x.fillRect(0,0,1024,512);x.fillStyle='white';for(let p of [[55,165,300,27],[403,80,85,142],[565,201,348,13],[50,234,176,6],[755,70,110,45]])x.fillRect(...p);
 const env=new T.CanvasTexture(c);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;
}
const ground=group('Studio floor',scene),floor=mesh(ground,new T.PlaneGeometry(290,290),new T.ShadowMaterial({opacity:.18}));floor.position.set(0,-.02,38);floor.rotation.x=-PI/2;floor.receiveShadow=true;
function contact(x,z,w,l,a){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#081826');gr.addColorStop(.43,'#12253872');gr.addColorStop(1,'#15243300');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
 const o=mesh(ground,new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:a,depthWrite:false}));o.position.set(x,-.009,z);o.rotation.x=-PI/2}
contact(0,34,16,84,.29);contact(0,39,36,24,.18);contact(0,7.74,3.1,2.05,.8);
for(const h of [-1,1]){for(const {x,z} of Object.values(trucks))contact(h*x,z,4.55,5,.87);contact(h*11.93,30,6.5,12,.42);contact(h*21.18,39,7,13,.25)}
// Only these five cameras belong in the toolbar. Detail shots stay available to the action panel.
const quickViews=[0,2,1,3,9];
const presets=[
 ['全景',-123,10,-1,6,35.6,101],['正侧',-90,0,0,8,38.125,85,1],['正前',180,0,0,8.4,37,77,1],['俯视',180,90,0,6,38.125,84,1],
 ['机头',-130,3,-.8,6.1,7,20],['发动机',-150,5,-11.93,2.78,29.65,9.4],['起落架',-56,-3,-4.45,1.86,37.7,11.4],['机尾',-62,9,0,12.15,65.6,31],['机腹',-144,-50,0,4.5,37,91],['后视',-32,22,-1,7,40,102],['右侧',90,0,0,8,38.125,85,1],['前斜',-150,7,0,6,36.6,94],
 ['风挡',180,0,0,8.43,5.21,4.5,1],['窗带',-90,0,0,7.23,11.83,19.5,1],['腹部近景',-116,-54,0,2.2,31,29,1],['正下方',90,-90,0,2.5,33.4,33.5,1],['翼根',-126,-12,-3.23,3.45,24.5,12.1],['后整流罩',-52,-23,-1.9,2.9,41.66,13.6],['轮舱',-139,-46,-4.57,3.11,35.84,5.8],['仰拍',-151,-24,0,4,35,82],['进气口',-116,-35,-2.85,2.65,25.9,6.5],
 ['机鼻侧影',-90,0,0,6.35,5.52,13.35,1],['机鼻俯视',90,90,0,5.6,5.52,13.35,1],['风挡斜视',-143,8,-.25,7.35,4.675,11.9],
 ['飞行',-132,21,0,6,36,97],['收放轮',-133,-34,-.7,2.4,37.6,18.4],['翼面',-21,31,-14,4,41,31],['反推',-68,4,-11.95,3.2,30.54,12],['客门',-104,4,-2.78,6,9.5,6.4],['上层门',-96,23,-2,8.5,15.35,6.2],['货舱',108,-5,2.77,4,13.3,9.2],['机头正面',180,0,0,6.02,5,12.9,1],['扰流板',-30,8,-14,5,40,25]];
function mark(selector,index){all(selector).forEach((b,i)=>{b.classList.toggle('on',i===index);b.setAttribute('aria-pressed',String(i===index))})}
// Animate the visible frame, not just the camera position. Zoom remains
// continuous when a perspective view changes to an orthographic profile.
let flight=null,perspective=1;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Reserve the rail's footprint only for full-aircraft views. Measure on
// resize, never on menu open or while toggling the clean view.
let railEdge=0;
function framing(i){
 const base=presets[i][6],height=i===3?102:i===8?91:i===9?55:i<=2||i===10||i===11?39:i===13?8.4:i===19||i===24?45:i===31?10.8:base*.65;
 const wide=[0,1,2,3,8,9,10,11,19,24].includes(i);
 if(!wide)return Math.max(base*innerHeight/innerWidth,height)*(innerWidth<=640?1.03:1);
 const w=innerWidth,h=innerHeight;
 const overview=i===0||i===24;
 const margin=Math.max(0,railEdge+8-w*(overview ? .105 : .045));
 // The diagonal default view needs less horizontal space on tall screens.
 const portrait=clamp((h/w-1)*1.5);
 const widthFit=base*(i===0?1-.125*portrait:1)*h/Math.max(w*.65,w-2*margin);
 const heightFit=height*h/Math.max(h*.58,h-Math.max(0,132-h*.16));
 return Math.max(widthFit,heightFit);
}
function select(i,duration=0){
 const [,a,e,x,y,z]=presets[i],endAz=i===3?0:a*rad,endEl=e*rad,endTarget=V(x,y,z),endProjection=presets[i][7]?0:1;
 const span=framing(mode)/zoom;
 mode=i;stopSpin();flight=null;
 if(ready&&duration&&!reduceMotion.matches){
  const delta=endAz-az;
  flight={start:performance.now(),duration,az,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),el,endEl,origin:target.clone(),endTarget,span,perspective,endProjection};
  zoom=framing(i)/span;
 }else{az=endAz;el=endEl;target.copy(endTarget);zoom=1;perspective=endProjection}
 mark('footer button',quickViews.indexOf(i===24?0:i));invalidate();
}
function advanceFlight(now){
 const f=flight;if(!f)return;
 const t=smooth((now-f.start)/f.duration),end=framing(mode);
 az=f.az+t*f.turn;el=mix(f.el,f.endEl,t);target.lerpVectors(f.origin,f.endTarget,t);
 // Pull back slightly on long trips between two details to clear the airframe.
 const arc=Math.max(0,f.origin.distanceTo(f.endTarget)-Math.max(end,f.span)*.55);
 zoom=end/(f.span*Math.pow(end/f.span,t)+4*t*(1-t)*arc);
 perspective=mix(f.perspective,f.endProjection,t);
 if(t>=1){zoom=1;flight=null}invalidate();
}
function setPaint(i){
 if((i===4)!==(activePaint===4)){
  motion.stopDemo();useAirframe(i===4);
 }
 activePaint=i;$('#brandName').textContent=brandNames[i];$('#brandToggle img').src=brandLogos[i];document.body.classList.toggle('freight',i===4);all('.brand-option').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.paint)===i)));$('#brandOptions').hidden=true;$('#brandToggle').setAttribute('aria-expanded','false');
 repaint(i,Math.min(8192,renderer.capabilities.maxTextureSize));$('#caption b').innerText=['AIR CHINA   /   B-2485','LUFTHANSA   /   D-ABYA','AIR FORCE ONE   /   VC-25B · 旧版蓝白','LUFTHANSA 100   /   D-ABYN','SF AIRLINES   /   747-8F · B-2422 配色','ANA   /   747-8I 概念涂装','BOEING   /   747-8I · SUNRISE','AIR FORCE ONE   /   VC-25B · 2026 新涂装'][i];invalidate()}
const positionLamps=[],lampView=new T.Vector3(),lampRotation=new T.Quaternion();
let lampGlow;
function positionLamp(parent,p,side,aft){
 if(!lampGlow){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  for(const [r,a] of [[0,1],[.12,.99],[.23,.7],[.42,.24],[.70,.045],[1,0]])g.addColorStop(r,`rgba(255,255,255,${a})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);lampGlow=new T.CanvasTexture(c);
 }
 const color=aft?0xfff6e8:side<0?0xff2618:0x26ff85;
 const glow=new T.Sprite(new T.SpriteMaterial({map:lampGlow,color,depthWrite:false,toneMapped:false}));
 glow.name=aft?'Aft white position light':side<0?'Port red position light':'Starboard green position light';
 glow.position.fromArray(p);parent.add(glow);positionLamps.push({glow,side,aft});
}
function updatePositionLamps(camera,frameMetres){
 if(camera.isOrthographicCamera){
  camera.getWorldDirection(lampView).negate().applyQuaternion(lampRotation.copy(aircraft.quaternion).invert());
 }else aircraft.worldToLocal(lampView.copy(camera.position));
 const size=Math.max(.31,frameMetres*(night?11:8)/Math.max(1,canvas.clientHeight));
 // Use the wing pair's centreline so both colours remain readable head-on.
 const x=lampView.x,z=lampView.z-(camera.isOrthographicCamera?0:44);
 for(const {glow,side,aft} of positionLamps){
  const angle=Math.atan2(aft?Math.abs(x):x*side,aft?z:-z)/rad;
  // Fade at sector edges so the lights do not pop during a turntable orbit.
  const weight=smooth((angle+5)/10)*smooth(((aft?75:115)-angle)/10);
  glow.visible=weight>.001;glow.material.opacity=weight*(night?1:.86);glow.scale.set(size,size,1);
 }
}
function redraw(){
 if(!ready)return;const aspect=innerWidth/innerHeight,scale=framing(mode)/zoom;
 camera=perspective<.001?ortho:cam;
 dist=camera===ortho?Math.max(155,110/zoom):Math.min(6000,scale/(2*Math.tan(15.5*rad)*perspective));
 if(camera===cam)cam.fov=2*Math.atan(scale/(2*dist))/rad;
 if(camera===ortho){ortho.right=scale*aspect/2;ortho.left=-ortho.right;ortho.top=scale/2;ortho.bottom=-ortho.top}else cam.aspect=aspect;
 const aim=target.clone().applyQuaternion(aircraft.quaternion).add(aircraft.position);
 camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(dist).add(aim);
 camera.up.set(0,1,0);if(Math.abs(el)>1.5707)camera.up.set(0,0,-1);if(el< -1.5707)camera.up.set(-1,0,0);if(mode===22&&el>1.5707)camera.up.set(1,0,0);camera.lookAt(aim);camera.updateProjectionMatrix();
 updatePositionLamps(camera,scale);
 photo.update(frameDelta,camera,motion.location);frameDelta=0;
 camera.clearViewOffset();
 ground.visible=aircraft.quaternion.w===1&&!motion.location&&!stance.closed.visible&&el>.007&&camera.position.y>0&&mode!==3;
 motion.world.update(0,camera);renderer.render(scene,camera);planeData.draw(camera);
}
function invalidate(){dirty=true}
let previous=0,skyElapsed=0;
function animate(now){
 const dt=Math.min(.12,Math.max(0,(now-previous)/1000));previous=now;
 if(!motion.locked){
  advanceFlight(now);
  if(spin&&!motion.paused){az+=dt*.22;dirty=true}
  attitude.update(dt);
  if(motion.update(dt))dirty=true;
  if(settleTrailRequest())dirty=true;
  if(!motion.paused&&trails&&motion.location!==1){frameDelta+=dt;dirty=true}
  if(motion.location&&!motion.paused){skyElapsed+=dt;if(skyElapsed>.12){motion.world.update(skyElapsed,camera);skyElapsed=0;dirty=true}}
  if(dirty){dirty=false;redraw()}
 }
 requestAnimationFrame(animate);
}
function resize(){
 const viewport=window.visualViewport;
 const visible=viewport && Math.abs(viewport.scale-1)<0.01 ? Math.min(innerHeight,viewport.height) : innerHeight;
 document.documentElement.style.setProperty('--screen',Math.floor(visible)+'px');
 const rail=$('#photoRail'),css=getComputedStyle(rail);
 railEdge=parseFloat(css.left)+parseFloat(css.width)||0;
 const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
 if(!w||!h)return;
 const ratio=Math.min(devicePixelRatio,2,2800/w,2200/h);
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 renderer.setSize(w,h,false);invalidate()}
function stopSpin(){spin=false;$('#spin').setAttribute('aria-pressed','false')}
$('#spin').onclick=()=>{if(spin)return stopSpin();flight=null;if(![0,9,11,24].includes(mode))select(motion.location>1?24:0);spin=true;$('#spin').setAttribute('aria-pressed','true')};
const timeButton=$('#time'),timeChoices=$('#timeChoices');
function positionTime(){
 if(timeChoices.hidden)return;
 const r=timeButton.getBoundingClientRect(),rail=$('#photoRail').getBoundingClientRect();
 const top=Math.min(r.top-5,innerHeight-timeChoices.offsetHeight-8);
 timeChoices.style.top=Math.max(8,top)+'px';timeChoices.style.left=(rail.right+9)+'px';
}
function closeTime(restore=false){
 timeChoices.hidden=true;timeButton.setAttribute('aria-expanded','false');
 if(restore)timeButton.focus({preventScroll:true});
}
timeButton.onclick=()=>{
 if(!ready)return;if(!timeChoices.hidden)return closeTime();
 motion.menu('');$('#brandOptions').hidden=true;$('#brandToggle').setAttribute('aria-expanded','false');
 timeChoices.hidden=false;timeButton.setAttribute('aria-expanded','true');positionTime();
 timeChoices.children[timeSlot].focus({preventScroll:true});
};
timeChoices.onclick=e=>{const b=e.target.closest('[data-time]');if(!b)return;timeTo(Number(b.dataset.time));closeTime(true)};
timeChoices.onkeydown=e=>{
 const i=Number(e.target.dataset.time),n=timeChoices.children.length;
 const j={ArrowUp:(i+n-1)%n,ArrowDown:(i+1)%n,Home:0,End:n-1}[e.key];
 if(j!==undefined){e.preventDefault();e.stopPropagation();timeChoices.children[j].focus()}
};
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{if(!timeChoices.hidden&&!e.target.closest('#time,#timeChoices'))closeTime()});
document.addEventListener('keydown',e=>{if(!timeChoices.hidden&&['Escape','KeyM','KeyH'].includes(e.code))closeTime(e.key==='Escape')});
window.visualViewport?.addEventListener('resize',()=>{
 if(Math.abs(window.visualViewport.scale-1)<0.01){resize();positionTime()}
});
window.addEventListener('resize',positionTime);$('#photoRail').addEventListener('scroll',positionTime);
function syncTrails(){
 const runway=motion.location===1;
 if(runway&&trailPending)trailPending=false;
 // Gear value 1 means stowed; 0 means down. Never render trails while any
 // gear remains deployed, even if another control path changed the gear.
 if(!runway&&trails&&motion.s.gear<.9999){trails=false;trailPending=true;motion.set('gear',1)}
 const enabled=trails&&!runway&&motion.s.gear>=.9999,button=$('#trails');
 photo.setTrails(enabled);button.disabled=runway;button.classList.toggle('on',enabled);
 button.setAttribute('aria-pressed',String(enabled));
 button.textContent='航迹云 · '+(runway?'跑道停用':trailPending?'收轮后开启':enabled?'开':'关');invalidate();
}
function setTrailMode(on){
 trailPending=false;trails=!!on;
 if(trails&&motion.location!==1&&motion.s.gear<.9999){
  trails=false;trailPending=true;motion.set('gear',1);
 }
 syncTrails();
}
function settleTrailRequest(){
 if(!trailPending||motion.location===1||motion.s.gear<.9999)return false;
 trailPending=false;trails=true;syncTrails();return true;
}
$('#trails').onclick=()=>{
 if(!ready||motion.location===1)return;
 if(trailPending){trailPending=false;syncTrails();return}
 setTrailMode(!trails);
};
$('#clean').onclick=()=>{motion.menu('');document.body.classList.toggle('clean');invalidate()};$('#info').onclick=()=>$('dialog').showModal();
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
let previewTimer;
function previewPhoto(source){
 const frame=$('#snapshot'),image=document.createElement('canvas');
 const factor=Math.min(1,960/Math.max(source.width,source.height));
 image.width=Math.round(source.width*factor);image.height=Math.round(source.height*factor);
 image.getContext('2d').drawImage(source,0,0,image.width,image.height);
 frame.replaceChildren(image);frame.hidden=false;
 for(const a of frame.getAnimations?.()||[])a.currentTime=0;
 clearTimeout(previewTimer);previewTimer=setTimeout(()=>{frame.hidden=true;frame.replaceChildren()},2000);
}
$('#shot').onclick=()=>{redraw();const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;let ctx=c.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,c.height);skies[timeSlot].forEach((s,i)=>grad.addColorStop([0,.54,1][i],s));ctx.fillStyle=grad;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(canvas,0,0);ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.034;ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,c.width,c.height);previewPhoto(c);const name=`747-8_${activePaint}_${mode}.png`;c.toBlob(b=>{if(b)download(b,name);else alert('无法生成照片，请稍后重试。')})};
async function exportModel(){
 const copy=group('747-8'),baked=[];aircraft.updateMatrixWorld(true);
 aircraft.traverseVisible(o=>{if(!o.isMesh)return;let g=o.geometry;
  if(!o.matrixWorld.equals(new T.Matrix4())){g=g.clone().applyMatrix4(o.matrixWorld);baked.push(g)}
  const m=mesh(copy,g,o.material);m.name=o.parent.name;
 });
 try{return await new TExporter().parseAsync(copy,{binary:true,onlyVisible:true,maxTextureSize:8192})}
 finally{baked.forEach(g=>g.dispose())}
}
const TExporter=window.GLTFExporter;
$('#glb').onclick=async function(){motion.lock(true);this.disabled=true;this.textContent='正在打包…';try{const bytes=await exportModel();download(new Blob([bytes],{type:'model/gltf-binary'}),['B-2485','D-ABYA','Air-Force-One-old','D-ABYN','SF-747-8F-concept','ANA-747-8I-concept','Boeing-747-8I-Sunrise','Air-Force-One-new'][activePaint]+(stance.closed.visible?'-gear-up':'')+'.glb')}catch(e){alert(e.message)}finally{motion.lock(false);this.disabled=false;this.textContent='导出当前姿态 GLB'}};
const drag=new Map();let moved=0,pair=null,gestureFrame=0,ignoreRemaining=false;
canvas.oncontextmenu=e=>e.preventDefault();
function pairState(){
 const [a,b]=drag.values();return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,gap:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
}
// Require one gesture to lead clearly; use total intent since the second
// finger arrived. A zoom never pans, even if the user's fingers are asymmetric.
function applyPair(){
 gestureFrame=0;if(!pair||drag.size!==2)return;
 const now=pairState();
 if(!pair.kind){
  const travel=Math.hypot(now.x-pair.origin.x,now.y-pair.origin.y);
  const spread=Math.abs(now.gap-pair.origin.gap);
  if(Math.max(travel,spread)<12)return;
  if(spread>travel*1.55)pair.kind='zoom';
  else if(travel>spread*1.55)pair.kind='pan';
  else return;
  // Apply the motion that confirmed the intent so content stays under the fingers.
  pair.last=pair.origin;
 }
 const prev=pair.last;
 if(pair.kind==='zoom')dolly(now.gap/prev.gap);
 else pan(now.x-prev.x,now.y-prev.y);
 pair.last=now;invalidate();
}
canvas.onpointerdown=e=>{
 if(!ready||drag.size>=2)return;
 document.activeElement?.blur?.();stopSpin();flight=null;
 if(!drag.size){moved=0;ignoreRemaining=false}
 canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY]);
 if(drag.size===2){const origin=pairState();pair={origin,last:origin,kind:null};moved=10}
};
function pan(dx,dy){let k=(camera===ortho?ortho.top:dist*Math.tan(cam.fov*rad*.5))*2/innerHeight;const q=aircraft.quaternion.clone().invert().multiply(camera.quaternion);target.add(V(-dx*k,dy*k,0).applyQuaternion(q))}
function dolly(f){zoom=Math.max(.18,Math.min(zoom*f,mode<=3?35:10));invalidate()}
canvas.onpointermove=e=>{let p=drag.get(e.pointerId);if(!p)return;let x=e.clientX,y=e.clientY,dx=x-p[0],dy=y-p[1];moved+=Math.abs(dx)+Math.abs(dy);
 drag.set(e.pointerId,[x,y]);
 if(drag.size===2){if(!gestureFrame)gestureFrame=requestAnimationFrame(applyPair);return}
 if(ignoreRemaining)return;
 if(e.buttons!==1||e.shiftKey)pan(dx,dy);else{az-=dx*.006;el=Math.max(-1.569,Math.min(1.569,el+dy*.006))}
 invalidate()};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(!drag.has(e.pointerId))return;
 if(pair){cancelAnimationFrame(gestureFrame);if(e.type==='pointerup')applyPair();gestureFrame=0;pair=null;ignoreRemaining=true}
 drag.delete(e.pointerId);if(e.type==='pointerup'&&moved<4)document.body.classList.remove('clean');
};
canvas.onwheel=e=>{e.preventDefault();stopSpin();flight=null;dolly(Math.exp(-.001*e.deltaY))};
canvas.ondblclick=e=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);const candidates=[];aircraft.traverseVisible(o=>{if(o.isMesh)candidates.push(o)});const hit=ray.intersectObjects(candidates,false)[0];if(hit){target.copy(aircraft.worldToLocal(hit.point.clone()));dolly(2.7)}else select(mode)};
window.onkeydown=e=>{if(!ready||$('dialog').open||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){document.body.classList.remove('clean');motion.menu('')}if(e.code==='KeyH')$('#clean').click();if(e.code==='KeyG'&&!e.repeat)motion.toggle('gear');if(e.code==='KeyM'&&!e.repeat)$('#ops').click();if(e.code==='KeyN'&&!e.repeat)select(mode===31?21:mode===21||mode===22?mode+1:31);if(e.code==='KeyB'&&!e.repeat)select(mode>=14&&mode<20?mode+1:14);if(/^[1-5]$/.test(e.key)&&e.target.tagName!=='SELECT')select(quickViews[+e.key-1],500)};
async function init(){
 resize();window.onresize=resize;studio();await logos();motion=controls();stance.rig=motion.rig;motion.rig.surfaceDoors=true;
 quickViews.forEach((id,i)=>{const b=document.createElement('button');b.innerHTML=studioIcons.view(i)+`<span>${presets[id][0]}</span>`;b.setAttribute('aria-keyshortcuts',String(i+1));b.onclick=()=>select(id,500);$('footer').append(b)});
 brandNames=['中国国航','汉莎航空','空军一号-旧','汉莎百年 · D-ABYN','顺丰货机 · 747-8F','全日空 · ANA','波音原厂 · Sunrise','空军一号-新'];
 const blueMark='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#7db3d0" d="M0 0h64v64H0z"/><path fill="#1c496b" d="M0 0h64v22H0z"/><path fill="#d7b25e" d="M0 22h64v4H0z"/><circle cx="32" cy="43" r="14" fill="#132841" stroke="#d7b25e" stroke-width="2.5"/><path fill="#f1dc9e" d="m32 32 2.8 8.2h8.6l-7 5.1 2.7 8.2-7.1-5.1-7.1 5.1 2.7-8.2-7-5.1h8.6z"/></svg>');
 const af1NewMark='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#f8f9fa" d="M0 0h64v26H0z"/><path fill="#b51d29" d="M0 24h64v9H0z"/><path fill="#cca44b" d="M0 34.5h64v3.5H0z"/><path fill="#0b1d3a" d="M0 38h64v26H0z"/><circle cx="32" cy="51" r="9.5" fill="#132841" stroke="#e6d493" stroke-width="2"/><path fill="#f8f9fa" d="m32 43.5 2 5.7h6l-4.9 3.5 1.9 5.7-5-3.6-5 3.6 1.9-5.7-4.9-3.5h6z"/></svg>');
 const sfMarkIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#18202b"/><path d="M30 7a25 25 0 0 0-22 25M34 57a25 25 0 0 0 22-25" fill="none" stroke="white" stroke-width="5"/><text x="14" y="41" font-size="25" font-family="Arial" font-weight="bold" fill="white">SF</text><circle cx="47" cy="21" r="4" fill="#e92739"/></svg>');
 brandLogos=[EMBLEMS.ph,EMBLEMS.bird,blueMark,EMBLEMS.bird,sfMarkIcon,anaIcon(),boeingIcon(),af1NewMark];
 const brandOptions=$('#brandOptions');[0,1,2,7,3,4,5,6].forEach(i=>{const b=document.createElement('button');b.className='brand-option';b.dataset.paint=String(i);b.setAttribute('aria-pressed',String(i===0));b.innerHTML=`<img alt=""><span>${brandNames[i]}</span>`;b.querySelector('img').src=brandLogos[i];b.onclick=()=>setPaint(i);brandOptions.append(b)});
 $('#brandToggle').onclick=()=>{if(brandOptions.hidden)motion.menu('');brandOptions.hidden=!brandOptions.hidden;$('#brandToggle').setAttribute('aria-expanded',String(!brandOptions.hidden))};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!brandOptions.hidden){$('#brandToggle').click();$('#brandToggle').focus()}});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.nav-brand-select')){brandOptions.hidden=true;$('#brandToggle').setAttribute('aria-expanded','false')}});
 assemble();photo=photography(scene,renderer,{key,fill,rim,bounce,ground,aircraft});timeTo(2);
 startViewer();
}
// Keep one common wing/tail/engine rig. Only the active body is attached to
// the scene, so picking, shadows, animation and GLB export see one aircraft.
const airframes=new Map(),engineBadges=[];
let currentFrame;
function finishParts(rig,layers,root){
 rig.finish();
 for(const {node} of rig.channels)shadeUnderside(node,shell);
 batch(layers.open);batch(layers.closed);shadeUnderside(layers.closed,shell);
 function lighting(o){
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=!o.material.transparent;
  o.material.envMapIntensity=o.material===glass?.31:.73;
  if(o.material.userData.freighterBadge!==undefined)engineBadges.push(o);
 }
 root.traverse(lighting);
 if(root!==aircraft){layers.open.traverse(lighting);layers.closed.traverse(lighting)}
}
function assemble(){
 for(const [name,make] of [['Empennage',addTail],['Wing',addWings],['GEnx-2B',addEngines]]){
  const plane=group(name,aircraft);sectionLayers.set(plane,stance);
  if(make===addTail)addTail(plane,fin,motion.rig);
  else make({...motion.rig,plane,paint:make===addEngines?cowling:paint,metal,navy,positionLamp,switchBadges:true});
  batch(plane);if(make===addWings)shadeUnderside(plane,shell);
 }
 finishParts(motion.rig,stance,aircraft);
 useAirframe(false);
}
function buildAirframe(freighter){
 const root=group(freighter?'747-8F':'747-8I'),rig=createRig(root);
 const firstShade=occlusionSets.length;
 rig.surfaceDoors=true;
 const layers={rig,open:group('Open wells'),closed:group('Closed doors'),wingReference:stance};
 // Gear and body share moving door leaves, registration plates and taxi lights.
 const gear=group('Gear',root),body=group('Fuselage',root);
 sectionLayers.set(gear,layers);sectionLayers.set(body,layers);
 addGear({...rig,freighter,plane:gear,gear,paint,metal,navy,positionLamp});batch(gear);
 addBody(body,shell,rig,freighter);batch(body);shadeUnderside(body,shell);
 finishParts(rig,layers,root);
 return {root,...layers,labels:{...gearLabels},shading:occlusionSets.splice(firstShade)};
}
function useAirframe(freighter){
 const channels=motion.rig.channels;
 if(currentFrame){
  const {root,open,closed,rig}=currentFrame;
  root.removeFromParent();open.removeFromParent();closed.removeFromParent();
  channels.length-=rig.channels.length;
  occlusionSets.length-=currentFrame.shading.length;
  // Label textures are regenerated by repaint; don't retain stale maps.
  for(const m of Object.values(gearLabels)){m.map?.dispose();m.map=null}
 }
 bodyFreighter=freighter;
 if(!airframes.has(freighter))airframes.set(freighter,buildAirframe(freighter));
 currentFrame=airframes.get(freighter);
 const {root,open,closed,rig,labels}=currentFrame;
 aircraft.add(root);stance.open.add(open);stance.closed.add(closed);
 channels.push(...rig.channels);motion.rig.gearParts=rig.gearParts;
 occlusionSets.push(...currentFrame.shading);
 Object.assign(gearLabels,labels);
 for(const badge of engineBadges)badge.visible=badge.material.userData.freighterBadge===freighter;
 motion.update(0);gearShading(stance.closed.visible);renderer.shadowMap.needsUpdate=true;
}
function startViewer(){
  const hash=location.hash;
 select(hash==='#belly'?14:hash==='#nose'?21:hash==='#front'?31:0);
 setPaint(0);ready=true;
 if(!hash)$('#spin').click();
 if(hash==='#actions')motion.menu('actions');if(hash==='#scenes')motion.menu('locations');
 redraw();$('output').textContent='';window.loaded=true;requestAnimationFrame(animate);
}
init().catch(e=>{$('output').textContent=e.message;console.error(e.stack)});

function controls(){
 const rig=createRig(aircraft),world=buildEnvironments(scene,renderer);
 const titles=['影棚','机场跑道','云海','海洋','山脉','草原河流'];

 const airborneFan=.5;
 // Gear channel convention: 0 = extended, 1 = fully stowed. Keep this explicit;
 // the opposite interpretation enables trails while the wheels are still down.
 const speed={gear:5.8,reverse:2.4,flaps:4.8,spoilers:1.45,cargo:4,upper:3,doors:3.3,thrust:2.6};
 const empty=()=>({gear:0,flaps:0,spoilers:0,reverse:0,cargo:0,upper:0,doors:[0,0,0,0,0],thrust:0,wiper:0});
 const targetState=empty(),progress=empty(),s={...empty(),fan:0,airborne:0,aileron:0,elevator:0,rudder:0},widgets={};
 let locationId=0,paused=false,wipeTime=0,lastGear=0,elapsed=0,demoIndex=-1,chosen=0,exporting=false;
 function menu(id){
  if(id){$('#brandOptions').hidden=true;$('#brandToggle').setAttribute('aria-expanded','false')}
  for(const [node,button] of [['actions','ops'],['locations','places']]){
   const active=node===id&&!exporting;$('#'+node).hidden=!active;$('#'+button).setAttribute('aria-expanded',String(active));
  }
  document.body.classList.toggle('panel',!!id);invalidate();
 }
 $('#ops').onclick=()=>menu($('#actions').hidden?'actions':'');$('#places').onclick=()=>menu($('#locations').hidden?'locations':'');
 all('.dismiss').forEach(b=>b.onclick=()=>menu(''));
 function sceneTo(i){
  if(!ready)return;stopDemo();menu('');if(i!==locationId)photo.resetTrails();world.select(i);locationId=i;const aim=aircraft.localToWorld(target.clone());attitude.sceneChanged(i);target.copy(aircraft.worldToLocal(aim));syncTrails();document.body.classList.toggle('world',i!==0);
  mark('[data-scene]',i);studioIcons.place(i,titles[i]);
  if(i){targetState.gear=+(i>1);targetState.reverse=0;targetState.thrust=i===1?.12:airborneFan;if(i>1)progress.thrust=s.thrust=airborneFan;targetState.upper=targetState.cargo=0;targetState.doors.fill(0);targetState.flaps=targetState.spoilers=0;pause(false)}
  renderer.shadowMap.needsUpdate=true;sync();invalidate();
 }
 titles.forEach((title,i)=>{let b=document.createElement('button');b.dataset.scene=i;b.innerHTML=`${studioIcons.scene(i)}${title}<span>0${i}</span>`;b.onclick=()=>sceneTo(i);$('#locations').append(b)});mark('[data-scene]',0);
 function pause(v){paused=v;$('#pause').textContent=paused?'继续':'暂停';$('#pause').setAttribute('aria-pressed',String(paused));invalidate()}
 function stopDemo(){demoIndex=-1;$('#demo').textContent='依次演示';$('#demo').setAttribute('aria-pressed','false')}
 function user(){stopDemo();pause(false)}
 function focus(k){
  const i={gear:25,spoilers:32,flaps:26,reverse:27,thrust:5,wiper:12,upper:29,cargo:30,doors:28}[k];
  if(k==='doors')presets[28][5]=activePaint===4?ports[0]:ports[chosen?chosen-1:0];
  if(k==='upper')presets[29]=activePaint===4?['上层门',104,18,2,8.4,8.0,6.2]:['上层门',-96,23,-2,8.5,15.35,6.2];
  if(k==='cargo')presets[30]=activePaint===4?['机鼻与侧货门',-136,8,-1.5,6.3,5.2,17.5]:['货舱',108,-5,2.77,4,13.3,9.2];
  select(i,720);if(innerWidth<640&&demoIndex<0)menu('');
 }
 function current(k){return k==='doors'?(chosen?targetState.doors[chosen-1]:Math.min(...targetState.doors)):targetState[k]}
 function set(k,v){
  if(k==='gear'&&v<.999)setTrailMode(false);
  if(k==='doors'){if(chosen)targetState.doors[chosen-1]=v;else targetState.doors.fill(v)}else targetState[k]=v;
  sync();invalidate();
 }
 function toggle(k){user();set(k,current(k)>.001?0:1)}
 function sync(){
  for(const [k,w] of Object.entries(widgets)){
   const v=current(k);if(w.slider){w.slider.value=Math.round(v*100);w.slider.style.setProperty('--fill',w.slider.value+'%');w.value.textContent=w.slider.value+'%'}else{
    w.button.classList.toggle('on',!!v);w.button.setAttribute('aria-pressed',String(!!v));w.button.textContent=v?w.words[1]:w.words[0];
   }
  }
 }
 function row(k,label,words){
  const r=document.createElement('div');r.className='row';r.dataset.part=k;
  r.innerHTML=`<label for="part-${k}">${studioIcons.part(k)}${label}</label><main>${words?'<button style="flex:1"></button>':'<input type="range" min="0" max="100" value="0"><span></span>'}</main><button class="eye" aria-label="聚焦${label}" title="近距离观察${label}">${studioIcons.part('zoom')}</button>`;
  const elem=r.querySelector('main>*');elem.id='part-'+k;elem.setAttribute('aria-label',label);r.lastChild.onclick=()=>focus(k);
  const w=widgets[k]={words};if(words){w.button=elem;elem.onclick=()=>toggle(k)}else{w.slider=elem;w.value=elem.nextSibling;elem.oninput=()=>{user();set(k,+elem.value/100)}}
  $('#controls').append(r);return r;
 }
 row('gear','起落架',['放下 · 点按收起','收起 · 点按放下']);row('flaps','襟翼');row('spoilers','扰流板');row('reverse','发动机反推',['关闭','展开']);row('thrust','风扇转速');
 const doors=row('doors','主舱门',['关闭','打开']);const list=document.createElement('select');list.setAttribute('aria-label','主舱门位置');
 ['全部','1 号','2 号','3 号','4 号','5 号'].forEach(t=>list.add(new Option(t)));list.onchange=()=>{chosen=list.selectedIndex;sync();if(mode===28)focus('doors')};doors.querySelector('main').prepend(list);
 row('upper','上层出口',['关闭','打开']);row('cargo','货舱门',['关闭','打开']);row('wiper','雨刷',['停止','往复']);
 function reset(){attitude.level();user();Object.assign(targetState,empty());if(locationId>1)targetState.thrust=airborneFan;list.selectedIndex=chosen=0;sync();invalidate()}
 $('#reset').onclick=reset;$('#pause').onclick=()=>pause(!paused);
 const demo=[['thrust',.68,4],['reverse',1,3.6],['flaps',1,5.3],['spoilers',1,3.4],['gear',1,6.7],['gear',0,6.6],['doors',1,4],['upper',1,3.8],['cargo',1,5],['wiper',1,4.8]];
 function next(){
  if(++demoIndex>=demo.length){reset();select(0,500);return}
  let [key,value,duration]=demo[demoIndex];elapsed=duration;
  if(demoIndex===2){targetState.reverse=0;targetState.thrust=.22}
  if(demoIndex===4)targetState.spoilers=targetState.flaps=0;
  set(key,value);focus(key);
 }
 $('#demo').onclick=()=>{if(demoIndex>=0){stopDemo();return}reset();$('#demo').textContent='结束演示';$('#demo').setAttribute('aria-pressed','true');next()};
 function update(dt){
  if(exporting||paused)return false;
  if(demoIndex>=0&&(elapsed-=dt)<=0)next();
  let changed=false,geometry=false;
  function follow(a,b,t){const v=a+Math.sign(b-a)*Math.min(Math.abs(b-a),dt/t);changed||=v!==a;return v}
  for(const k of Object.keys(speed)){
   if(k==='doors'){for(let i=0;i<5;i++){const v=follow(progress.doors[i],targetState.doors[i],speed.doors);geometry||=v!==progress.doors[i];progress.doors[i]=v;s.doors[i]=smooth(v)}continue}
   const v=follow(progress[k],targetState[k],speed[k]);if(k!=='thrust')geometry||=progress[k]!==v;progress[k]=v;s[k]=k==='gear'?v:smooth(v);
  }
  const air=follow(s.airborne,locationId>1?1:0,.65);if(air!==s.airborne){s.airborne=air;geometry=true}
  const att=attitude.state(),basePitch=locationId>1?2:0,signed=x=>Math.max(-1,Math.min(1,x));
  const wantAil=signed((att.targetBank-att.bank)*.14+att.bank*.028);
  const wantElev=signed((att.targetPitch-att.pitch)*.16+(att.pitch-basePitch)*.045);
  const wantRud=signed((att.targetBank-att.bank)*.08+att.bank*.022);
  for(const [k,want] of [['aileron',wantAil],['elevator',wantElev],['rudder',wantRud]]){
   const v=follow(s[k],want,.28);if(v!==s[k]){s[k]=v;geometry=true}
  }
  if(s.thrust){s.fan=(s.fan+dt*6.9*s.thrust)%tau;changed=true}
  if(targetState.wiper||wipeTime){const old=wipeTime;wipeTime+=dt/1.65;if(wipeTime>=1)wipeTime=targetState.wiper?wipeTime%1:0;s.wiper=.5-.5*Math.cos(tau*wipeTime);changed||=old!==wipeTime}
  if(changed||dt===0){
   rig.pose(s);
   if(s.gear!==lastGear||dt===0){
    const up=s.gear>.9999;stance.open.visible=!up;stance.closed.visible=up;
    if((lastGear>.9999)!==up)gearShading(up);lastGear=s.gear;
   }
   if(geometry)renderer.shadowMap.needsUpdate=true;
  }
  return changed;
 }
 sync();return {rig,s,targetState,stopDemo,menu,toggle,focus,set,sceneTo,update,world,get paused(){return paused},get isDemo(){return demoIndex>=0},get location(){return locationId},get locked(){return exporting},lock(v){exporting=v},reset};
}

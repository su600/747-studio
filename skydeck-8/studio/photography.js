// Photography controller for the studio viewer. Coordinates are aircraft-local metres:
// +Y is up and +Z is aft. Call update every animation frame, even in the studio.
function photography(scene, renderer, lights) {
  const E = THREE, PI = Math.PI;
  // Sunrise, morning, noon, golden hour, blue hour. The CSS studio background
  // is deliberately not touched; neither is scene.background.
  const looks = [
    {key:0xffc19b, ki:1.55, pos:[-100,35,-8], fill:0xb8cfe7, ground:0x9a8b86, fi:.83, rim:0xffd5ab, ri:1.05, bounce:0xffc8a9, bi:.30, exposure:1.02, sky:['#394f80','#a77387','#f4bd96','#806c83'], fog:0xe9b9a2, terrain:0xffe6d3, shadow:.82, trail:0xffe1ce},
    {key:0xffe4c4, ki:1.85, pos:[-76,76,-2], fill:0xc9dff5, ground:0xb6b9b4, fi:1.08, rim:0xd9ecff, ri:.95, bounce:0xffe4c9, bi:.38, exposure:1.04, sky:['#5185b4','#9ac3dc','#f2e7d5','#9eb9c4'], fog:0xe4e4dc, terrain:0xfff4e8, shadow:.95, trail:0xfff5ec},
    {key:0xfff5e3, ki:1.94, pos:[-54,96,5], fill:0xf1f7ff, ground:0xc8d2e2, fi:1.21, rim:0xd9edff, ri:1.04, bounce:0xfff2de, bi:.40, exposure:1.04, sky:['#3677b0','#8ebee0','#e8eff0','#a4c3d4'], fog:0xdce9ed, terrain:0xffffff, shadow:1, trail:0xf3f8ff},
    {key:0xffb878, ki:1.7, pos:[-66,32,121], fill:0xb6cbe1, ground:0xa69389, fi:.78, rim:0xffd2a0, ri:1.14, bounce:0xffc095, bi:.32, exposure:1.03, sky:['#405a91','#c88588','#ffd09b','#a88287'], fog:0xf3b995, terrain:0xffdfc5, shadow:.82, trail:0xffd8b7},
    {key:0xadc9ef, ki:.92, pos:[-80,42,0], fill:0xa5c3e9, ground:0x697f9f, fi:.72, rim:0xb6d5ff, ri:1.16, bounce:0x9dbde5, bi:.24, exposure:.98, sky:['#172d59','#4b6796','#a18eaa','#475979'], fog:0x879dbd, terrain:0xc6d8f6, shadow:.65, trail:0xc7d8f3}
  ];
  const environmentMaps = [], materialColors = new WeakMap(), groundOpacities = new WeakMap();
  let time = 2, worldRoot = null, skyMaterial = null, originalSkyMap = null, coloredSkyMap = null;
  let fogObject = null, fogBase = null, trailsOn = false, needsRedraw = true;
  const roots = new Set(['Runway','Photography environment']);
  function isWorldRoot(o) { return roots.has(o.name) || o.name === 'Mountains'; }
  // The other environments retain the default name, except the mountain scene
  // which environments.js currently also leaves as "Photography environment".
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function texture(c) { const t = new E.CanvasTexture(c); t.colorSpace = E.SRGBColorSpace; return t; }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x-a)/(b-a))); return x*x*(3-2*x); }
  function environment(i) {
    if (environmentMaps[i]) return environmentMaps[i];
    const p = looks[i], c = canvas(1024,512), x = c.getContext('2d');
    const g = x.createLinearGradient(0,0,0,512);
    [[0,p.sky[0]],[.28,p.sky[1]],[.48,p.sky[2]],[.52,p.sky[3]],[1,'#667280']].forEach(v=>g.addColorStop(v[0],v[1]));
    x.fillStyle=g; x.fillRect(0,0,1024,512);
    // Broad, feathered reflection cards, not hard white strips.
    for (const [cx,cy,rx,ry,alpha] of [[190,135,210,48,.65],[465,95,85,110,.48],[740,185,230,30,.57],[105,235,130,12,.32]]) {
      x.save(); x.translate(cx,cy); x.scale(rx,ry);
      const soft=x.createRadialGradient(0,0,0,0,0,1);
      soft.addColorStop(0,'rgba(255,255,255,'+alpha+')'); soft.addColorStop(.55,'rgba(255,255,255,'+(alpha*.6)+')'); soft.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=soft; x.fillRect(-1,-1,2,2); x.restore();
    }
    const t=texture(c); t.mapping=E.EquirectangularReflectionMapping;
    return environmentMaps[i]=t;
  }
  function tintWorld() {
    if (!worldRoot) return;
    const p=looks[time], tint=new E.Color(p.terrain);
    worldRoot.traverse(o=>{
      if (!o.isMesh || o.material === skyMaterial) return;
      for (const m of (Array.isArray(o.material)?o.material:[o.material])) {
        if (!m || !m.color) continue;
        if (!materialColors.has(m)) materialColors.set(m,m.color.clone());
        m.color.copy(materialColors.get(m)).multiply(tint);
      }
    });
    if (skyMaterial && originalSkyMap && originalSkyMap.image) {
      const c=canvas(1024,512), x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,512);
      [[0,p.sky[0]],[.28,p.sky[0]],[.43,p.sky[1]],[.5,p.sky[2]],[.57,p.sky[1]],[1,p.sky[0]]].forEach(v=>g.addColorStop(v[0],v[1]));
      x.fillStyle=g; x.fillRect(0,0,c.width,c.height);
      // Keep the procedural cloud bands from the selected environment.
      x.globalAlpha=.23; x.drawImage(originalSkyMap.image,0,0,c.width,c.height); x.globalAlpha=1;
      const old=coloredSkyMap; coloredSkyMap=texture(c); coloredSkyMap.wrapS=originalSkyMap.wrapS;
      coloredSkyMap.offset.copy(originalSkyMap.offset); skyMaterial.map=coloredSkyMap; skyMaterial.needsUpdate=true;
      if (old) old.dispose();
    }
    if (fogObject && fogBase) fogObject.color.copy(fogBase).lerp(new E.Color(p.fog),.72);
  }
  function syncWorld() {
    const next=scene.children.find(isWorldRoot) || null;
    let changed=false;
    if (next!==worldRoot) {
      if (skyMaterial && skyMaterial.map===coloredSkyMap) skyMaterial.map=originalSkyMap;
      if (coloredSkyMap) coloredSkyMap.dispose();
      coloredSkyMap=null; skyMaterial=null; originalSkyMap=null; worldRoot=next; changed=true;
      if (worldRoot) worldRoot.traverse(o=>{
        if (!skyMaterial && o.isMesh && o.geometry && o.geometry.type==='SphereGeometry' && o.geometry.parameters.radius>=10000 && o.material && o.material.map) {
          skyMaterial=o.material; originalSkyMap=o.material.map;
        }
      });
    }
    if (scene.fog!==fogObject) { fogObject=scene.fog; fogBase=fogObject && fogObject.color.clone(); changed=true; }
    if (changed) tintWorld();
    if (coloredSkyMap && originalSkyMap && !coloredSkyMap.offset.equals(originalSkyMap.offset)) {
      coloredSkyMap.offset.copy(originalSkyMap.offset); changed=true;
    }
    return changed;
  }
  function tuneGround() {
    if (!lights.ground) return;
    lights.ground.traverse(o=>{
      if (!o.isMesh) return;
      for (const m of (Array.isArray(o.material)?o.material:[o.material])) {
        if (!m || !m.transparent) continue;
        if (!groundOpacities.has(m)) groundOpacities.set(m,m.opacity);
        m.opacity=groundOpacities.get(m)*looks[time].shadow;
      }
    });
  }
  function setTime(i) {
    time=Number.isInteger(i) && i>=0 && i<looks.length ? i : 2;
    const p=looks[time], {key,fill,rim,bounce}=lights;
    if (key) {
      key.color.set(p.key); key.intensity=p.ki; key.position.set(...p.pos); key.castShadow=true;
      if (key.shadow) {
        Object.assign(key.shadow.camera,{left:-68,right:68,top:68,bottom:-68,near:1,far:280});
        key.shadow.camera.updateProjectionMatrix(); key.shadow.bias=-.00035; key.shadow.normalBias=.06; key.shadow.radius=3;
      }
    }
    if (fill) { fill.color.set(p.fill); if (fill.groundColor) fill.groundColor.set(p.ground); fill.intensity=p.fi; }
    if (rim) { rim.color.set(p.rim); rim.intensity=p.ri; }
    if (bounce) { bounce.color.set(p.bounce); bounce.intensity=p.bi; }
    renderer.toneMappingExposure=p.exposure; scene.environment=environment(time);
    tuneGround(); syncWorld(); tintWorld();
    trailMaterial.color.set(p.trail); contactMaterial.opacity=.48*p.shadow;
    needsRedraw=true;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate=true;
  }

  // One camera-facing, continuously textured ribbon per engine, in a single draw
  // call. A soft anisotropic noise field makes wisps rather than sprite spheres.
  function noise(x,y,seed) {
    const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
    const sx=fx*fx*(3-2*fx), sy=fy*fy*(3-2*fy);
    function hash(a,b) { let n=Math.imul(a+seed*37,374761393)+Math.imul(b+seed*17,668265263); n=Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967295; }
    const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);
    return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy;
  }
  function trailTexture() {
    const c=canvas(256,512), x=c.getContext('2d'), image=x.createImageData(c.width,c.height), data=image.data;
    for (let y=0;y<512;y++) for (let px=0;px<256;px++) {
      const lane=Math.floor(px/64), u=(px%64+.5)/64, v=y/511;
      const drift=(noise(1,v*8,lane+3)-.5)*.24, across=(u-.5-drift)*2;
      const edge=Math.pow(Math.max(0,1-across*across),2.2);
      const n=.46*noise(u*5,v*15,lane+1)+.34*noise(u*11,v*31,lane+7)+.20*noise(u*23,v*65,lane+13);
      const a=edge*smooth(.0,.055,v)*(1-smooth(.83,1,v))*(.22+.78*n);
      const j=(y*256+px)*4; data[j]=data[j+1]=data[j+2]=255; data[j+3]=Math.round(170*a);
    }
    x.putImageData(image,0,0); return texture(c);
  }
  const trailMaterial=new E.MeshBasicMaterial({map:trailTexture(),transparent:true,depthWrite:false,side:E.DoubleSide,opacity:.85,fog:false,toneMapped:false});
  // Preserve the original sampling density while extending the wake by 50%.
  const trailDuration=9, segments=120, vertices=4*(segments+1)*2, positions=new Float32Array(vertices*3), uvs=new Float32Array(vertices*2), indices=[];
  for(let lane=0;lane<4;lane++) for(let j=0;j<=segments;j++) {
    const v=j/segments, k=(lane*(segments+1)+j)*2;
    uvs[k*2]=(lane+.002)/4; uvs[k*2+1]=1-v;
    uvs[(k+1)*2]=(lane+.998)/4; uvs[(k+1)*2+1]=1-v;
    if(j<segments) indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const trailGeometry=new E.BufferGeometry(); trailGeometry.setAttribute('position',new E.BufferAttribute(positions,3));
  trailGeometry.setAttribute('uv',new E.BufferAttribute(uvs,2)); trailGeometry.setIndex(indices);
  const trailMesh=new E.Mesh(trailGeometry,trailMaterial); trailMesh.name='Four contrails'; trailMesh.frustumCulled=false;
  // World-space smoke is separate from the aircraft and its GLB export.
  const effects=new E.Group(); effects.name='Photography effects'; effects.matrixAutoUpdate=false; scene.add(effects,trailMesh); trailMesh.visible=false;
  const engines=[[-21.18,3.67,35.86],[-11.93,2.65,27.25],[11.93,2.65,27.25],[21.18,3.67,35.86]];
  const cameraLocal=new E.Vector3(), sceneInverse=new E.Matrix4(), nextMatrix=new E.Matrix4();
  // The aircraft stays in frame; the wake drifts aft at a fixed scene-space rate.
  // Only new samples inherit aircraft pose. Older samples never rotate with it.
  const interval=trailDuration/segments, capacity=segments+2;
  const history=Array.from({length:capacity},()=>engines.map(()=>new E.Vector3()));
  const head=engines.map(()=>new E.Vector3()),previous=head.map(()=>new E.Vector3());
  let newest=0,count=0,remainder=0;
  const eye=new E.Vector3(), tangent=new E.Vector3(), lateral=new E.Vector3();
  const centers=Array.from({length:segments+1},()=>new E.Vector3());
  function record(f){
    newest=(newest+1)%capacity;count=Math.min(count+1,capacity);
    history[newest].forEach((v,i)=>v.copy(previous[i]).lerp(head[i],f));
  }
  function shapeTrails(camera,aircraft,dt) {
    if(camera)camera.getWorldPosition(eye);else eye.set(0,30,-100);
    engines.forEach(([x,y,z],i)=>head[i].set(x,y,z+15).applyMatrix4(aircraft.matrixWorld));
    if(!count){head.forEach((v,i)=>previous[i].copy(v));record(1)}
    for(let t=interval-remainder;t<=dt;t+=interval)record(t/dt);
    remainder=(remainder+dt)%interval;
    if(dt>0)head.forEach((v,i)=>previous[i].copy(v));
    const duration=Math.min(trailDuration,(count-1)*interval+remainder);
    for(let lane=0;lane<4;lane++) {
      for(let j=0;j<=segments;j++) {
        const age=duration*j/segments, c=centers[j], q=Math.max(0,(age-remainder)/interval);
        const i=Math.min(count-1,Math.floor(q));
        const sample=k=>history[(newest+capacity-Math.min(count-1,k))%capacity][lane];
        if(age<remainder)c.copy(head[lane]).lerp(sample(0),age/remainder);
        else c.copy(sample(i)).lerp(sample(i+1),q-i);
        if(j===0)c.copy(head[lane]);
        c.z+=70*age;
      }
      for(let j=0;j<=segments;j++) {
        const c=centers[j],distance=70*duration*j/segments;
        const width=1.2*(.48+distance*.026)/(1+Math.max(0,distance-210)*.0016);
        tangent.subVectors(centers[Math.min(segments,j+1)],centers[Math.max(0,j-1)]);
        lateral.subVectors(eye,c).cross(tangent);
        if(lateral.lengthSq()<1e-10)lateral.set(1,0,0);
        lateral.normalize().multiplyScalar(width);
        for(let side=0;side<2;side++) {
          const k=((lane*(segments+1)+j)*2+side)*3, s=side?1:-1;
          positions[k]=c.x+lateral.x*s;positions[k+1]=c.y+lateral.y*s;positions[k+2]=c.z+lateral.z*s;
        }
      }
    }
    trailGeometry.attributes.position.needsUpdate=true;
  }
  // Additional contact on the runway only; the viewer already owns the studio
  // contact decals. These sit above the runway markings and never cast shadows.
  function contactTexture() {
    const c=canvas(128,128), x=c.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(17,26,34,.8)'); g.addColorStop(.4,'rgba(20,29,37,.38)'); g.addColorStop(1,'rgba(20,29,37,0)');
    x.fillStyle=g; x.fillRect(0,0,128,128); return texture(c);
  }
  const contactMaterial=new E.MeshBasicMaterial({map:contactTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
  const contacts=new E.Group(); contacts.name='Runway contact shadows'; effects.add(contacts); contacts.visible=false;
  const contactGeometry=new E.PlaneGeometry(1,1);
  for(const [x,z,w,l] of [[0,34,16,75],[0,39,35,22],[0,7.74,3.1,2.1],[-5.5,35.86,4.55,5],[5.5,35.86,4.55,5],[-1.92,38.93,4.55,5],[1.92,38.93,4.55,5]]) {
    const m=new E.Mesh(contactGeometry,contactMaterial); m.rotation.x=-PI/2; m.position.set(x,.025,z); m.scale.set(w,l,1); m.renderOrder=1; contacts.add(m);
  }
  function resetTrails(){newest=count=remainder=0;needsRedraw=true}
  function setTrails(on) { on=!!on; if(on!==trailsOn) { trailsOn=on;resetTrails();trailMesh.visible=on; } }
  // Returns whether the caller should render; sceneId 0 is studio, 1 runway.
  // If rebuilding the plane, replace lights.aircraft on the same lights object.
  function update(dt,camera,sceneId) {
    const delta=Number.isFinite(dt)?Math.max(0,Math.min(dt,.25)):0;
    let changed=syncWorld() || needsRedraw, aircraft=lights.aircraft, attached=false, visible=true;
    needsRedraw=false;
    if(scene.environment!==environmentMaps[time]) { scene.environment=environment(time); changed=true; }
    for(let o=aircraft;o;o=o.parent) { if(!o.visible) visible=false; if(o===scene) attached=true; }
    const show=!!aircraft && attached && visible;
    trailMesh.visible=show&&trailsOn&&sceneId!==1;
    if(effects.visible!==show) { effects.visible=show; changed=true; }
    if(effects.visible) {
      scene.updateWorldMatrix(true,false); aircraft.updateWorldMatrix(true,false);
      sceneInverse.copy(scene.matrixWorld).invert(); nextMatrix.multiplyMatrices(sceneInverse,aircraft.matrixWorld);
      if (!effects.matrix.equals(nextMatrix)) {
        effects.matrix.copy(nextMatrix); effects.matrixWorldNeedsUpdate=true; changed=true;
        if(renderer.shadowMap) renderer.shadowMap.needsUpdate=true;
      }
      if(trailMesh.visible) { shapeTrails(camera,aircraft,delta); changed=true; }
      const runway=sceneId===1;
      if(contacts.visible!==runway) { contacts.visible=runway; changed=true; }
      if(lights.bounce && camera) {
        camera.getWorldPosition(cameraLocal); aircraft.worldToLocal(cameraLocal);
        const intensity=looks[time].bi*(.55+.9*smooth(6,-30,cameraLocal.y));
        if(Math.abs(lights.bounce.intensity-intensity)>1e-5) { lights.bounce.intensity=intensity; changed=true; }
      }
    }
    return changed;
  }
  setTime(2);
  return {setTime,setTrails,update,resetTrails};
}

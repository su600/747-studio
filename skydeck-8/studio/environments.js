// Self-contained, deterministic scenery for the existing viewer. Coordinates are metres.
function buildEnvironments(scene, renderer) {
  const E = THREE, PI = Math.PI;
  let root = null, sky = null, skyMap = null, resources = new Set(), disposed = false;

  function own(item) { resources.add(item); return item; }
  function random(seed) {
    return function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function canvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function texture(c) {
    const t = own(new E.CanvasTexture(c)); t.colorSpace = E.SRGBColorSpace;
    t.anisotropy = 1; return t;
  }
  function material(options) { return own(new E.MeshLambertMaterial(options)); }
  function mesh(geometry, mat, parent = root) {
    const m = new E.Mesh(own(geometry), mat); parent.add(m); return m;
  }
  function groundPlane(size, y, mat) {
    const p = mesh(new E.PlaneGeometry(size, size), mat);
    p.rotation.x = -PI / 2; p.position.set(0, y, 38); p.receiveShadow = true;
    return p;
  }
  function cloud(ctx, x, y, rx, ry, color, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, PI * 2); ctx.fill(); ctx.restore();
  }
  function makeSky(kind) {
    const [c, x] = canvas(2048, 1024), rnd = random(712 + kind);
    const palettes = [null,
      ['#467dad', '#8eb8d2', '#e3ded0'], ['#275e9b', '#84b7dd', '#e4edf0'],
      ['#317da7', '#9ecbd9', '#e2eee8'], ['#416f9d', '#a8c6d6', '#e9e9e3'],
      ['#4c82a6', '#a8cbd1', '#e9e8d7']];
    const p = palettes[kind], g = x.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, p[0]); g.addColorStop(.28, p[0]); g.addColorStop(.43, p[1]);
    g.addColorStop(.5, p[2]); g.addColorStop(.57, p[1]); g.addColorStop(1, p[0]);
    x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
    // Wispy high cloud bands, kept inside the seam of the panorama.
    for (let band = 0; band < 22; band++) {
      const cx = 80 + rnd() * 1888, cy = 190 + rnd() * 260;
      const length = 80 + rnd() * 260;
      for (let j = 0; j < 20; j++) {
        const u = j / 19 - .5;
        cloud(x, cx + u * length, cy + Math.sin(u * 5 + band) * 5 + rnd() * 5,
          20 + rnd() * 40, 2 + rnd() * 4, '#ffffff', .045 + rnd() * .045);
      }
    }
    // Soft cloud banks along the horizon, not circular sprites in the foreground.
    for (let k = 0; k < 100; k++) {
      const cx = 30 + rnd() * 1988, cy = 457 + rnd() * 29;
      cloud(x, cx, cy, 35 + rnd() * 100, 5 + rnd() * 12, '#ffffff', .12 + rnd() * .18);
    }
    if(kind>1){
      // Wrap noise at the panorama seam. Small-scale erosion breaks up the
      // lit tops, while the base fades into the haze rather than a hard line.
      const band=x.getImageData(0,352,2048,160), data=band.data;
      const field=Float32Array.from({length:65536},()=>rnd()-.5);
      function haze(u,v,scale){
        const X=u/scale,Y=v*1.65/scale, a=Math.floor(X), b=Math.floor(Y);
        const m=2048/scale-1, f=X-a,g=Y-b, s=f*f*(3-2*f), t=g*g*(3-2*g);
        const row=j=>field[(j*1024+(a&m))&65535]*(1-s)+field[(j*1024+((a+1)&m))&65535]*s;
        return row(b)*(1-t)+row(b+1)*t;
      }
      for(let v=0;v<160;v++)for(let u=0;u<2048;u++){
        const n=haze(u,v,128)+.62*haze(u,v,32)+.33*haze(u,v,8)+.13*haze(u,v,2);
        const alpha=.82*Math.max(0,Math.min(1,(n-.04-Math.abs(v-118)/127)*4))*Math.min(1,(160-v)/22);
        const light=255-40*Math.max(0,(v-105)/55)+n*14;
        for(let c=0;c<3;c++){
          const i=(v*2048+u)*4+c; data[i]+=(light+c*4-data[i])*alpha;
        }
      }
      x.putImageData(band,0,352);
    }
    skyMap = texture(c); skyMap.wrapS = E.RepeatWrapping;
    const mat = own(new E.MeshBasicMaterial({map: skyMap, side: E.BackSide, depthWrite: false, fog: false, toneMapped: false}));
    sky = mesh(new E.SphereGeometry(12000, 48, 24), mat); sky.position.set(0, 6, 38); sky.renderOrder = -1000;
  }
  function runwayGrass() {
    const [c,x]=canvas(2048,2048), rnd=random(9128);
    x.fillStyle='#737e70'; x.fillRect(0,0,2048,2048);
    for(let i=0;i<1600;i++) cloud(x,rnd()*2048,rnd()*2048,8+rnd()*40,4+rnd()*20,'#abb69b',.08);
    return texture(c);
  }
  function boxInstances(items, mat) {
    const obj = new E.InstancedMesh(own(new E.BoxGeometry(1,1,1)), mat, items.length);
    const transform = new E.Object3D(), tint = new E.Color();
    items.forEach((v, i) => {
      transform.position.set(v[0], v[1]+v[4]/2, v[2]); transform.scale.set(v[3],v[4],v[5]);
      transform.updateMatrix(); obj.setMatrixAt(i,transform.matrix);
      if (v[6] !== undefined) { tint.set(v[6]); obj.setColorAt(i,tint); }
    });
    obj.instanceMatrix.needsUpdate = true; if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
    root.add(obj); return obj;
  }
  function runway() {
    groundPlane(16000, -.06, material({map:runwayGrass()}));
    const asphalt=material({color:0x505b5e});
    const strip=mesh(new E.PlaneGeometry(66,4800),asphalt); strip.rotation.x=-PI/2; strip.position.set(0,-.015,0); strip.receiveShadow=true;
    const taxi=mesh(new E.PlaneGeometry(26,4100),material({color:0x777e79}));
    taxi.rotation.x=-PI/2; taxi.position.set(150,-.012,0); taxi.receiveShadow=true;
    // All markings in one geometry to keep draw calls low.
    const v=[];
    function rect(x,z,w,l) {
      const a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2,y=.012;
      v.push(a,y,c, a,y,d, b,y,d, a,y,c, b,y,d, b,y,c);
    }
    for(let z=-2300;z<2300;z+=52) rect(0,z,1.3,25);
    for(let z=-2350;z<2350;z+=100) { rect(-31,z,.8,96); rect(31,z,.8,96); }
    for(const z of [-1900,1900]) {
      for(let j=-4;j<=4;j++) if(j) rect(j*5.2,z,2.4,42);
      for(const side of [-1,1]) for(let j=0;j<3;j++) rect(side*(12+j*4),z+(z<0?160:-160),2,35);
    }
    const geom=new E.BufferGeometry(); geom.setAttribute('position',new E.Float32BufferAttribute(v,3)); geom.computeVertexNormals();
    const marks=mesh(geom,material({color:0xe9e9dc})); marks.receiveShadow=true;
    const buildings=[
      [440,0,350,100,24,460,0xc3cbc6],[440,24,350,80,4,400,0xd4d8d2],
      [590,0,90,110,30,85,0xb7c2bd],[500,0,-200,180,22,80,0xc2c9c4],
      [-550,0,850,210,25,90,0xb3bfbb],[-580,0,-650,240,28,100,0xbfc6bf],
      [690,0,640,20,78,20,0xd1d2c8],[690,78,640,43,15,43,0x647f88],
      [690,93,640,25,5,25,0xe2e1d7]
    ];
    boxInstances(buildings,material({color:0xffffff}));
    const windows=mesh(new E.PlaneGeometry(400,10),material({color:0x68838c}));
    windows.rotation.y=-PI/2; windows.position.set(389.9,15,350); // facade faces the runway
  }
  function clear() {
    if(root) scene.remove(root);
    resources.forEach(item => item.dispose()); resources.clear();
    root=null; sky=null; skyMap=null; scene.background=null; scene.fog=null;
  }
  function select(i) {
    if (disposed) throw new Error('Environments have been disposed');
    if (!Number.isInteger(i) || i<0 || i>5) throw new RangeError('Environment index must be 0–5');
    clear(); if(i===0) return;
    root=new E.Group(); root.name='Photography environment'; scene.add(root);
    const fogColors=[0,0xd6ded8,0xd5e5ee,0xcfe3df,0xdce5e5,0xdde8dc];
    scene.fog=new E.FogExp2(fogColors[i],i===1?.00015:i===4?.00022:.00024);
    makeSky(i);
    if(i===1){root.name='Runway';runway()}
    else aerialLandscape(i,{E,mesh,material,texture,canvas,random});
  }
  function update(dt, camera) {
    if (!sky) return;
    if(camera){sky.position.copy(camera.position);if(root.name==='Runway')root.children.forEach(o=>{if(o!==sky)o.visible=camera.position.y>0})}
    if(Number.isFinite(dt) && dt>0) skyMap.offset.x=(skyMap.offset.x+Math.min(dt,1)*.00008)%1;
  }
  function dispose() { if(!disposed) { clear(); disposed=true; } }
  return {select, update, dispose};
}

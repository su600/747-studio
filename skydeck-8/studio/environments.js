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
    skyMap = texture(c); skyMap.wrapS = E.RepeatWrapping;
    const mat = own(new E.MeshBasicMaterial({map: skyMap, side: E.BackSide, depthWrite: false, fog: false, toneMapped: false}));
    sky = mesh(new E.SphereGeometry(12000, 48, 24), mat); sky.position.set(0, 6, 38); sky.renderOrder = -1000;
  }
  function groundTexture(kind) {
    const [c, x] = canvas(2048, 2048), rnd = random(9127 + kind);
    const base = {1:'#737e70', 2:'#a9c5d3', 3:'#15396e', 4:'#758778', 5:'#829b62'}[kind];
    x.fillStyle = base; x.fillRect(0, 0, 2048, 2048);
    if (kind === 2) {
      // A dense deck of cloud, with blue-grey hollows and soft sunlit tops.
      x.fillStyle='#6394b7';x.fillRect(0,0,2048,2048);
      for(let i=0;i<740;i++){
        const px=rnd()*2048,py=rnd()*2048,R=12+rnd()*59;
        cloud(x,px+5,py+7,R*1.9,R,'#436889',.61);
        for(let j=0;j<15;j++){
          const r=(.12+rnd()*.42)*R,a=px+(rnd()-.5)*R*2.2,b=py+(rnd()-.5)*R;
          cloud(x,a+3,b+4,r*1.5,r,'#6d93af',.64);
          cloud(x,a,b,r*1.5,r,'#ffffff',.72);
        }
      }
    } else if (kind === 3) {
      // Deep-blue open water with softer blue ripples and brighter island shallows.
      for (let i = 0; i < 1800; i++) {
        cloud(x, rnd()*2048, rnd()*2048, 12+rnd()*65, 2+rnd()*9, '#83b6e4', .035);
      }
      for (let i = 0; i < 20; i++) {
        // Two islands frame the viewer's usual forward oblique view; the rest extend the archipelago.
        const px = i===0 ? 1125 : i===1 ? 1260 : 140+rnd()*1768;
        const py = i===0 ? 1110 : i===1 ? 1200 : 140+rnd()*1768;
        const rx = i===0 ? 62 : 24+rnd()*100, ry = i===0 ? 38 : 15+rnd()*62;
        cloud(x, px, py, rx*2.4, ry*2.4, '#65aec9', .65);
        const outline = (scale, color) => {
          x.fillStyle = color; x.beginPath();
          for (let j=0; j<=24; j++) {
            const a=j*PI*2/24, k=1+.13*Math.sin(a*3+i)+.09*Math.cos(a*7+i);
            const xx=px+Math.cos(a)*rx*k*scale, yy=py+Math.sin(a)*ry*k*scale;
            if (!j) x.moveTo(xx,yy); else x.lineTo(xx,yy);
          }
          x.closePath(); x.fill();
        };
        outline(1.13, '#d6d5aa'); outline(1, '#718e65');
        for (let j=0; j<30; j++) cloud(x,px+(rnd()-.5)*rx*1.5,py+(rnd()-.5)*ry*1.4,4+rnd()*12,3+rnd()*8,'#315f50',.3);
      }
    } else if (kind === 5) {
      // Large connected fields and a continuous, banked meandering river.
      for (let i=0; i<650; i++) {
        const px=rnd()*2048, py=rnd()*2048;
        x.fillStyle=['#a2ad6c','#708e60','#91a66d','#b0b67c'][i%4]; x.globalAlpha=.22;
        x.save(); x.translate(px,py); x.rotate((rnd()-.5)*.8); x.fillRect(-20-rnd()*80,-8-rnd()*35,80+rnd()*100,25+rnd()*75); x.restore();
      }
      x.globalAlpha=1;
      function river(width, color) {
        x.beginPath(); x.moveTo(950,-50);
        x.bezierCurveTo(500,200,1450,300,1070,590); x.bezierCurveTo(650,900,1440,940,1020,1220);
        x.bezierCurveTo(590,1510,1470,1650,1010,2100);
        x.lineCap='round'; x.lineWidth=width; x.strokeStyle=color; x.stroke();
      }
      river(53,'#bcc7a0'); river(40,'#6d9e9c'); river(26,'#85b9b2');
      for (let i=0;i<1900;i++) {
        x.fillStyle=i%2?'#627f58':'#718b5b'; x.globalAlpha=.35;
        x.beginPath(); x.arc(rnd()*2048,rnd()*2048,1+rnd()*3,0,PI*2); x.fill();
      } x.globalAlpha=1;
    } else {
      for (let i=0;i<1600;i++) {
        cloud(x,rnd()*2048,rnd()*2048,8+rnd()*40,4+rnd()*20,kind===1?'#abb69b':'#b6bbae',.08);
      }
    }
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
    const y=-.015, extent=10000;
    // Partition a single ground surface into non-overlapping material cells.
    // Separate planes centimetres apart z-fight at grazing angles and far away.
    const mats=[material({map:groundTexture(1)}),material({color:0x505b5e}),
      material({color:0x6a726e}),material({color:0x81827b})];
    const areas=[];
    const pave=(x,z,w,l,type)=>areas.push([x-w/2,x+w/2,z-l/2,z+l/2,type]);
    pave(0,0,66,5600,1);
    pave(150,0,32,5480,2); pave(-120,0,28,4500,2);
    const east=[-2580,-1350,-410,360,1220,2530], west=[-2100,-850,720,2110];
    for(const z of east) pave(91.5,z,117,30,2);
    for(const z of west) pave(-76.5,z,87,28,2);
    pave(304,350,312,990,3); pave(370,-320,440,260,3);
    pave(252,360,204,32,2); pave(282,-410,264,32,2);
    const axes=(i)=>[...new Set([-extent,extent,...areas.flatMap(a=>[a[i],a[i+1]])])].sort((a,b)=>a-b);
    const xs=axes(0),zs=axes(2),surfaces=mats.map(()=>[]);
    function quad(v,a,b,c,d){v.push(a,y,c, a,y,d, b,y,d, a,y,c, b,y,d, b,y,c)}
    for(let i=1;i<xs.length;i++) for(let j=1;j<zs.length;j++){
      const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j],x=(a+b)/2,z=(c+d)/2;
      const type=areas.find(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3])?.[4]??0;
      quad(surfaces[type],a,b,c,d);
    }
    function layer(v,mat,name,uv=false){
      const g=new E.BufferGeometry();g.setAttribute('position',new E.Float32BufferAttribute(v,3));g.computeVertexNormals();
      if(uv){const coords=[];for(let i=0;i<v.length;i+=3)coords.push(.5+v[i]/(2*extent),.5-v[i+2]/(2*extent));g.setAttribute('uv',new E.Float32BufferAttribute(coords,2));}
      const obj=mesh(g,mat);obj.receiveShadow=true;obj.name=name;return obj;
    }
    surfaces.forEach((v,i)=>layer(v,mats[i],['Airfield grass','Main runway','Taxiways','Aprons'][i],i===0));
    // Paint shares the surface plane; explicit depth bias separates it from pavement.
    const white=[],yellow=[];
    const rect=(v,x,z,w,l)=>quad(v,x-w/2,x+w/2,z-l/2,z+l/2);
    for(let z=-2700;z<2750;z+=52) rect(white,0,z,1.3,25);
    rect(white,-31,0,.8,5500);rect(white,31,0,.8,5500);
    for(const z of [-2630,2630]) {
      for(let j=-4;j<=4;j++) if(j) rect(white,j*5.2,z,2.4,42);
      for(const side of [-1,1]) for(let j=0;j<3;j++) rect(white,side*(12+j*4),z+(z<0?160:-160),2,35);
    }
    rect(yellow,150,0,.55,5400);rect(yellow,-120,0,.55,4430);
    for(const z of east) rect(yellow,95,z,109,.55);
    for(const z of west) rect(yellow,-79,z,82,.55);
    rect(yellow,256,360,212,.55);rect(yellow,273,-410,246,.55);
    for(let z=-60;z<=770;z+=85){rect(yellow,337,z,123,.4);rect(yellow,383,z,1.2,6);}
    const paint=(v,color,name)=>layer(v,material({color,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),name);
    paint(white,0xe9e9dc,'Runway paint');paint(yellow,0xe1b641,'Taxiway and stand paint');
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
  function mountains() {
    const rnd=random(444), peaks=[];
    // A broad basin directly under the aircraft; irregular, layered ranges beyond it.
    for(let i=0;i<55;i++) {
      const angle=rnd()*PI*2, r=1550+rnd()*4700;
      peaks.push([Math.cos(angle)*r,Math.sin(angle)*r,350+rnd()*1050,350+rnd()*650]);
    }
    const n=240, size=12000, pos=[], colors=[], indices=[], color=new E.Color();
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
      const xx=(i/n-.5)*size, zz=(j/n-.5)*size;
      let h=0;
      for(const p of peaks) {
        const d=Math.hypot(xx-p[0],zz-p[1])/p[3];
        h=Math.max(h,p[2]*Math.exp(-d*d*1.35));
      }
      h*=Math.min(1,Math.max(0,(Math.hypot(xx,zz)-600)/900));
      const ridge=1-Math.abs(Math.sin(.007*xx+Math.cos(.006*zz)*1.3+.6*Math.sin(.013*zz+.01*xx)));
      h=(Math.sqrt(h)*17+h*.15)*(.76+.27*ridge+.10*rnd())+ridge*55+32*rnd();
      pos.push(xx,-558+h,zz+38);
      if(h>515+rnd()*75) color.set('#eef4fa'); else if(h>418) color.set('#8998a7'); else if(h>230) color.set('#506370'); else color.set('#364e51');
      const variation=.90+.10*Math.sin(xx*.004+zz*.007); colors.push(color.r*variation,color.g*variation,color.b*variation);
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1; indices.push(a,c,b,b,c,d);
    }
    const g=new E.BufferGeometry(); g.setAttribute('position',new E.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new E.Float32BufferAttribute(colors,3)); g.setIndex(indices); g.computeVertexNormals();
    const terrain=mesh(g,material({vertexColors:true,flatShading:true})); terrain.receiveShadow=true;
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
    scene.fog=new E.FogExp2(fogColors[i],i===1?.000112:.00018);
    makeSky(i);
    if(i===1){root.name='Runway';runway()}
    else if(i===4) mountains();
    else groundPlane(i===2?14000:16000, i===2?-280:i===3?-320:-300, material({map:groundTexture(i)}));
  }
  function update(dt, camera) {
    if (!sky) return;
    if(camera){sky.position.copy(camera.position);if(root.name==='Runway')root.children.forEach(o=>{if(o!==sky)o.visible=camera.position.y>0})}
    if(Number.isFinite(dt) && dt>0) skyMap.offset.x=(skyMap.offset.x+Math.min(dt,1)*.00008)%1;
  }
  function dispose() { if(!disposed) { clear(); disposed=true; } }
  return {select, update, dispose};
}

// Split the fairing passage between the common-bay outer leaf and the
// wing inner leaf. Both pieces follow their carriers, never a sliding track.
function strutPassage(layers,surface,side,wing){
 const rig=layers.rig,g=surface.geometry,p=g.attributes.position,src=g.index.array;
 const kept=[],panel=[],extension=[];
 const suffix=side<0?'L':'R';
 const bellyWing=[];
 const carrier=wing?null:rig.channels.find(c=>c.node.name==='Cover Wheel bay '+suffix+' outer')?.node;
 if(!wing&&!carrier)throw Error('Missing passage carrier '+suffix);
 // The wing-only clearance test deliberately assembles no fuselage.
 const innerWing=wing?rig.channels.find(c=>c.node.name==='Cover Wing '+suffix+' inner').node:null;
 const wp=innerWing?.children[0].geometry.attributes.position;
 const seamX=wing?Math.max(...Array.from({length:wp.count},(_,i)=>Math.abs(wp.getX(i)))):0;
 const node=wing?null:rig.moving('Passage '+suffix,node=>{
  node.position.copy(carrier.position);node.quaternion.copy(carrier.quaternion);node.scale.copy(carrier.scale);
 });
 for(let k=0;k<src.length;k+=3){
  const a=src[k],b=src[k+1],c=src[k+2];
  const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
  const x=Math.abs((p.getX(a)+p.getX(b)+p.getX(c))/3);
  const j=Math.min(a%161,b%161,c%161);
  const cut=wing?x>3.1&&x<5.95&&z>34.38&&z<36.91:
   Math.floor(Math.min(a,b,c)/161)>=200&&Math.floor(Math.min(a,b,c)/161)<210&&j>=100&&j<126;
  if(!cut)kept.push(a,b,c);
  else if(wing?x>4.25:j>=110){
   if(!wing&&j<118)bellyWing.push(a,b,c);else (wing&&x>seamX?extension:panel).push(a,b,c);
  }
 }
 g.setIndex(kept);
 // Give each cut strip an inward-facing lining too: a single-sided skin
 // disappears when the underside camera looks into the open wheel well.
 function clad(parent,indices,material,atlas){
  if(!indices.length)return;
  const skin=copiedFaces(parent,g,indices,material,atlas);
  const inner=skin.geometry.clone(),ix=inner.index.array;
  for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
  inner.translate(wing?0:-side*.014,.014,0);inner.computeVertexNormals();
  mesh(parent,inner,doorLining);
  return skin;
 }
 if(!wing){
  clad(node,panel,ventralPaint,side);
  const attach=(leaf,edge)=>{
   const belly=clad(leaf,bellyWing,ventralPaint,side);
   bridgePassage(leaf,edge,belly,p,side);
  };
  if(layers.wingReference){
   // Production keeps wings on the common rig and each livery's body on a
   // separate rig. Copy the already-posed wing leaf, not a second hinge.
   const wingDoor=layers.wingReference.wingDoors?.[suffix];
   if(!wingDoor)throw Error('Missing shared wing door '+suffix);
   const fairing=rig.moving('Wing fairing '+suffix,node=>{
    node.position.copy(wingDoor.node.position);node.quaternion.copy(wingDoor.node.quaternion);node.scale.copy(wingDoor.node.scale);
   });
   attach(fairing,wingDoor.edge);
  }else (layers.wingPassage??={})[suffix]=attach;
 }
 else for(const [label,indices] of [['inner',panel],['outer',extension]]){
  const leaf=rig.channels.find(c=>c.node.name==='Cover Wing '+suffix+' '+label).node;
  const strip=clad(leaf,indices,leaf.children[0].material,0);
  if(label==='inner'){
   const edge=passageWingEdge(leaf.children[0],strip);
   (layers.wingDoors??={})[suffix]={node:leaf,edge};
   layers.wingPassage?.[suffix]?.(leaf,edge);
  }
 }
}
// Trace the actual free edge of the inner wing leaf before it is batched.
function passageWingEdge(wingBase,wingStrip){
 const coords=new Map(),edges=new Map(),key=p=>p.toArray().map(n=>n.toFixed(5)).join(',');
 for(const m of [wingBase,wingStrip]){
  const g=m.geometry,p=g.attributes.position,ix=g.index;
  for(let i=0;i<ix.count;i+=3){
   const v=[0,1,2].map(j=>V().fromBufferAttribute(p,ix.getX(i+j)));
   for(let j=0;j<3;j++){
    const a=key(v[j]),b=key(v[(j+1)%3]),e=[a,b].sort().join('|');
    coords.set(a,v[j]);coords.set(b,v[(j+1)%3]);edges.set(e,(edges.get(e)||0)+1);
   }
  }
 }
 const adj=new Map();
 for(const [e,n] of edges)if(n===1){const [a,b]=e.split('|');for(const [x,y] of [[a,b],[b,a]]){if(!adj.has(x))adj.set(x,[]);adj.get(x).push(y)}}
 const minX=Math.min(...[...adj.keys()].map(k=>Math.abs(coords.get(k).x)));
 let cur=[...adj.keys()].filter(k=>Math.abs(Math.abs(coords.get(k).x)-minX)<1e-4).sort((a,b)=>coords.get(a).z-coords.get(b).z)[0];
 const edge=[coords.get(cur)];let prev=null;
 const wp=wingBase.geometry.attributes.position,seamX=Math.max(...Array.from({length:wp.count},(_,i)=>Math.abs(wp.getX(i))));
 while(Math.abs(coords.get(cur).x)<seamX-1e-4){
  const options=(adj.get(cur)||[]).filter(k=>k!==prev&&coords.get(k).z>coords.get(cur).z+1e-5).sort((a,b)=>Math.abs(coords.get(a).x)-Math.abs(coords.get(b).x));
  if(!options.length)throw Error('Cannot stitch wing edge at '+cur);
  prev=cur;cur=options[0];edge.push(coords.get(cur));if(edge.length>100)throw Error('Bad wing edge');
 }
 return edge;
}
// Stitch the independently tessellated wing and fairing edges. Both source
// meshes and this bridge follow the same inner-leaf transform.
function bridgePassage(leaf,edge,belly,source,side){
 const body=Array.from({length:11},(_,i)=>V().fromBufferAttribute(source,(200+i)*161+110));
 const verts=[...body,...edge],ix=[];let i=0,j=0;
 while(i<body.length-1||j<edge.length-1){
  if(j===edge.length-1||(i<body.length-1&&body[i+1].z<edge[j+1].z)){ix.push(i,i+1,body.length+j);i++}
  else{ix.push(i,body.length+j+1,body.length+j);j++}
 }
 const g=new T.BufferGeometry(),pos=new Float32Array(verts.length*3),uv=new Float32Array(verts.length*2);
 // Match the belly atlas (or the height-projected freight livery) at the
 // common edge; the other edge disappears inside the wing-root seam.
 verts.forEach((v,i)=>{
  pos.set(v.toArray(),i*3);
  uv.set(belly.material===ventralPaint?[(v.z-17.6)/30.72,.5+side*50/131.072]:[v.z/74.22,(v.y-1)/9.8],i*2);
 });
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const bridge=mesh(leaf,g,belly.material);bridge.name='Passage bridge';
 bridge.userData.bodyEdge=body.map(v=>v.toArray());bridge.userData.wingEdge=edge.map(v=>v.toArray());
}
// Hinged shells use the exact cut triangles, UVs and normals of the parent loft.
// Unlike a second cap mesh these panels are present throughout the whole stroke.
function wellLeaves(layers,src,ix,stride,u0,u1,v0,v1,at,mat,side,nose,wing){
 const rig=layers.rig,transfer=!nose&&!wing&&u0===200;
 const along=wing?[v0,v1]:[u0,u1], across=wing?[u0,u1]:[v0,v1];
 // Place the strut-door seam inboard of the leg, not at the midpoint of the cutout.
 const mid=!nose&&!wing&&!transfer?bodyDoorSplit(...across,true):Math.round((across[0]+across[1])/2);
 const span=nose?[[u0,81],[81,u1]]:[along];
 // AAIB 747-443 Fig. 8 shows a concertina pair. Axes and angles here
 // are model approximations, not measured 747-8 maintenance data.
 let wingCarrier,bayCarrier;
 // Build each carrier before its hinged extension so both use this frame's pose.
 for(const [a,b] of span)for(const outer of (nose?[true]:transfer?[false,true]:[true,false])){
  const noseBay=nose&&a===u0, hinge=wing&&!outer?mid:across[+(wing===outer)],edge=nose?v1:wing&&!outer?u0:mid;
  const pos=(i,j)=>wing?at(j,i):at(i,j),A=pos(a,hinge),B=pos(b,hinge);
  const axis=V(...B).sub(V(...A)).normalize().toArray();
  const seam=transfer&&outer?pos(a,mid):null;
  const seamAxis=seam?V(...pos(b,mid)).sub(V(...seam)).normalize().toArray():null;
  const label=(nose?noseBay?'Nose bay':'Nose strut':wing?'Wing':transfer?'Wheel bay':'Body')+(side<0?' L':' R')+(outer?' outer':' inner');
  const ease=(t,l,r)=>smooth((t-l)/(r-l));
  const leaf=rig.moving('Cover '+label,(node,s)=>{
   const t=s.gear;
   const swing=transfer?ease(t,.05,.14)*(1-ease(t,.78,1)):noseBay?ease(t,0,.14)*(1-ease(t,.76,.97)):1-ease(t,nose?.76:wing?.77:.8,nose?.96:1);
   if(wing){
    // Let the inner leaf fold against its carrier first, then seat the
    // outboard leaf after the inward-swinging truck enters the common bay.
    const carrier=1-ease(t,.43,.64), fold=1-ease(t,.34,.49);
    rig.pivot(node,A,axis,side*(outer?1.67*carrier:1.05*fold));
    if(outer)node.updateMatrix();else{node.updateMatrix();node.matrix.premultiply(wingCarrier.matrix);node.matrix.decompose(node.position,node.quaternion,node.scale);}
    return;
   }
   if(transfer&&outer){
    // The wing strut sweeps through the outboard rim. Fold this leaf back
    // under the inner one about their common seam, not about the rim.
    rig.pivot(node,seam,seamAxis,-side*3.22*ease(swing,0,.44));
    node.scale.set(1,1,1);node.updateMatrix();node.matrix.premultiply(bayCarrier.matrix);
    node.matrix.decompose(node.position,node.quaternion,node.scale);
    return;
   }
   // The body leaves hang beside the strut; do not throw them back nearly
   // flat against the belly. Keep the outer leaf flared slightly farther.
   const angle=(transfer?1.30:nose?1.68:outer?1.87:1.72)*side*(outer?1:-1)*(transfer?ease(swing,.14,1):swing);
   rig.pivot(node,A,axis,angle);
   if(transfer){
    // A short rising carrier keeps the folded pair clear of the ground.
    node.position.y+=.27*ease(swing,.45,1);
    node.updateMatrix();
   }
  });
  if(wing&&outer)wingCarrier=leaf;
  if(transfer&&!outer)bayCarrier=leaf;
  const indices=[];
  for(let k=0;k<ix.length;k+=3){const tri=ix.slice(k,k+3),i=Math.min(...tri.map(n=>Math.floor(n/stride))),j=Math.min(...tri.map(n=>n%stride));
   const [u,v]=wing?[j,i]:[i,j];if(u>=a&&u<b&&v>=Math.min(edge,hinge)&&v<Math.max(edge,hinge))indices.push(...tri);
  }
  if(!indices.length)throw Error('Empty cover: '+label);
  copiedFaces(leaf,src,indices,mat,wing||nose?0:side);
  const point=(u,v,d=0)=>{
   const f=mix(a,b,u),i=Math.min(b-1,Math.floor(f)),j=mix(hinge,edge,v),k=Math.min(Math.max(hinge,edge)-1,Math.floor(j));
   const row=n=>V(...pos(n,k)).lerp(V(...pos(n,k+1)),j-k);
   const p=row(i).lerp(row(i+1),f-i);p.y+=d;return p.toArray();
  };
  const N=b-a,M=Math.abs(hinge-edge);
  sheet(leaf,doorLining,N,M,(u,v)=>point(u,v,.029));
  for(const k of [0,1]){
   sheet(leaf,bayTrim,N,1,(u,d)=>point(u,k,d*.029));
   sheet(leaf,bayTrim,M,1,(v,d)=>point(k,v,d*.029));
  }
  for(const u of [.14,.38,.62,.86])line(leaf,bayBeam,.013,seq(9,v=>point(u,.045+.91*v,.041)),6);
  for(const v of [.07,.91])line(leaf,bayBeam,.012,seq(N,u=>point(u,v,.04)),6);
  const hingeV=seam?1:0;
  for(const u of [.19,.81])line(leaf,metal,.028,[point(u-.048,hingeV,.018),point(u+.048,hingeV,.018)],10);
  if(transfer){
   line(leaf,jointMat,.009,seq(N,u=>point(u,1,-.004)),6);
   // Separate the broad curved leaf visually into two service panels; both
   // remain on the same approximate hinge and actuator.
   line(leaf,jointMat,.014,seq(M,v=>point(.5,v,-.005)),6);
   line(leaf,bayBeam,.018,seq(M,v=>point(.5,v,.046)),6);
  }
  if(nose&&!noseBay)rig.gearParts[side<0?'noseLeft':'noseRight']={leaf,point};
 }
}

// Connect the two formerly separate cutouts. The lower fairing and the
// adjacent wing strip must both clear the inward sweep of the strut.
function strutPassage(layers,surface,side,wing){
 const rig=layers.rig,g=surface.geometry,p=g.attributes.position,src=g.index.array;
 const kept=[],panel=[],extension=[];
 const suffix=side<0?'L':'R';
 const node=wing?null:rig.moving('Passage '+suffix,(node,s)=>{
  const open=smooth((s.gear-.02)/.14)*(1-smooth((s.gear-.48)/.23));
  const release=smooth(open/.2);
  node.position.set(side*.09*release,-.11*release,-2.94*smooth((open-.12)/.88));
 });
 for(let k=0;k<src.length;k+=3){
  const a=src[k],b=src[k+1],c=src[k+2];
  const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
  const x=Math.abs((p.getX(a)+p.getX(b)+p.getX(c))/3);
  const j=Math.min(a%161,b%161,c%161);
  const cut=wing?x>3.1&&x<5.95&&z>34.38&&z<36.91:
   Math.floor(Math.min(a,b,c)/161)>=200&&Math.floor(Math.min(a,b,c)/161)<210&&j>=100&&j<126;
  if(!cut)kept.push(a,b,c);
  else if(wing?x>4.25:j>=110)(wing&&x>5.87?extension:panel).push(a,b,c);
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
 }
 if(!wing)clad(node,panel,ventralPaint,side);
 else for(const [label,indices] of [['inner',panel],['outer',extension]]){
  const leaf=rig.channels.find(c=>c.node.name==='Cover Wing '+suffix+' '+label).node;
  clad(leaf,indices,leaf.children[0].material,0);
 }
}
// Hinged shells use the exact cut triangles, UVs and normals of the parent loft.
// Unlike a second cap mesh these panels are present throughout the whole stroke.
function wellLeaves(layers,src,ix,stride,u0,u1,v0,v1,at,mat,side,nose,wing){
 const rig=layers.rig,transfer=!nose&&!wing&&u0===200;
 const along=wing?[v0,v1]:[u0,u1], across=wing?[u0,u1]:[v0,v1];
 // Place the strut-door seam inboard of the leg, not at the midpoint of the cutout.
 const mid=!nose&&!wing&&!transfer?bodyDoorSplit(...across,true):Math.round((across[0]+across[1])/2);
 const span=nose?[[u0,81],[81,u1]]:[along];
 // 747-400 AMM 57-43-00 Fig. 2: outboard support fittings, then
 // a second hinge joining the two strut leaves. Angles fitted for this model.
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
    rig.pivot(node,A,axis,side*(outer?1.67*carrier:.54*fold));
    if(outer)node.updateMatrix();else{node.updateMatrix();node.matrix.premultiply(wingCarrier.matrix);node.matrix.decompose(node.position,node.quaternion,node.scale)}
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

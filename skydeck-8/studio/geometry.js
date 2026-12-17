// Station coordinates in metres. +Z aft, +Y up, starboard +X. Ground datum = 0.
const T=THREE, V=(...p)=>new T.Vector3(...p), PI=Math.PI, tau=2*PI;
const mix=(a,b,u)=>a+(b-a)*u, clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
function material(color,metalness=.12,roughness=.37,extra={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...extra});
}
const paint=material(0xf4f6f8,.17,.24),metal=material(0xb4bcc4,.83,.25),navy=material(0x051435,.25,.22),
  seam=material(0x58636f),rubber=material(0x162130),glass=material(0x11293a,.44,.075),
  nickel=material(0xd0d6da,.74,.25),dark=material(0x14191e),red=material(0xb31821),warm=material(0xffc366);
function group(name,parent){const g=new T.Group();g.name=name;parent?.add(g);return g}
function mesh(parent,g,m){const obj=new T.Mesh(g,m);parent.add(obj);return obj}
function sheet(parent,m,N,M,sample,reverse=false){
  const p=[],uv=[],idx=[];
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const u=i/N,v=j/M,[x,y,z,s=u,t=v]=sample(u,v);
    p.push(x,y,z);uv.push(s,t);
    if(i&&j){const c=i*(M+1)+j,a=c-M-2,b=c-1,d=a+1;
      if(reverse)idx.push(a,d,b,b,d,c);else idx.push(a,b,d,b,c,d)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,m);
}
function line(parent,mat,r,pts,divs=5){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal');
  return mesh(parent,new T.TubeGeometry(curve,Math.max(2,pts.length-1),r,divs,false),mat);
}
function oval(p,m,xyz,xyzScale,n=18){const o=mesh(p,new T.SphereGeometry(1,n,Math.ceil(n*.68)),m);o.position.set(...xyz);o.scale.set(...xyzScale);return o}
function panel(p,m,xyz,size){let o=mesh(p,new T.BoxGeometry(...size),m);o.position.set(...xyz);return o}
function seq(n,f){return Array.from({length:n+1},(_,i)=>f(i/n))}
// Shape preserving cubic Hermite splines: no wavy profiles between stations.
function loft(rows){
 const D=rows.map((r,i)=>r.map((v,j)=>{
   const slope=k=>(rows[k+1][j]-rows[k][j])/(rows[k+1][0]-rows[k][0]);
   if(i===0)return slope(0);if(i===rows.length-1)return slope(i-1);
   const a=slope(i-1),b=slope(i);return a*b>0?2*a*b/(a+b):0;
 }));
 return (s,k)=>{let i=0;while(i<rows.length-2&&s>rows[i+1][0])i++;
   const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=clamp((s-a[0])/h);
   return mix(a[k],b[k],smooth(u))+h*u*(1-u)*((1-u)*D[i][k]-u*D[i+1][k]);};
}
// Batch by material within each named subassembly, retaining indexed normals & UVs.
function batch(root){
  root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),buckets=new Map(),old=[];
  root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||o.isInstancedMesh)return;
    let g=o.geometry;if(!g.attributes.normal)g.computeVertexNormals();
    const mat=o.material;if(!buckets.has(mat))buckets.set(mat,[]);
    buckets.get(mat).push([g,inv.clone().multiply(o.matrixWorld)]);old.push(o);
  });
  for(const o of old)o.removeFromParent();
  for(const [mat,items] of buckets){
    let nv=0,ni=0;for(const [g] of items){nv+=g.attributes.position.count;ni+=g.index?.count||g.attributes.position.count}
    const pos=new T.BufferAttribute(new Float32Array(3*nv),3),norm=new T.BufferAttribute(new Float32Array(3*nv),3),uv=new T.BufferAttribute(new Float32Array(2*nv),2);
    const ix=nv>65535?new Uint32Array(ni):new Uint16Array(ni),v=V(),nm=new T.Matrix3();let off=0,k=0;
    for(const [g,m] of items){const a=g.attributes,flip=m.determinant()<0;nm.getNormalMatrix(m);
      for(let i=0;i<a.position.count;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(m);pos.setXYZ(off+i,v.x,v.y,v.z);
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);norm.setXYZ(off+i,v.x,v.y,v.z);
        if(a.uv)uv.setXY(off+i,a.uv.getX(i),a.uv.getY(i));
      }
      for(let i=0;i<(g.index?.count||a.position.count);i++){
        const j=flip?i-i%3+2-i%3:i;ix[k++]=off+(g.index?g.index.getX(j):j);
      }off+=a.position.count;
    }
    const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',norm);g.setAttribute('uv',uv);g.setIndex(new T.BufferAttribute(ix,1));mesh(root,g,mat);
  }
  for(const o of [...root.children])if(o.isGroup&&!o.children.length)o.removeFromParent();
}

function addTail(g,finPaint,rig=null){
 const profile=loft([[8.67,57.4,72.5,.86],[9.05,59.18,72.66,.798],[9.42,60.58,72.77,.752],[10.05,61.85,72.99,.70],[11.1,63.18,73.36,.625],[16.7,69.75,75.47,.364],[19.04,72.55,76.24,.234],[19.24,72.93,76.25,.174]]);
 const finPt=(h,y,v,extra=0)=>{let a=profile(y,1),b=profile(y,2),z=mix(a,b,v);
   const x=profile(y,3)*(.015+1.7*Math.sqrt(v)*(1-v)*(.97-v*.29)+.32*Math.sin(PI*v)**.72);
   return [h*(x+extra),y,z,(z-56.8)/20,(y-8.6)/11]};
 function trimGrid(meshObj,uCount,vCount,omit){
   const g0=meshObj.geometry,ix=g0.index.array,keep=[];
   for(let k=0;k<ix.length;k+=3){
     const a=ix[k],b=ix[k+1],c=ix[k+2];
     const u=(Math.floor(a/(vCount+1))+Math.floor(b/(vCount+1))+Math.floor(c/(vCount+1)))/(3*uCount);
     const v=(a%(vCount+1)+b%(vCount+1)+c%(vCount+1))/(3*vCount);
     if(!omit(u,v))keep.push(a,b,c);
   }
   g0.setIndex(keep);
 }
 // Dual upper & lower rudders (747-8 split rudder system) when rigged.
 const rudders=rig?[[9.66,14.05,0],[14.11,18.52,1]].map(([ya,yb,idx])=>{
   const z0=mix(profile(ya,1),profile(ya,2),.652),z1=mix(profile(yb,1),profile(yb,2),.652);
   const origin=[0,(ya+yb)/2,(z0+z1)/2],axis=V(0,yb-ya,z1-z0).normalize().toArray();
   const node=rig.moving(`rudder-${idx?'upper':'lower'}`,(o,s)=>{
     pivot(o,origin,axis,-(idx?.30:.38)*Math.max(-1,Math.min(1,s.rudder||0)));
   });
   for(const h of [-1,1])sheet(node,finPaint[h],28,22,(u,v)=>finPt(h,mix(ya,yb,u),mix(.655,1,v)),h<0);
   sheet(node,seam,28,2,(u,v)=>{const p=finPt(v<.5?-1:1,mix(ya,yb,u),.655);p[0]*=Math.abs(2*v-1);return p});
   for(const [yEnd,rev] of [[ya,false],[yb,true]])
     sheet(node,seam,2,18,(u,v)=>{const p=finPt(u<.5?-1:1,yEnd,mix(.655,1,v));p[0]*=Math.abs(2*u-1);return p},rev);
   return {ya,yb,node};
 }):null;
 for(const h of [-1,1]){
   const fin=(y,v,extra=0)=>finPt(h,y,v,extra);
   const finSkin=sheet(g,finPaint[h],80,66,(u,v)=>fin(8.67+u*10.57,.5-.5*Math.cos(PI*v)),h<0);
   if(rig){
     trimGrid(finSkin,80,66,(u,v)=>{
       const y=8.67+u*10.57,vc=.5-.5*Math.cos(PI*v);
       return y>9.66&&y<18.52&&vc>.650;
     });
     sheet(g,seam,44,2,(u,v)=>{const p=fin(mix(9.66,18.52,u),.650);p[0]*=v;return p},h>0);
   }
   sheet(g,navyCap,2,48,(u,v)=>{const p=fin(19.24,v);p[0]*=u;return p});
   for(let i=0;i<2;i++)line(rig&&i?rudders[0].node:g,seam,.014,seq(55,t=>fin(9.68+t*(rig&&i?4.30:8.83),.647+i*.139,.004)));
   if(rig)line(rudders[1].node,seam,.014,seq(28,t=>fin(14.13+t*4.36,.786,.004)));
   for(const y of [9.66,12.13,15.06,18.52]){
     const host=rig?(y<14.08?rudders[0].node:rudders[1].node):g;
     line(host,seam,.012,seq(32,t=>fin(y,.655+.344*t,.006)));
   }
   for(const y of [11.96,14.85,17.74,18.25]){
     const host=rig?(y<14.08?rudders[0].node:rudders[1].node):g;
     let [x,,z]=fin(y,.998);line(host,dark,.009,[[x,y,z],[x,y,z+.18]]);
   }
   const foil=(x,t,side,extra=0)=>{
    const c=x/11,le=61.33+c*12.35-.42*smooth((c-.82)/.18),te=72.45+3.79*c;
    const dz=te-le,th=(.012+.098*dz*Math.sqrt(t)*(1-t)*(1.42-t*.63))*side;
    return [x*h,7.48+1.43*c+th+extra,mix(le,te,t)]};
   const midFoil=(x,t)=>{const u=foil(x,t,1),l=foil(x,t,-1);return [(u[0]+l[0])/2,(u[1]+l[1])/2,(u[2]+l[2])/2]};
   for(const q of [-1,1]){
    const stab=sheet(g,paint,44,56,(u,v)=>foil(.45+10.55*u,.5-.5*Math.cos(v*PI),q),h*q>0);
    if(rig)trimGrid(stab,44,56,(u,v)=>{
      const x=.45+10.55*u,tc=.5-.5*Math.cos(v*PI);
      return x>2.15&&x<10.35&&tc>.680;
    });
    sheet(g,nickel,44,14,(u,v)=>foil(.45+10.55*u,.061*v*v,q,.008*q),h*q>0);
    line(g,seam,.012,seq(48,t=>foil(1.64+t*8.73,.677,q,.006*q)));
    if(q>0){
     // Dark charcoal stabilizer torsion-box NO-STEP outline on upper surface.
     line(g,dark,.018,seq(36,t=>foil(mix(2.25,9.55,t),.245,1,.008)));
     line(g,dark,.018,seq(36,t=>foil(mix(2.25,9.55,t),.632,1,.008)));
     for(const xb of [2.25,9.55])line(g,dark,.018,seq(10,t=>foil(xb,mix(.245,.632,t),1,.008)));
    }
    if(!rig){
     for(const f of [.693,.992])line(g,seam,.012,seq(48,t=>foil(1.64+t*8.73,f,q,.006*q)));
     for(const x of [2.15,6.47,10.35])line(g,seam,.013,seq(10,t=>foil(x,.68+.32*t,q,.009*q)));
    }
   }
   if(rig){
    sheet(g,seam,32,2,(u,v)=>foil(mix(2.15,10.35,u),.680,2*v-1),h<0);
    [[2.17,6.44,0],[6.50,10.33,1]].forEach(([xa,xb,idx])=>{
      const pa=midFoil(xa,.685),pb=midFoil(xb,.685),dx=xb-xa;
      const origin=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2,(pa[2]+pb[2])/2];
      const axis=V(1,h*(pb[1]-pa[1])/dx,h*(pb[2]-pa[2])/dx).normalize().toArray();
      const elev=rig.moving(`elevator-${h}-${idx}`,(o,s)=>{
        pivot(o,origin,axis,-.34*Math.max(-1,Math.min(1,s.elevator||0)));
      });
      for(const q of [-1,1]){
        sheet(elev,paint,18,18,(u,v)=>foil(mix(xa,xb,u),mix(.685,1,v),q),h*q>0);
        for(const f of [.693,.992])line(elev,seam,.012,seq(18,t=>foil(mix(xa,xb,t),f,q,.006*q)));
      }
      sheet(elev,seam,18,2,(u,v)=>foil(mix(xa,xb,u),.685,2*v-1),h>0);
      for(const [xEnd,rev] of [[xa,h<0],[xb,h>0]])
        sheet(elev,paint,2,16,(u,v)=>foil(xEnd,mix(.685,1,v),2*u-1),rev);
      if(idx===1)for(const [x,len] of [[9.60,.23],[9.94,.21],[10.26,.19]]){const p=foil(x,.994,1);line(elev,dark,.008,[p,[p[0],p[1],p[2]+len]])}
    });
   }else{
    for(const [x,len] of [[9.60,.23],[9.94,.21],[10.26,.19]]){const p=foil(x,.994,1);line(g,dark,.008,[p,[p[0],p[1],p[2]+len]])}
   }
   // Fixed outer stabilizer tip static discharge wicks within the 76.25 m overall length envelope.
   for(const [x,len] of [[10.44,.16],[10.60,.12]]){const p=foil(x,.994,1);line(g,dark,.008,[p,[p[0],p[1],p[2]+len]])}
   sheet(g,paint,1,32,(u,v)=>foil(11,v,u*2-1));
   oval(g,paint,[h*1.77,7.79,67.27],[.68,.58,4.8],36);
   oval(g,metal,[h*2.15,7.82,67],[.296,.401,3.45],30);
   oval(g,paint,[h*2.34,7.81,67],[.16,.325,3.13],28);
 }
}
const navyCap=material(0x8795a5);

function addTail(g,finPaint){
 const profile=loft([[8.67,57.4,72.5,.86],[9.05,59.18,72.66,.798],[9.42,60.58,72.77,.752],[10.05,61.85,72.99,.70],[11.1,63.18,73.36,.625],[16.7,69.75,75.47,.364],[19.04,72.55,76.24,.234],[19.24,72.93,76.25,.174]]);
 for(const h of [-1,1]){
   function fin(y,v,extra=0){let a=profile(y,1),b=profile(y,2),z=mix(a,b,v);
     const x=profile(y,3)*(.015+1.7*Math.sqrt(v)*(1-v)*(.97-v*.29)+.32*Math.sin(PI*v)**.72);
     return [h*(x+extra),y,z,(z-56.8)/20,(y-8.6)/11]}
   sheet(g,finPaint[h],80,66,(u,v)=>fin(8.67+u*10.57,.5-.5*Math.cos(PI*v)),h<0);
   sheet(g,navyCap,2,48,(u,v)=>{const p=fin(19.24,v);p[0]*=u;return p});
   for(let i=0;i<2;i++)line(g,seam,.014,seq(55,t=>fin(9.68+t*8.83,.647+i*.139,.004)));
   for(const y of [9.66,12.13,15.06,18.52])line(g,seam,.012,seq(32,t=>fin(y,.647+.352*t,.006)));
   for(const y of [11.96,14.85,17.74,18.25]){let [x,,z]=fin(y,.998);line(g,dark,.009,[[x,y,z],[x,y,z+.18]])}
   const foil=(x,t,side,extra=0)=>{
    const c=x/11,le=61.33+c*12.35-.42*smooth((c-.82)/.18),te=72.45+3.79*c;
    const dz=te-le,th=(.012+.098*dz*Math.sqrt(t)*(1-t)*(1.42-t*.63))*side;
    return [x*h,7.48+1.43*c+th+extra,mix(le,te,t)]};
   for(const q of [-1,1]){
    sheet(g,paint,44,56,(u,v)=>foil(.45+10.55*u,.5-.5*Math.cos(v*PI),q),h*q>0);
    sheet(g,nickel,44,14,(u,v)=>foil(.45+10.55*u,.061*v*v,q,.008*q),h*q>0);
    for(const f of [.677,.693,.992])line(g,seam,.012,seq(48,t=>foil(1.64+t*8.73,f,q,.006*q)));
    for(const x of [2.15,6.47,10.35])line(g,seam,.013,seq(10,t=>foil(x,.68+.32*t,q,.009*q)));
   }
   sheet(g,paint,1,32,(u,v)=>foil(11,v,u*2-1));
   for(const x of [8,9.2,10.28]){const p=foil(x,.99,1);line(g,dark,.009,[p,[p[0],p[1],p[2]+.289]])}
   oval(g,paint,[h*1.77,7.79,67.27],[.68,.58,4.8],36);
   oval(g,metal,[h*2.15,7.82,67],[.296,.401,3.45],30);
   oval(g,paint,[h*2.34,7.81,67],[.16,.325,3.13],28);
 }
}
const navyCap=material(0x8795a5);

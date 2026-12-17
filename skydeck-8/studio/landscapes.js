// Aerial scenery in metres. Bake relief and colour once per selection, not per frame.
// A denser grid near the subject gives an oblique shot more useful texels than a
// uniform 16 km square. The same coordinates drive both albedo and displacement.
function aerialLandscape(kind, {E, mesh, material, texture, canvas, random}) {
  const rnd=random(3417+kind), table=new Float32Array(65536);
  for(let i=0;i<table.length;i++)table[i]=rnd()*2-1;
  const mix=(a,b,t)=>a+(b-a)*t, sat=t=>Math.max(0,Math.min(1,t));
  function ramp(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
    const t=u*u*(3-2*u);
    return mix(mix(table[c+a],table[c+b],t),mix(table[d+a],table[d+b],t),v*v*(3-2*v));
  }
  // Bound the initial bake on phones, including landscape after rotation.
  const compact=Math.min(window.innerWidth,window.innerHeight)<=540;
  const N=compact?640:1024, [map,ctx]=canvas(N,N), image=ctx.createImageData(N,N), pixels=image.data;
  const heights=new Float32Array(N*N), coord=new Float32Array(N);
  const axis=t=>t*(2100+6200*t*t*t*t);
  for(let i=0;i<N;i++)coord[i]=axis(2*i/(N-1)-1);
  // The colour stops are sRGB. Use a fractional index to avoid contour bands.
  const sea=[[13,55,100],[14,92,134],[22,143,165],[71,193,187],[152,222,199],[237,227,192],[104,135,85],[39,86,67]];
  const plains=[[48,90,106],[77,135,144],[202,194,149],[58,100,65],[110,140,78],[166,171,99],[188,178,114]];
  const alpine=[[42,73,71],[68,96,86],[98,105,108],[143,145,144],[189,207,223],[241,249,253]];
  const clouds=[[70,116,159],[127,164,198],[183,204,226],[223,234,246],[255,255,255]];
  const palette=[null,null,clouds,sea,alpine,plains][kind];
  for(let j=0;j<N;j++){
    const z=coord[j];
    const bend=690+350*Math.sin(z*.004+.35)+125*Math.sin(z*.009+1.4)+490*noise(77,z/1350);
    for(let i=0;i<N;i++){
      const x=coord[i], k=j*N+i;
      const a=noise(x/640,z/640), b=noise(z/238+15,x/238), c=noise(x/97,z/97+82);
      const d=noise((x+z)/52,(x-z)/52), e=noise(x/14,z/14), grit=table[(Math.imul(k,0x9e3779b1)>>>16)];
      let h, tone, light=1;
      if(kind===2){
        // Billows at four scales. Low gaps reveal a second, blue-grey cloud deck.
        const u=x+33*c+11*d+6*e,v=z+28*b+11*d-4*e;
        const cells=noise(u/68,v/49)+.55*noise(v/26,u/29)+.27*e+.12*grit;
        const cover=.49+.37*a+.29*b+.14*c+.08*cells;
        const billow=ramp(.03,.86,cover);
        h=-355+62*ramp(.08,.91,.47+.3*a+.29*b+.11*c)+8*c;
        const rim=ramp(-.63,.52,cells);
        tone=.38+billow*2.63+.84*rim+.16*d+.13*e;
      }else if(kind===3){
        // Drowned ridges, lagoons, fringing reefs and small beaches. No polygon outlines.
        const u=x+.48*z+86*b+31*c, v=z-.48*x+44*c;
        const island=noise(u/540,v/218)+.26*b+.14*c+.068*d+.032*e;
        const depth=island-.53;
        h=-420+Math.max(0,depth)*(124+46*c+15*d);
        if(depth<0){
          tone=.12+1.22*ramp(-1.3,-.24,depth)+2.84*ramp(-.32,0,depth)+.18*c+.13*d;
          const chop=noise(x/26+e,z/5);
          light+=.045*chop+.025*grit+.16*ramp(.68,1,chop)+.20*ramp(-.026,0,depth);
        }else{
          tone=5+ramp(.006,.058,depth)*(1.5+.35*c+.23*d+.22*e);
          light+=.09*grit+.09*e;
        }
      }else if(kind===4){
        // Domain-warped ridges, branching spurs and aspect-dependent snow line.
        const u=x+83*b+17*c,v=z+92*a+12*d;
        const spine=1-Math.abs(noise((u+.51*v)/830,(v-.51*u)/1240));
        const crag=1-Math.abs(noise(u/285,v/235));
        const range=ramp(180,2050,Math.sqrt(x*x+z*z));
        const relief=(.28+.72*range)*(650*spine*spine+205*crag+155*a+52*c+20*d+8*e);
        h=-550+.55*relief;
        const snow=ramp(480,610,relief+70*c+68*d+51*e+21*grit);
        tone=mix(.25+2.55*ramp(60,510,relief)+.35*d+.22*e,4.56+.35*e,snow);
        light+=.06*grit+.08*e;
      }else{
        // Variable-width meanders and a tributary joining the main channel.
        const center=bend+10*noise(66,z/74), dist=Math.abs(x-center);
        const branch=Math.abs(x-center+Math.max(0,z-380)*.72+57*Math.sin((z-380)/93));
        const bank=Math.min(dist-(36+12*b+6*c),z>380?branch-10-3*d:1e4)+3*d+2*e;
        h=-495+ramp(5,780,bank)*(90+67*a+39*b+15*c+4*d);
        const wood=ramp(.14,.52,b*.6+c*.38+d*.29+e*.15+.47*(1-ramp(10,86,bank)));
        const grass=4.72+.69*a+.53*b+.39*c+.18*d+.10*e;
        const shore=mix(2.7-.62*ramp(.05,.62,c),mix(grass,3.03+.25*e,wood),ramp(0,18+11*c,bank));
        tone=mix(.22+.64*ramp(-25,0,bank)+.12*d,shore,ramp(-6,5,bank));
        light+=(bank>0 ? .045+.08*wood : .02)*grit+.05*e;
      }
      // Broad cloud shadows break up the sunlit terrain without darkening the aircraft.
      if(kind!==2)light*=1-.17*ramp(.14,.63,noise(x/510+37,z/416)+.26*b+.08*c);
      heights[k]=h;
      const t=Math.max(0,Math.min(palette.length-1.001,tone)), n=Math.floor(t);
      for(let m=0;m<3;m++)pixels[4*k+m]=mix(palette[n][m],palette[n+1][m],t-n)*light;
      pixels[4*k+3]=255;
    }
  }
  // Fine relief shadows survive mipmapping; large slopes use the live scene lights.
  for(let j=3;j<N-3;j++)for(let i=3;i<N-3;i++){
    const k=j*N+i, dx=(heights[k+3]-heights[k-3])/(coord[i+3]-coord[i-3]);
    const dz=(heights[k+N]-heights[k-N])/(coord[j+1]-coord[j-1]);
    const shade=1+(kind===2 ? .45 : 1)*(.31*dx-.10*dz)/Math.sqrt(1+dx*dx+dz*dz);
    for(let m=0;m<3;m++)pixels[4*k+m]*=shade;
  }
  ctx.putImageData(image,0,0);
  const tex=texture(map); tex.anisotropy=4;
  const steps=compact?(kind===4?160:128):(kind===4?256:192);
  const geo=new E.PlaneGeometry(1,1,steps,steps);
  const pos=geo.attributes.position;
  for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
    const x=Math.round(i*(N-1)/steps),z=Math.round(j*(N-1)/steps);
    pos.setXYZ(j*(steps+1)+i,coord[x],heights[z*N+x],coord[z]+38);
  }
  geo.computeVertexNormals();
  mesh(geo,material({map:tex}));
}

// The photographic overlay never enters the model or the clean image export.
const planeData=(()=>{
 const svg=$('#planeData'),btn=$('#dataToggle'),NS='http://www.w3.org/2000/svg';
 function make(tag,parent,attrs={}){const el=document.createElementNS(NS,tag);parent.append(el);return attr(el,attrs)}
 function attr(el,attrs){for(const k in attrs)el.setAttribute(k,attrs[k]);return el}
 const strokes=make('g',svg),labels=make('g',svg);
 const rows=[
  [[0,14,0],[0,14,76.25],[0,5.6,0],[0,9,76.25],'机长','76.25 m'],
  [[-34.2,7,59],[34.2,7,59],[-34.2,6.68,54.8],[34.2,6.68,54.8],'翼展','68.40 m'],
  [[0,0,79],[0,19.24,79],[0,0,74.9],[0,19.24,74.9],'放轮高','19.24 m'],
  [[0,8,21]]
 ].map(([a,b,c,d,title,value])=>{
  const path=make('path',strokes),tag=make('g',labels),bg=make('rect',tag,{rx:9});
  const texts=Array.from({length:b?1:3},(_,i)=>make('text',tag,{class:i?'sub':'primary'}));
  if(b)texts[0].textContent=title+'  '+value;
  return {a,b,c,d,path,tag,bg,texts};
 });
 let shown=false;
 btn.onclick=()=>{shown=!shown;svg.toggleAttribute('hidden',!shown);btn.setAttribute('aria-pressed',String(shown));invalidate()};
 // Sample the actual local backdrop, including the CSS sky under the alpha canvas.
 const tile=document.createElement('canvas');tile.width=32;tile.height=20;
 const ctx=tile.getContext('2d',{willReadFrequently:true});let pending=0;
 const corners=['header','#caption','#attitude'].map(s=>$(s));
 function adapt(){pending=0;const grad=ctx.createLinearGradient(0,0,0,20);
  skies[timeSlot].forEach((color,i)=>grad.addColorStop([0,.54,1][i],color));ctx.fillStyle=grad;ctx.fillRect(0,0,32,20);
  ctx.drawImage(canvas,0,0,32,20);const p=ctx.getImageData(0,0,32,20).data;
  for(const el of corners){const r=el.getBoundingClientRect();if(!r.width)continue;let l=0;
   for(const u of [.2,.5,.8])for(const v of [.25,.75]){
    const x=Math.min(31,Math.max(0,Math.floor((r.left+r.width*u)*32/innerWidth))),y=Math.min(19,Math.max(0,Math.floor((r.top+r.height*v)*20/innerHeight))),i=4*(32*y+x);
    l+=p[i]*.213+p[i+1]*.715+p[i+2]*.072;
   }
   el.classList.toggle('sunlit',l/6>(el.classList.contains('sunlit')?130:151));
  }
 }
 const v=V();
 function draw(camera){
  if(!pending)pending=setTimeout(adapt,340);
  if(!shown||document.body.classList.contains('clean'))return;
  const W=innerWidth,H=innerHeight,small=W<650||H<540;
  function project(a){v.set(...a).applyMatrix4(aircraft.matrixWorld).applyMatrix4(camera.matrixWorldInverse);if(v.z>=-camera.near)return null;v.applyMatrix4(camera.projectionMatrix);return [(1+v.x)*W/2,(1-v.y)*H/2]}
  const boxes=[...corners,$('nav'),$('aside'),$('footer')].map(el=>el.getBoundingClientRect()).filter(r=>r.width);
  const line=(p,q)=>`M${p.join(',')}L${q.join(',')}`;
  const freight=activePaint===4;
  const specs=[freight?'747-8F  ·  巡航 M 0.845':'747-8I  ·  巡航 M 0.86',freight?'设计航程  4,265 nmi':'设计航程  7,730 nmi','最大起飞重量  447.7 t'];
  rows[3].texts.forEach((t,j)=>{if(t.textContent!==specs[j])t.textContent=specs[j]});
  for(const i of [3,0,1,2]){
   const r=rows[i],a=project(r.a),b=r.b?project(r.b):a;
   r.tag.style.display='none';r.path.setAttribute('d','');if(!a||!b)continue;
   const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(x<-.22*W||x>1.22*W||y<-.2*H||y>1.2*H)continue;
   const w=i===3?(small?152:180):(small?107:126),h=i===3?(small?65:76):(small?26:31);
   const offset=small?[[0,-38],[0,78],[25,-76],[-15,-Math.min(148,H*.21)]][i]:[[0,-24],[0,36],[45,0],[-15,-Math.min(135,H*.21)]][i];let best=null;
   for(const dx of [0,-w*.6,w*.6,-w,w])for(const dy of [0,-h-9,h+9,-2*h-18,2*h+18]){
    const left=Math.max(7,Math.min(W-w-7,x+offset[0]+dx-w/2)),top=Math.max(6,Math.min(H-h-6,y+offset[1]+dy-h/2));
    const right=left+w,bottom=top+h;if(boxes.some(t=>left<t.right+4&&right>t.left-4&&top<t.bottom+4&&bottom>t.top-4))continue;
    const cost=Math.hypot(left+w/2-x-offset[0],top+h/2-y-offset[1]);if(!best||cost<best.cost)best={left,top,right,bottom,cost};
   }
   if(!best)continue;boxes.push(best);const {left,top,right,bottom}=best;
   r.tag.style.display='';attr(r.tag,{transform:`translate(${left} ${top})`});attr(r.bg,{width:w,height:h});
   r.texts.forEach((t,j)=>attr(t,{x:w/2,y:i===3?(j+1)*(h-6)/3:h/2+4}));
   let path='';const n=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(n>10){const dx=5*(a[1]-b[1])/n,dy=5*(b[0]-a[0])/n;
    for(const [p,ref] of [[a,r.c],[b,r.d]]){const q=project(ref);if(q)path+=line(q,p);path+=line([p[0]-dx,p[1]-dy],[p[0]+dx,p[1]+dy])}path+=line(a,b);
   }
   path+=line([x,y],[Math.max(left+7,Math.min(right-7,x)),Math.max(top,Math.min(bottom,y))]);
   r.path.setAttribute('d',path+`M${x-2.5},${y}a2.5,2.5 0 1,0 5,0a2.5,2.5 0 1,0 -5,0`);
  }
 }
 return {draw};
})();

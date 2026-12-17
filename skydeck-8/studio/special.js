// Original projected artwork for the two photography editions.
const jubilee='#071535',sfInk='#252a30',scarlet='#e42735';
function stencil(cx,key,color,z,y,w,h,side){
 const src=images[key],c=document.createElement('canvas');c.width=src.width;c.height=src.height;
 const p=c.getContext('2d');p.drawImage(src,0,0);p.globalCompositeOperation='source-in';p.fillStyle=color;p.fillRect(0,0,c.width,c.height);
 cx.save();cx.translate(z,y);cx.scale(-side,-1);cx.drawImage(c,-w/2,-h/2,w,h);cx.restore();
}
function craneCentury(h,{cx,rect,text,poly,img}){
 const snow='#f7f8fa';rect(-1,0,80,12,jubilee);
 // Silhouette of the extended crane merging into the wing root.
 cx.beginPath();cx.moveTo(8.36,9.39);cx.lineTo(9.46,8.34);cx.bezierCurveTo(17,7.7,23,6.7,28.1,4.9);
 cx.lineTo(35,3.45);cx.quadraticCurveTo(44,2.6,49,4.5);cx.bezierCurveTo(55,7.5,54.8,8.05,64,8.1);cx.lineTo(64,10.1);cx.lineTo(35,10.1);
 cx.bezierCurveTo(37,7.12,30.4,6.71,26.4,6.95);cx.lineTo(20.55,7.72);cx.lineTo(20.82,7.99);cx.lineTo(29.3,7.53);cx.lineTo(29.9,7.95);cx.lineTo(15.34,9.3);cx.lineTo(13.68,8.84);cx.closePath();cx.fillStyle=snow;cx.fill();
 stencil(cx,'lh',snow,12.62,5.24,4.42,.72,h);img('bird',6.06,7.25,.85,.85);
 text('Boeing 747-8',11.37,4.7,1.72,.155,snow);text('Niedersachsen',11.38,4.46,1.78,.159,snow);
 for(const z of ports)rect(z+.62,5.82,.24,.31,'#f1b118');
 const tint='#a6acb6';text('100',52.3,6,8.6,4.17,tint,'bold 120px Arial');text('1926 – 2026',52,3.71,3.46,.31,snow);
 poly(tint,[40,8.2],[43.5,7.45],[46,7.41],[46.7,7.1],[43.1,7.1],[46.8,5.96],[45.92,5.94]);
 for(let i=0;i<4;i++)poly(tint,[43+i*.15,7.62-i*.18],[44+i*.13,8.28-i*.18],[47.52,8.04-i*.18],[47.3,7.91-i*.18]);
 text('D-ABYN',58.85,5.26,2.38,.37,snow);for(let j=0;j<3;j++)rect(57.13,5.4-j*.11,.45,.114,['#101119','#cf1928','#ecb333'][j]);
}
function sfMark(c,r,inverse){
 c.save();c.scale(r,r);const ink=inverse?'#fafafa':'#14171d';c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=.175;
 for(let i=0;i<4;i++){c.beginPath();c.arc(0,0,.91,i*PI/2-.686,i*PI/2+.686);c.stroke()}
 c.beginPath();c.moveTo(-.09,-.34);c.bezierCurveTo(-.63,-.62,-.76,-.01,-.33,.058);c.bezierCurveTo(.02,.12,-.29,.43,-.59,.22);c.lineTo(-.59,.39);c.bezierCurveTo(-.03,.65,.13,-.01,-.29,-.095);c.bezierCurveTo(-.64,-.18,-.36,-.40,-.09,-.18);c.fill();
 c.fillRect(.06,-.41,.154,.85);c.fillRect(.06,-.41,.53,.15);c.fillRect(.06,-.075,.35,.143);
 c.fillStyle=scarlet;c.beginPath();c.arc(.47,.155,.11,0,tau);c.fill();c.restore();
}
function sfRoundel({cx,center},z,y,r,inverse){center(z,y,()=>sfMark(cx,r,inverse))}
function sfCargo(h,tools){
 const {cx,text,poly,rect,flag}=tools;
 // B-2422: white forebody, several fine converging stripes, dark tail and belly.
 const wave=(color,y,a,b,end)=>{cx.beginPath();cx.moveTo(-1,y);cx.bezierCurveTo(23,y-.12,37,a,49,b);cx.bezierCurveTo(57,b+.65,65,end-.24,76,end);cx.lineTo(76,0);cx.lineTo(-1,0);cx.fillStyle=color;cx.fill()};
 wave('#323842',4.78,4.42,6.14,8.68);wave('#fafafa',4.67,4.29,6.0,8.35);
 wave('#323842',4.52,4.14,5.82,8.11);wave('#fbfbfb',4.38,3.97,5.62,7.86);
 wave('#515760',4.23,3.78,5.4,7.59);wave('#e5e6e7',4.06,3.56,5.17,7.32);
 wave(sfInk,3.92,3.32,4.95,7.1);
 poly(sfInk,[45,5.58],[54,6.92],[58.8,8.82],[62,10],[76,11],[76,6.1],[56,5.23]);
 cx.beginPath();cx.moveTo(30,4.95);cx.bezierCurveTo(49,5.42,54,8.25,74,8.64);cx.lineTo(74,7.58);cx.bezierCurveTo(54,7.49,46,5.02,30,4.95);cx.fillStyle=scarlet;cx.fill();
 poly(scarlet,[11.95,2.83],[29,2.46],[42,2.95],[29,1],[12,1]);
 const logo=h<0?13.1:22.4, label=h<0?19.43:16.08;
 sfRoundel(tools,logo,6.49,1.49,false);
 text('AIRLINES',label,7.21,8.05,.99,'#16191e','900 120px Arial');
 Array.from('顺丰航空').forEach((ch,j)=>text(ch,label-h*(j-1.5)*2.19,5.83,1.32,.96,'#181b21','bold 120px "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'));
 text('BOEING 747-8F',9.42,5.18,2.32,.18,sfInk,'italic bold 120px Arial');
}

// ANA Triton Blue, adapted from the 747-400D JA8966 to the longer 747-8I.
const anaBlue='#0738a5',anaSky='#00a5df',anaBelly='#c6ccd4';
// Normalized, hand-drawn wordmark. Separate from the mirrored airframe UVs.
function anaMark(c,w,h,ink,slash=false){
 c.save();c.scale(w/(slash?447:324),h/100);c.translate(slash?-223.5:-162,-50);
 c.fillStyle=ink;
 for(const x of [0,212]){
  c.beginPath();for(const [u,v] of [[0,100],[64,0],[91,0],[112,100],[86,100],[82,78],[41,78],[28,100]])c.lineTo(x+u,v);
  c.closePath();c.moveTo(x+52,60);c.lineTo(x+78,60);c.lineTo(x+72,24);c.closePath();c.fill('evenodd');
 }
 c.beginPath();for(const p of [[114,100],[135,0],[161,0],[190,68],[204,0],[227,0],[206,100],[181,100],[151,32],[137,100]])c.lineTo(...p);c.fill();
 if(slash){for(const [x,w,color] of [[324,64,anaBlue],[388,12,anaSky]]){c.fillStyle=color;c.beginPath();c.moveTo(x,100);c.lineTo(x+47,0);c.lineTo(x+47+w,0);c.lineTo(x+w,100);c.fill()}}
 c.restore();
}
function anaIcon(){const canvas=document.createElement('canvas');canvas.width=160;canvas.height=96;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,160,96);c.translate(80,48);anaMark(c,144,35,anaBlue,true);return canvas.toDataURL()}
function anaBody(h,{cx,center,rect,poly,text}){
 rect(-1,0,78,5.08,anaBelly);
 // The upper edge meets the fin fillet; the cyan band begins behind the forward doors.
 const blue=cx.createLinearGradient(1,0,68,0);blue.addColorStop(0,'#112778');blue.addColorStop(.58,'#083499');blue.addColorStop(1,'#0845ba');
 const edge=()=>{cx.beginPath();cx.moveTo(.35,5.08);cx.bezierCurveTo(19,5.17,49,7.55,60,8.82);cx.lineTo(71.6,9.12);cx.lineTo(70.1,7.58);cx.bezierCurveTo(55,5.77,42,5.01,32,5.08);cx.closePath()};
 edge();cx.fillStyle=blue;cx.fill();
 cx.beginPath();cx.moveTo(25,5.08);cx.bezierCurveTo(43,5.39,56,6.14,70.1,7.71);cx.lineTo(70.1,6.88);cx.bezierCurveTo(56,5.39,44,4.99,25,5.08);cx.fillStyle=anaSky;cx.fill();
 center(12.48,7.35,()=>anaMark(cx,4.46,1.04,'#112d84',true));
 text('BOEING 747-8',57.6,4.78,2.45,.228,'#253752','italic bold 120px Arial');
 // Hinomaru, just forward of the aft cabin door on each side.
 const flagZ=ports[ports.length-1]-1.06,flagY=5.43;
 rect(flagZ-.27,flagY-.18,.54,.36,'#fff');
 cx.beginPath();cx.arc(flagZ,flagY,.108,0,tau);cx.fillStyle='#bc002d';cx.fill();
 for(const z of ports.slice(1)){
  cx.strokeStyle='#f6faff';cx.lineWidth=.026;cx.beginPath();cx.roundRect(z-.58,5.02,1.16,1.89,.125);cx.stroke();
 }
}
function anaFin(h,{cx,center,poly}){
 poly(anaSky,[71.36,8.6],[75.56,19.24],[76.8,19.24],[72.64,8.6]);
 poly('#f8f9fa',[56.8,8.6],[60.12,8.6],[62.29,10.04],[73.19,19.24],[71,19.6],[56.8,10]);
 center(70.03,13.92,()=>{cx.rotate(h*.68);anaMark(cx,9.18,2.69,'#ffffff')});
}

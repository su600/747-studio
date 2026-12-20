// N6067E, 2011. Hand-fitted to airport-data AC585062, AC584168,
// AC628238 and AC628241. No photographic pixels are used by the model.
const sunriseRed='#f57417',sunriseBelly='#b71712';
function boeingMark(c,w,h){
 c.save();c.scale(w/500,h/100);c.translate(-250,-50);c.strokeStyle=c.fillStyle='white';
 c.beginPath();c.ellipse(49,50,29,44,.22,0,2*PI);c.lineWidth=5;c.stroke();
 c.beginPath();c.moveTo(7,82);c.quadraticCurveTo(27,39,107,19);c.quadraticCurveTo(57,38,38,61);c.lineTo(111,74);c.lineTo(34,68);c.closePath();c.fill();
 c.transform(1,0,-.27,1,12,0);c.font='900 72px Arial';c.textAlign='left';c.textBaseline='middle';c.lineWidth=4;c.strokeText('BOEING',117,50,374);c.fillText('BOEING',117,50,374);c.restore();
}
function boeingIcon(){const c=document.createElement('canvas');c.width=160;c.height=96;const p=c.getContext('2d');p.fillStyle='#bf2519';p.fillRect(0,0,160,96);p.translate(80,48);boeingMark(p,150,36);return c.toDataURL()}
function sunriseBody(h,{cx:c,center,text}){
 // The upper red edge crests between decks, drops below the main windows
 // near the wing and lifts again behind door 4.
 function wave(d){c.moveTo(-1,5.46+d);c.bezierCurveTo(6,7.58+d,12,7.82+d,23,6.22+d);c.bezierCurveTo(36,4.51+d,53,6.51+d,61,7.30+d);c.bezierCurveTo(67,7.95+d,71,8.92+d,76,8.35+d)}
 function fill(d,col){c.beginPath();wave(d);c.lineTo(76,0);c.lineTo(-1,0);c.closePath();c.fillStyle=col;c.fill()}
 fill(.34,'#e0e1e3');fill(.16,'#babdc6');
 const red=c.createLinearGradient(0,2.3,0,8.4);red.addColorStop(0,sunriseBelly);red.addColorStop(.46,'#ce1d16');red.addColorStop(1,'#ed4123');fill(0,red);
 // Narrow silver lines above the sweep follow the curvature of the hump.
 for(let j=1;j<10;j++){c.beginPath();c.moveTo(8,7.30);c.bezierCurveTo(24,7.32+.04*j,36,4.82+.32*j,59,7.1+.045*j);c.strokeStyle='#bac0ca';c.lineWidth=.025;c.stroke()}
 const gold=c.createLinearGradient(0,4.72,0,5.55);gold.addColorStop(0,'rgba(255,184,86,0)');gold.addColorStop(1,'#ffbf68');
 c.save();for(let j=0;j<12;j++){
  const k=j*.217;c.beginPath();c.moveTo(25+j*.84,5.68-k*.31);c.bezierCurveTo(38,5.18-k*.32,47,5.83-k,60.4,7.06-k);c.bezierCurveTo(49,5.47-k,38,5.18-k*.32,25+j*.84,5.68-k*.31);c.fillStyle=gold;c.globalAlpha=.98-j*.052;c.fill();
 }c.restore();
 // Orange saddle, curved silver band ahead of the stabiliser and pale tip.
 c.beginPath();c.moveTo(54,7.1);c.bezierCurveTo(61,7.8,62,9.6,65,10);c.lineTo(72,9.4);c.quadraticCurveTo(66,9.8,62,7.94);c.closePath();c.fillStyle='#fa8619';c.fill();
 c.beginPath();c.moveTo(64.7,9.8);c.bezierCurveTo(61.4,8.6,61.1,5.9,62.3,3.1);c.lineTo(65.9,3.1);c.bezierCurveTo(63.4,6.1,64.4,8.7,68.0,9.6);c.closePath();c.fillStyle='#cbd0d8';c.fill();
 c.beginPath();c.moveTo(69,9.8);c.quadraticCurveTo(73,8.25,73.64,5.4);c.lineTo(77,5.4);c.lineTo(77,10);c.fillStyle='#eeeef1';c.fill();
 center(14.36,5.08,()=>boeingMark(c,7.45,1.18));text('747-8',5.9,5.05,.97,.19,'white','italic bold 120px Arial');
 text('I N T E R C O N T I N E N T A L',52.1,5.16,8.65,.32,'white','bold 120px Arial');text('N6067E',58.68,5.21,2.16,.32,'white');
}
function sunriseFin(h,{cx:c,center}){
 const g=c.createLinearGradient(63,9,76,18);g.addColorStop(0,'#ff9b1e');g.addColorStop(1,'#f96b0a');c.fillStyle=g;c.fillRect(55,8,25,13);
 function band(d,w,col){c.beginPath();c.moveTo(57,8.75+d);c.bezierCurveTo(65,8.68+d,68,18.5+d,73.5,15.95+d);c.bezierCurveTo(77,14.31+d,72.68,8.31+d,65.82,11.14+d);c.quadraticCurveTo(64,12+d,63.7,14+d);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 band(-.39,1.18,'#bec3ca');c.beginPath();c.moveTo(59,8.94);c.bezierCurveTo(65,8.84,67,12.3,74,9.15);c.lineWidth=1.1;c.strokeStyle='#dbdee4';c.stroke();
 c.beginPath();c.moveTo(60,9.2);c.lineTo(72.9,19.85);c.lineWidth=.76;c.strokeStyle='#f6f7fa';c.stroke();
 center(70.73,14.39,()=>{
  c.rotate(h*.739);c.scale(.035,.033);c.transform(1,0,-.23,1,0,0);c.translate(-144,-46);c.fillStyle='#fff';
  function shape(coords){c.beginPath();for(const [x,y] of coords)c.lineTo(x,y);c.closePath();c.fill()}
  for(const x of [0,194])shape([[x,0],[x+94,0],[x+94,21],[x+47,93],[x+10,93],[x+61,24],[x,24]]);
  c.beginPath();c.moveTo(95,54);for(const [x,y] of [[147,0],[183,0],[183,51],[193,51],[193,73],[183,73],[183,93],[151,93],[151,73],[95,73]])c.lineTo(x,y);c.closePath();c.moveTo(125,51);c.lineTo(151,51);c.lineTo(151,23);c.closePath();c.fill('evenodd');
 });
}

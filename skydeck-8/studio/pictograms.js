// Original inline symbols: no icon font, external files or network requests.
const studioIcons=(()=>{
 const shapes={
 zoom:['inherit','<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>'],
 gear:['#a3d9fa','<path d="M7 3h10m-5 0v10m-5 2v-3h10v3"/><circle cx="7" cy="18" r="3.5"/><circle cx="17" cy="18" r="3.5"/>'],
 flaps:['#ffda92','<path d="M2 9q3-5 12-1v4H5q-4 0-3-3Zm14 0 6 5-2 3-5-5M9 15v6m-3-3 3 3 3-3"/>'],
 spoilers:['#c5caff','<path d="M2 15q2-5 10-3l10 4H4Z M10 12l6-8 3 2-5 7"/>'],
 reverse:['#ffa786','<path d="M4 6h9l4 3v6l-4 3H4q-4-6 0-12Zm3 0v12m9-6h6m-3-3-3 3 3 3"/>'],
 thrust:['#94e3eb','<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M12 10Q7 6 11 3M14 12q4-5 7-1m-9 3q5 4 1 7m-3-9q-4 5-7 1"/>'],
 doors:['#ffd99d','<rect x="5" y="2" width="14" height="20" rx="3"/><rect x="10" y="5" width="4" height="5" rx="2"/><path d="M8 15h4"/>'],
 upper:['#b8caff','<path d="M6 21H3V3h13v7m0 11v-8m-4 4 4-4 4 4M7 7h4"/>'],
 cargo:['#f6c88e','<path d="m2 7 10-5 10 5v10l-10 5-10-5Zm0 0 10 5 10-5m-10 5v10M7 5l10 5"/>'],
 wiper:['#a9d8ff','<path d="M2 6q10-5 20 0l-3 12H5ZM12 21l5-10m-4-2 8 4M6 8l-1 2m5-3L9 9"/>'],
 sun:['#ffcf60','<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>'],
 dawn:['#ffc27a','<path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v6m-3-3 3-3 3 3M3 9l2 2m16-2-2 2"/>'],
 dusk:['#ff9979','<path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v6M9 5l3 3 3-3M3 9l2 2m16-2-2 2"/>'],
 moon:['#b9cbff','<path d="M10 3A9 9 0 1 0 21 14 8 8 0 0 1 10 3Z" fill="currentColor"/><path d="M18 2v6m-3-3h6"/>'],
 spin:['#82d9ff','<path d="M5 12C1 13 0 17 5 19s13 2 16-1c2-2 1-5-2-6M5 15v4H1"/><path d="M12 3v13m-6-6 6-3 6 3m-9 5 3-1 3 1"/>'],
 clean:['#b4e5ee','<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><path d="m12 7 1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5Z" fill="currentColor"/>'],
 shot:['#ffa98f','<path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/><path d="M19 10h.2"/>'],
 dataToggle:['#ffe094','<path d="m2 16 14-14 6 6-14 14Z"/><path d="m6 12 3 3m0-6 2 2m1-5 3 3"/>'],
 info:['#c7bcff','<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9h3m-3 4h3m8-4h3m-3 4h3"/>'],
 ops:['#ffb78c','<path d="M3 6h10M3 11h7M3 16h7"/><circle cx="16" cy="14" r="7"/><path d="m15 11 4 3-4 3Z" fill="currentColor"/>'],
 places:['#a9e7cf','<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2" fill="#ffcf60" stroke="none"/><path d="m3 18 5-5 3 3 5-7 6 8"/>'],
 studio:['#ffdf9c','<path d="m6 3 8 3-4 7-7-5Z" fill="currentColor"/><path d="M7 11v10M3 21l4-5 4 5M16 6l5 1m-7 3 6 4m-8 0 3 5"/>'],
 runway:['#cee0f6','<path d="M3 21 9 3h6l6 18ZM12 6v2m0 4v2m0 4v2"/>'],
 clouds:['#e2f5ff','<path d="M6 19a4 4 0 0 1-1-8 7 7 0 0 1 14-1 4.6 4.6 0 0 1-1 9Z" fill="currentColor"/>'],
 sea:['#81ceff','<path d="M2 9q2-3 5 0t5 0 5 0 5 0M2 14q2-3 5 0t5 0 5 0 5 0M2 19q2-3 5 0t5 0 5 0 5 0"/>'],
 mountain:['#cdd9ff','<path d="m1 20 8-16 6 11 3-6 5 11Zm5-10 3 2 3-2"/>'],
 river:['#96e0aa','<path d="M2 10 7 3l5 7m-2-3 6-4 6 7M3 21h18"/><path stroke="#8cdafa" d="M13 10q-7 2 0 4t-3 7"/>']
 };
 function icon(name){const [color,body]=shapes[name];return `<svg class="pic" aria-hidden="true" viewBox="0 0 24 24" style="color:${color}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`}
 const scenes=['studio','runway','clouds','sea','mountain','river'];
 function place(i,title){document.querySelector('#places').innerHTML=icon('places')+`<span>场景 · ${title}</span>`}
 const times=['日出','上午','正午','金色日落','蓝调时刻'],symbols=['dawn','morning','sun','dusk','moon'];
 shapes.morning=['#ffdb85','<circle cx="10" cy="10" r="4" fill="currentColor"/><path d="M10 2v2M2 10h2m12 0h2M4 4l1 1m10 0 1-1"/><path fill="#e2f5ff" stroke="#e2f5ff" d="M8 21a3 3 0 0 1 0-6 5 5 0 0 1 9.6-1 3.5 3.5 0 1 1 .4 7Z"/>'];
 document.querySelector('#timeChoices').innerHTML=times.map((t,i)=>`<button type="button" data-time="${i}">${icon(symbols[i])}${t}</button>`).join('');
 function time(i){const e=document.querySelector('#time');document.querySelector('#clockFace').innerHTML=icon(symbols[i])+`<span>${['日出','上午','正午','日落','蓝调'][i]}</span>`;e.title='摄影时段 · '+times[i];e.setAttribute('aria-label',e.title);document.querySelectorAll('[data-time]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
 for(const id of ['spin','clean','shot','dataToggle','info','ops'])document.getElementById(id).insertAdjacentHTML('afterbegin',icon(id));
 // Silhouettes share a 36 x 26 frame. Separate front and rear details
 // distinguish the cockpit and four engines from the tail fin and stabiliser.
 function view(i){
  const top='M18 1Q20 2 20 7V10L34 16V18L20 15 19.5 21 24 23V25L18 24 12 25V23L16.5 21 16 15 2 18V16L16 10V7Q16 2 18 1Z';
  const wings='<path d="M1 10 15 13H21L35 10V12L21 16H15L1 12Z"/>';
  const art=[`<path transform="translate(18 13) rotate(-48) scale(.83 1.18) translate(-18 -13)" d="${top}"/>`,
   wings+'<ellipse cx="18" cy="13" rx="5" ry="7"/><path fill="#273847" d="M14.5 10Q18 8.5 21.5 10V12Q18 11 14.5 12Z"/>'+[5,10,26,31].map(x=>`<circle cx="${x}" cy="16" r="2"/>`).join(''),
   '<path d="M1 15Q2 13 5 12L8 10H14L17 12H27L32 5H35L33 15 23 17H5Q1 17 1 15ZM14 18H21V21H14Z"/><path d="M14 14 25 20H29L21 14Z"/>',
   `<path d="${top}"/>`,wings+'<path d="M16 14 17 1H19L20 14 29 10V12L21 16Q21 21 18 21T15 16L7 12V10Z"/><circle cx="18" cy="16" r="1.6" fill="#273847"/>'
  ];return `<svg aria-hidden="true" viewBox="0 0 36 26" fill="currentColor">${art[i]}</svg>`;
 }
 place(0,'影棚');time(2);return {time,place,view,part:icon,scene:i=>icon(scenes[i])};
})();

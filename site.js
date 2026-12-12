'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const root=document.documentElement;
const header=$('header'), menu=$('#menu'), links=all('nav a');
const hero=$('#top'), image=$('.hero-image img'), intro=$('.intro');
const path=$('.path'), coach=$('#coach'), copy=$('.coach-copy'), plate=$('#plate');
const options=$('#training'), optionText=$('.options'), contact=$('#contact'), closing=$('.contact-image img');
const motion=matchMedia('(prefers-reduced-motion:no-preference)');
const portrait=matchMedia('(max-aspect-ratio:1/1)');
const mouse=matchMedia('(pointer:fine)');
const play=$('#play'), control=$('#tour');
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(from,to,t)=>from+(to-from)*t;
function smooth(a,b,v){
  const x=clamp((v-a)/(b-a));
  return x*x*(3-2*x);
}
let pinned=false, engine, renderPlate, tour=null, travel=null, frame;
let geometry={}, lastActive='', lastDraw=-1, lastY=-1;
let pointer=0, tilt=0;
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  header.classList.toggle('open',open);
}
menu.onclick=()=>setMenu(!header.classList.contains('open'));
document.addEventListener('pointerdown',e=>{if(!header.contains(e.target)) setMenu(false)});
header.addEventListener('focusout',e=>{if(e.relatedTarget && !header.contains(e.relatedTarget))setMenu(false)});
matchMedia('(max-width:850px)').onchange=()=>setMenu(false);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && header.classList.contains('open')){
    setMenu(false);
    menu.focus();
  }else if(e.key==='Escape' && tour) toggleTour();
  else if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' '].includes(e.key) && !e.target.closest('button,summary')) stop();
});

// Native scrolling everywhere except for the short shared stage. Its first
// frame holds the coach, and its last frame releases the ordinary options list.
function measure(){
  const viewport=window.visualViewport;
  const visible=viewport?.scale===1?Math.max(innerHeight,viewport.height):innerHeight;
  path.style.setProperty('--visible-height',Math.ceil(visible)+'px');
  const w=root.clientWidth, h=coach.offsetHeight;
  const tall=portrait.matches;
  const start=path.offsetTop;
  const distance=pinned?path.offsetHeight-h:0;
  const excess=pinned?Math.max(0,options.offsetHeight-h):0;
  path.style.setProperty('--extra',excess+'px');
  const cap=header.offsetHeight;
  const open=copy.offsetTop-Math.min(cap,80);
  geometry={w,h,start,distance,tall,
    coach:start,top:0,
    training:pinned?start+distance:options.getBoundingClientRect().top+scrollY,
    contact:contact.offsetTop,
    end:Math.max(0,root.scrollHeight-innerHeight),
    px:w*(tall?.5:.276),py:tall?copy.offsetTop-open/2:h*.51,
    radius:tall?Math.min(w*.39,Math.max(52,open*.43)):Math.min(w*.215,h*.36)
  };
  lastY=-1;
  requestDraw();
}
function configure(){
  stop();
  engine?.destroy();
  engine=null;
  root.classList.toggle('motion',motion.matches);
  // Let the copy take its natural height if a small viewport or large text
  // leaves too little room to pin the plate above it.
  root.classList.remove('pinned');
  const room=innerHeight-copy.offsetHeight;
  pinned=motion.matches && !!window.createPlate && room>(portrait.matches?190:98);
  root.classList.toggle('pinned',pinned);
  if(motion.matches && mouse.matches && window.Lenis) engine=new Lenis({lerp:.105,smoothWheel:true});
  copy.removeAttribute('style');
  coach.removeAttribute('style');
  image.removeAttribute('style');
  closing.removeAttribute('style');
  intro.removeAttribute('style');
  options.inert=coach.inert=false;
  measure();
}

function drawPlate(t,entry,time){
  if(!window.createPlate) return;
  renderPlate ??= window.createPlate(plate);
  const {w,h,px,py,radius,tall}=geometry;
  const ease=smooth(.11,.53,t), zoom=smooth(.2,.97,t);
  const sway=motion.matches?Math.sin(time*.00078):0;
  const rest=(1-ease)*entry;
  const x=mix(px+(1-entry)*w*.15,w*.5,ease);
  const y=mix(py+(1-entry)*h*.19,h*.5,ease)+sway*rest*3;
  const r=Math.exp(mix(Math.log(radius),Math.log(Math.hypot(w,h)/.276),zoom));
  const yaw=(mix(1.14,.38,entry)+(.055*sway+.2*tilt)*entry)*(1-ease);
  const pitch=mix(-.18,.12,entry)*(1-ease);
  const roll=mix(-1.42,-.16,entry)+.065*sway*rest+.94*zoom;
  renderPlate({x,y,radius:r,yaw,pitch,roll});
  // Keep the next section visible only through the metal bore until
  // the outer lip has moved beyond every edge of the viewport.
  if(pinned){
    const reveal=smooth(.29,.47,t);
    coach.style.setProperty('--back',1-reveal);
    coach.style.setProperty('--aperture',r*.21+'px');
    coach.style.setProperty('--x',x+'px');
    coach.style.setProperty('--y',y+'px');
    const leave=smooth(.105,tall?.35:.41,t);
    copy.style.opacity=entry*(1-leave);
    copy.style.transform='translate3d('+(tall?0:leave*5)+'vw,'+((1-entry)*36-leave*30)+'px,0)';
  }
}
function render(time,force){
  const {start,distance,h,training,contact:contactAt}=geometry;
  const y=scrollY;
  const t=pinned?clamp((y-start)/distance):0;
  const focus=y+innerHeight*.33;
  const active=focus>=contactAt?'contact':focus>=training?'training':focus>=start?'coach':'top';
  if(active!==lastActive){
    links.forEach(a=>{
      if(a.hash==='#'+active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    lastActive=active;
  }
  header.classList.toggle('scrolled',y>44);
  if(force && motion.matches){
    const progress=clamp(y/start);
    image.style.transform='translateY('+(progress*12)+'%) scale('+(1+.064*progress)+')';
    intro.style.transform='translateY('+(-progress*55)+'px)';
    intro.style.opacity=1-smooth(.13,.75,progress);
    const approach=clamp((contactAt-y)/innerHeight);
    closing.style.transform='scale('+(1+approach*.12)+')';
  }
  const past=pinned && t>=.97;
  if(force && pinned)options.style.setProperty('--spread',(1-smooth(.61,.96,t)).toFixed(5));
  coach.inert=pinned && t>.4;
  options.inert=pinned && t<.87;
  optionText.style.visibility=pinned && t<.61?'hidden':'visible';
  coach.style.visibility=past?'hidden':'visible';
  if(!past && y+innerHeight>=start-45 && y<=start+h+distance){
    const entry=pinned?smooth(-.91,-.02,(y-start)/innerHeight):1;
    tilt+=(pointer-tilt)*.1;
    if(force || (motion.matches && time-lastDraw>32)){
      drawPlate(t,entry,time);
      lastDraw=time;
    }
  }
}

// Anchor navigation and the optional guided tour follow the same vertical
// route. Ordinary wheel and touch input take control without snapping.
function scrollAt(y){
  if(engine) engine.scrollTo(y,{immediate:true});
  else window.scrollTo(0,y);
}
function stop(){
  travel=tour=null;
  control.hidden=true;
  document.body.classList.remove('running');
  play.lastChild.nodeValue='Play story';
}
function go(id,instant=false){
  const dest=document.getElementById(id);
  if(!dest || !(id in geometry)) return;
  stop();
  setMenu(false);
  const target=Math.min(geometry[id],geometry.end);
  if(instant || !motion.matches || Math.abs(target-scrollY)<3){
    scrollAt(target);
    dest.focus({preventScroll:true});
  }else{
    travel={from:scrollY,to:target,start:performance.now(),dest,duration:Math.min(2100,740+420*Math.abs(target-scrollY)/innerHeight)};
    requestDraw();
  }
}
all('a[href^="#"]').forEach(a=>a.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  if(location.hash!==a.hash) history.pushState(null,'',a.hash);
  go(a.hash.slice(1));
});
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'top'));
function toggleTour(){
  travel=null;
  if(!tour) tour={at:0,paused:false,from:scrollY};
  else tour.paused=!tour.paused;
  tour.last=performance.now();
  control.hidden=false;
  document.body.classList.toggle('running',!tour.paused);
  play.lastChild.nodeValue=control.querySelector('span').textContent=tour.paused?'Resume story':'Pause story';
  requestDraw();
}
play.onclick=control.onclick=toggleTour;
function advance(time){
  if(travel){
    const a=clamp((time-travel.start)/travel.duration);
    scrollAt(mix(travel.from,travel.to,smooth(0,1,a)));
    if(a===1){
      const dest=travel.dest;
      travel=null;
      render(time,true);
      dest.focus({preventScroll:true});
    }
  }else if(tour){
    if(tour.paused) return;
    tour.at+=clamp((time-tour.last)/100)*.1;
    tour.last=time;
    const {start,distance,training,contact:target,end}=geometry;
    const stops=[[0,tour.from],[2,0],[4.6,start],[9,start+.085*distance],[12.6,training],[17.5,target-innerHeight],[20.7,end]];
    let i=1;
    while(i<stops.length-1 && stops[i][0]<tour.at)i++;
    const [a,from]=stops[i-1], [b,to]=stops[i];
    scrollAt(mix(from,to,smooth(a,b,tour.at)));
    if(tour.at>=20.7)stop();
  }else engine?.raf(time);
}
function tick(time){
  frame=0;
  advance(time);
  const y=scrollY;
  render(time,y!==lastY);
  lastY=y;
  const visible=y+innerHeight>geometry.start && y<geometry.training+geometry.h;
  if(engine || travel || (tour && !tour.paused) || (visible && motion.matches))requestDraw();
}
function requestDraw(){
  if(!frame && !document.hidden)frame=requestAnimationFrame(tick);
}
for(const event of ['touchstart','pointerdown','wheel']){
  window.addEventListener(event,e=>{
    if((tour||travel) && !e.target.closest?.('#play,#tour'))stop();
  },{passive:true});
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && tour && !tour.paused)toggleTour();
  if(document.hidden){cancelAnimationFrame(frame);frame=0}
  else requestDraw();
});
window.addEventListener('pointermove',e=>{
  if(mouse.matches)pointer=e.clientX/innerWidth-.5;
},{passive:true});
window.addEventListener('scroll',requestDraw,{passive:true});

// Only a deliberate selection adds the setting to a WhatsApp draft.
const wa=$('#whatsapp'), generic=wa.href;
const settings=all('details');
function disclose(row,open){
  const pane=row.querySelector('div');
  const from=row.open?pane.offsetHeight:0;
  pane.getAnimations().forEach(animation=>animation.cancel());
  row.open=true;
  row.classList.toggle('closing',!open);
  function finish(){
    row.open=open;
    row.classList.remove('closing');
    measure();
  }
  if(!motion.matches)return finish();
  pane.animate([{height:from+'px',opacity:open?.15:1},{height:(open?pane.scrollHeight:0)+'px',opacity:open?1:0}],
    {duration:340,easing:'cubic-bezier(.2,.75,.15,1)'}).onfinish=finish;
}
settings.forEach(row=>{
  const summary=row.querySelector('summary');
  summary.onclick=e=>{
    e.preventDefault();
    const expand=!row.open||row.classList.contains('closing');
    for(const item of settings){
      if(item===row)disclose(item,expand);
      else if(item.open && !item.classList.contains('closing'))disclose(item,false);
    }
    wa.href=expand?generic.split('?')[0]+'?text='+encodeURIComponent('Hi Elite Kinetics, I’m interested in '+summary.textContent.toLowerCase()+' with Epshiba. Could you tell me more?'):generic;
  };
});
let oldWidth=innerWidth, resizeFrame;
function resize(){
  if(resizeFrame)return;
  resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0;
    if(oldWidth!==innerWidth){oldWidth=innerWidth;configure()}
    else measure();
  });
}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
new ResizeObserver(resize).observe($('.stage'));
motion.onchange=mouse.onchange=portrait.onchange=configure;
configure();
document.fonts.ready.then(()=>{
  configure();
  if(location.hash)go(location.hash.slice(1),true);
  if(window.createPlate){
    const prepare=()=>{renderPlate??=window.createPlate(plate)};
    if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:1200});
    else setTimeout(prepare,600);
  }
});

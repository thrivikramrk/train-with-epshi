'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const chapters = all('section');
const copies = all('.copy');
const links = all('nav a');
const steps = all('li');
const header = $('header'), menu = $('#menu');
const next = $('#next'), counter = $('.rail b');
const play=$('#play'), pause=$('#tour');
let tour=null, lastY=scrollY, direction=1;
// Seconds and camera coordinates. The long shallow segments leave space to read.
const cues=[[0,0],[2.5,.025],[5.9,.82],[12,1.075],[15.7,1.97],[22.2,2.11],[26.5,3],[33,3.085],[37.2,4]];
function showPlayback(){
  const active=!!tour && !tour.paused;
  document.body.classList.toggle('running',active);
  document.body.classList.toggle('touring',!!tour);
  play.querySelector('span').textContent=active?'Pause story':tour?'Resume story':'Play story';
  pause.querySelector('span').textContent=active?'Pause story':'Resume story';
}
function toggleTour(){
  clearTimeout(settle);
  playing=null;
  if(!tour){
    const t=clamp(scrollY/length)*4;
    tour={seconds:Math.min(3,t*6),paused:false};
    if(engine) engine.scrollTo(scrollY,{immediate:true});
  }else tour.paused=!tour.paused;
  tour.last=performance.now();
  showPlayback();
  wake();
}
function stopTour(){
  if(!tour) return;
  tour=null;
  showPlayback();
}
play.onclick=pause.onclick=toggleTour;
function playFrame(time){
  if(tour.paused) return;
  tour.seconds+=Math.max(0,Math.min(100,time-tour.last))/1000;
  tour.last=time;
  let index=1;
  while(index<cues.length-1 && cues[index][0]<tour.seconds) index++;
  const [a,start]=cues[index-1], [b,finish]=cues[index];
  const t=mix(start,finish,smooth(a,b,tour.seconds));
  moveToFrame(t*length/4);
  if(t>=4) stopTour();
}
function moveToFrame(y){
  if(engine) engine.scrollTo(y,{immediate:true});
  else window.scrollTo(0,y);
}
const hero = $('#top .photo'), end = $('#contact .photo');
const reel = $('#reel'), shots = all('.shot'), run = $('#process .photo');
const plate = $('#plate');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const portrait = matchMedia('(max-aspect-ratio:11/10)');
const phone = matchMedia('(max-width:820px)');
const fine = matchMedia('(pointer:fine)');
const liveQuery = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:525px) and (min-width:315px), (prefers-reduced-motion:no-preference) and (min-height:350px) and (min-width:640px)');
const clamp = v => Math.max(0, Math.min(1,v));
const mix = (a,b,u) => a + (b-a)*u;
function smooth(a,b,p) {
  const t = clamp((p-a)/(b-a));
  return t*t*(3-2*t);
}
function layer(el,visible) {
  const state = visible ? 'visible' : 'hidden';
  if (el.style.visibility !== state) el.style.visibility = state;
}
let live, width, height, tall, length, chapter=-1, chosen=0;
let playing, paintNeeded=true, engine, settle, timeline=0, frameId;
let pointerX=0, pointerY=0, dx=0, dy=0, plateY=0, plateSize=0;
let renderPlate;
const track = chapters.map((scene,i) => {
  const bar = document.createElement('button');
  bar.setAttribute('aria-label','Go to ' + scene.querySelector('h1,h2').textContent);
  bar.addEventListener('click',()=>go(i));
  $('.tracks').append(bar);
  return bar;
});

function toggle(open){
  header.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.onclick = () => toggle(!header.classList.contains('open'));
document.addEventListener('pointerdown',e=>{
  if(!header.contains(e.target)) toggle(false);
});
header.addEventListener('focusout',e=>{
  if(e.relatedTarget && !header.contains(e.relatedTarget)) toggle(false);
});
phone.onchange = () => toggle(false);
document.addEventListener('keydown',e=>{
  if(tour && (e.key==='Escape' || (e.key===' ' && e.target===document.body))){
    e.preventDefault();
    toggleTour();
    return;
  }
  if(['ArrowUp','ArrowDown','Home','End',' '].includes(e.key) && e.target===document.body) interrupt();
  if(e.key==='Escape' && header.classList.contains('open')){
    toggle(false);
    menu.focus();
  }
  if(!live || e.altKey || e.metaKey || e.ctrlKey || header.classList.contains('open')) return;
  if(['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){
    e.preventDefault();
    const forward = ['ArrowRight','PageDown'].includes(e.key);
    go(Math.max(0,Math.min(4,(playing?.index ?? chapter)+(forward?1:-1))));
  }
});
function updateChapter(index){
  if(index===chapter) return;
  chapter=index;
  chapters.forEach((s,i)=>s.inert=live && index!==i);
  links.forEach(a=>{
    if(a.hash==='#'+chapters[index].id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  counter.textContent='0'+(index+1);
  next.href='#'+chapters[(index+1)%5].id;
  next.querySelector('span').textContent=['Scroll to begin','Training options','First session','Get in touch','Back to top'][index];
}
function hashIndex(){
  return chapters.findIndex(el=>'#'+el.id===location.hash);
}
function finishMove(i,focus){
  playing=null;
  if(focus){
    updateChapter(i);
    chapters[i].focus({preventScroll:true});
  }
}
function go(i, record=true, focus=true){
  if(i<0 || i>=chapters.length) return;
  stopTour();
  toggle(false);
  clearTimeout(settle);
  if(record && hashIndex()!==i) history.pushState(null,'','#'+chapters[i].id);
  if(!live){
    chapters[i].scrollIntoView({behavior:'instant'});
    finishMove(i,focus);
    return;
  }
  const y=length*i/4;
  const delta=Math.abs(scrollY-y)/(length/4);
  if(delta<.002){
    finishMove(i,focus);
    return;
  }
  if(engine) engine.scrollTo(scrollY,{immediate:true});
  playing={index:i,from:scrollY,to:y,start:performance.now(),duration:Math.min(2300,550+Math.sqrt(delta)*700),focus};
  wake();
}
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  e.preventDefault();
  go(chapters.findIndex(s=>s.id===a.hash.slice(1)));
}));
all('.arrows button').forEach((button,i)=>button.onclick=()=>go(((playing?.index??chapter)+(i?1:4))%5));
window.addEventListener('popstate',()=>go(Math.max(0,hashIndex()),false));
function interrupt(e){
  if((e?.type==='pointerdown'||e?.type==='touchstart') && e.target.closest?.('#tour,#play')) return;
  const stopped=playing||tour;
  playing=null;
  stopTour();
  clearTimeout(settle);
  if(stopped && live) rest();
}
for(const name of ['wheel','touchstart','pointerdown']) window.addEventListener(name,interrupt,{passive:true});
window.addEventListener('pointermove',event=>{
  if(!live||!fine.matches) return;
  pointerX=event.clientX/width-.5;
  pointerY=event.clientY/height-.5;
  wake();
},{passive:true});

// The travel path uses chapter numbers as coordinates. Each chapter has a
// reading interval on either side of the exact navigation stop.
function copyAt(index,enter,leave,offset,side){
  const element=copies[index];
  const visible=enter>0 && leave<1;
  layer(element,visible);
  if(!visible) return;
  const arrive=1-enter;
  element.style.opacity=enter*(1-leave);
  element.style.transform='translate3d('+((arrive+leave)*side)+'vw,'+((arrive-leave)*offset)+'px,0) scale('+(1-.065*arrive+.075*leave)+')';
  const title=element.querySelector('h1,h2');
  title.style.transform='translateY('+(arrive*20-leave*32)+'px)';
  if(index>0) title.querySelector('em').style.clipPath='inset(0 '+(Math.pow(arrive,1.8)*100)+'% 0 0)';
}
function tunnel(t,clock){
  const entry=tall?smooth(.10,.65,t):smooth(.08,.78,t);
  const focus=smooth(1.05,1.52,t);
  const zoom=smooth(1.18,1.94,t);
  const atRest=entry*(1-focus);
  const sway=Math.sin(clock*.00084);
  const x=mix(width*(tall?.73:.76),width*(tall?.5:.274),entry);
  const y=mix(height*1.54,tall?plateY:height*.51,entry);
  const cx=mix(x+(dx*19)*atRest,width/2,focus);
  const cy=mix(y+(dy*15+5*sway)*atRest,height/2,focus);
  const size=plateSize;
  const reach=Math.hypot(width,height)/.277;
  // The bore remains aligned with the camera as the rim passes the viewer.
  const radius=Math.exp(mix(Math.log(size*(1+.035*sway*atRest)),Math.log(reach),zoom));
  const yaw=(mix(1.48,.38,entry)+(.055*sway+dx*.23)*entry)*(1-focus);
  const pitch=(mix(-.32,.13,entry)+dy*.18*entry)*(1-focus);
  const roll=mix(-2.43,-.16,entry)+.08*sway*atRest+zoom*1.12;
  layer(plate,t>.08 && t<1.94);
  if(t>.08 && t<1.94){
    renderPlate ??= window.createPlate(plate);
    renderPlate({x:cx,y:cy,radius,yaw,pitch,roll});
  }
  // Switch backgrounds only when the solid ring covers the outer viewport.
  if(t>1.25 && t<1.94){
    reel.style.clipPath='circle('+(radius*.24)+'px at '+cx+'px '+cy+'px)';
    reel.style.opacity=smooth(1.26,1.44,t);
  }else{
    reel.style.clipPath='none';
    reel.style.opacity=1;
  }
}
function travel(t){
  // The location expands through the plate, then becomes one frame on a
  // curved photographic strip. The final frame fills the next chapter.
  const p=smooth(2.12,2.96,t);
  const sweep=p>0 && p<1;
  reel.classList.toggle('sweep',sweep);
  const pull=Math.sin(Math.PI*p)**.77;
  if(tall) reel.style.setProperty('--open',smooth(.02,.28,p));
  const position=5*p;
  const perspective=width*1.1;
  const count=shots.length;
  const setFrame=(el,id)=>{
    const d=id-position;
    const start=id===0, last=id===count;
    const display=sweep?Math.abs(d)<2.65:(start && p===0 || last && p===1);
    if(last) layer(el,display);
    if(!sweep){
      el.style.transform='none';
      el.style.opacity='';
      return;
    }
    const peak=1-smooth(0,1,Math.abs(d));
    const scale=1-.57*pull;
    const alpha=(1-smooth(1.6,2.65,Math.abs(d)))*(start||last?1:smooth(0,.31,pull));
    const z=1/scale-1;
    const angle=-Math.max(-1,Math.min(1,d))*(tall?24:31)*pull;
    const x=d*width*(1.045+pull*.14);
    const y=height*pull*(.096*d*d-.04);
    el.style.opacity=display?alpha:0;
    el.style.transform='perspective('+perspective+'px) translate3d('+x+'px,'+y+'px,'+(-perspective*(z+.17*pull*(1-peak)))+'px) rotateY('+angle+'deg) rotateZ('+(-4.8*pull)+'deg)';
  };
  if(t<2.96) run.style.transformOrigin='center';
  if(t<3.05){
    shots.forEach((item,i)=>setFrame(item,(i-chosen+count)%count));
    setFrame(run,5);
  }
}

// Position the runner's sun and the mountain sun in the same place before
// the light changes. Account for object-fit cropping on narrow devices.
function sunFrame(el,srcX,srcY,cropX,cropY,imgH,zoom,a,tx,ty){
  const h=height*imgH, ratio=1672/941;
  const w0=Math.max(width,h*ratio), h0=w0/ratio;
  const x=srcX*w0+(width-w0)*cropX;
  const y=srcY*h0+(h-h0)*cropY;
  const size=1+(zoom-1)*a;
  el.style.transformOrigin=x+'px '+y+'px';
  el.style.transform='translate3d('+((tx-x)*a)+'px,'+((ty-y)*a)+'px,0) scale('+size+')';
}
function sunrise(t){
  const u=smooth(3.12,3.94,t);
  const toSun=smooth(0,.55,u), away=1-smooth(.45,1,u);
  const x=.47*width, y=height*(tall?.37:.48);
  if(t>=2.96){
    layer(run,t<3.67);
    sunFrame(run,.694,.66,tall?.73:.55,tall?.22:.30,tall?(height<=730?.51:.62):1,2.32,toSun,x,y);
  }
  layer(end,t>3.37);
  end.style.opacity=smooth(.34,.64,u);
  if(t>3.37) sunFrame(end,.363,.418,tall?.22:.43,tall?.2:.4,tall?.70:1,2.1,away,x,y);
}

function render(t,time){
  layer(hero,t<.76);
  if(t<.76){
    const leave=smooth(0,.76,t);
    hero.style.opacity=1-smooth(.08,.76,t);
    hero.style.transformOrigin='68% 39%';
    hero.style.transform='translate3d('+(-leave*width*.18+dx*9)+'px,'+(-leave*height*.25+dy*7)+'px,0) scale('+(1.022+leave*.9)+')';
  }
  layer(reel,t>1.25 && t<2.96);
  tunnel(t,time);
  if(t>1.25 && t<3.05) travel(t);
  else if(t<=1.25) layer(run,false);
  sunrise(t);
  copyAt(0,1,smooth(.025,.405,t),100,-12);
  copyAt(1,smooth(tall?.52:.35,.79,t),smooth(1.12,tall?1.32:1.43,t),76,tall?0:19);
  copyAt(2,smooth(1.74,1.95,t),smooth(2.12,2.33,t),105,-15);
  copyAt(3,smooth(2.8,2.99,t),smooth(3.09,3.4,t),80,-15);
  copyAt(4,smooth(3.59,3.95,t),0,60,tall?0:13);
  if(t>2.71 && t<3.45) steps.forEach((el,i)=>{
    const a=smooth(2.74+i*.046,2.95+i*.038,t);
    el.style.opacity=a;
    el.style.transform='translateY('+((1-a)*44)+'px)';
  });
  updateChapter(Math.round(t));
  track.forEach((bar,i)=>bar.style.setProperty('--fill',clamp(t+1-i)));
}

// A continuous, depth-projected dust field catches the light between scenes.
const atmosphere=$('#light');
const ctx=atmosphere.getContext('2d');
const dust=Array.from({length:260},()=>({
  x:Math.random()-.5,y:Math.random()-.5,z:Math.random(),r:.16+Math.random()**3*1.25,phase:Math.random()*6.28
}));
function light(t,time){
  const w=atmosphere.width,h=atmosphere.height,unit=w/width;
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const inFlight=Math.sin(Math.PI*t)**4;
  const passage=smooth(.15,.81,t)-smooth(1.11,1.79,t);
  const a=Math.sin(Math.PI*smooth(3.14,3.91,t))**8;
  const flare=(x,y,r,amount)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffe3af');
    g.addColorStop(.12,'#ffad55be');
    g.addColorStop(.35,'#f170394b');
    g.addColorStop(1,'#db3d0d00');
    ctx.globalAlpha=amount;
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  };
  if(t<.6){
    const intensity=(.09+.036*Math.sin(time*.0016))*(1-smooth(.02,.55,t));
    flare((tall?.90:.77)*w+dx*18,h*.16+dy*12,.43*w,intensity);
  }
  if(a>.001) flare(w*.47,h*(tall?.37:.48),Math.hypot(w,h)*.84,a*.87);
  if(passage>.001) flare(w*(tall?.75:.39),h*(tall?.16:.23),Math.min(w,h)*.56,.27*passage);
  if(t>2.11 && t<2.96) flare(w*(1-smooth(2.12,2.96,t)),.54*h,.66*w,.27*inFlight);
  ctx.fillStyle='#ffd190';
  const camera=t*1.75+smooth(1.15,1.91,t)*1.8+time*.000019;
  const sweep=smooth(2.12,2.96,t);
  const ox=mix(.61,.31,passage),oy=tall?.32:.48;
  const count=tall?140:dust.length;
  for(let i=0;i<count;i++){
    const d=dust[i];
    const z=(d.z+100-camera%1)%1;
    const projection=.8/(z+.09);
    const nx=d.x-.83*sweep+.018*Math.cos(d.phase+time*.00026);
    const px=nx-Math.round(nx);
    const py=d.y+.019*Math.sin(d.phase+time*.00054);
    const x=(ox+px*projection+dx*.03)*w;
    const y=(oy+py*projection+dy*.03)*h;
    if(x<0||y<0||x>w||y>h) continue;
    const alpha=Math.sin(z*Math.PI)*(.45+.32*Math.sin(d.phase+time*.0012));
    ctx.globalAlpha=alpha*(.32+.54*inFlight+.12*passage);
    const r=d.r*unit*projection;
    ctx.beginPath();
    ctx.ellipse(x,y,r*(1+inFlight*2.5),r,Math.atan2(py,px),0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
}

const settings=all('details');
const whatsApp=$('#whatsapp');
const defaultMessage=whatsApp.href;
const base=defaultMessage.split('?')[0];
function disclose(row,expand){
  const panel=row.querySelector('div');
  const from=row.open?panel.offsetHeight:0;
  panel.getAnimations().forEach(a=>a.cancel());
  row.classList.toggle('closing',!expand);
  row.open=true;
  const done=()=>{row.open=expand;row.classList.remove('closing')};
  if(reduce.matches) return done();
  panel.animate([{height:from+'px',opacity:expand?0:1},{height:(expand?panel.scrollHeight:0)+'px',opacity:expand?1:0}],
    {duration:400,easing:'cubic-bezier(.19,.71,.17,1)'}).onfinish=done;
}
settings.forEach((row,index)=>{
  const summary=row.querySelector('summary');
  summary.onclick=event=>{
    event.preventDefault();
    if(chosen===index && row.open && !row.classList.contains('closing')){
      disclose(row,false);
      whatsApp.href=defaultMessage;
      return;
    }else{
      settings.forEach((r,i)=>{
        if(i===index) disclose(r,true);
        else if(r.open && !r.classList.contains('closing')) disclose(r,false);
      });
      chosen=index;
      shots.forEach((shot,i)=>shot.classList.toggle('chosen',i===chosen));
    }
    const choice=summary.textContent;
    whatsApp.href=base+'?text='+encodeURIComponent('Hi Elite Kinetics, I’d like to train with Epshiba. My preferred setting is “'+choice+'”. Could you share timings and fees?');
    wake();
  };
});

let lastPaint=-100,underTouch=false;
function wake(){
  paintNeeded=true;
  if(!frameId && !document.hidden) frameId=requestAnimationFrame(loop);
}
function loop(time){
  frameId=0;
  if(document.hidden) return;
  if(!live){
    const index=chapters.findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.5);
    updateChapter(Math.max(0,index));
    return;
  }
  if(tour) playFrame(time);
  else if(playing){
    const {from,to,start,duration,index,focus}=playing;
    const a=clamp((time-start)/duration);
    const y=mix(from,to,a*a*(3-2*a));
    moveToFrame(y);
    if(a>=1) finishMove(index,focus);
  }else engine?.raf(time);
  const t=clamp(scrollY/length)*4;
  const changed=timeline!==t || paintNeeded;
  const animating=changed||playing||engine?.isScrolling||(tour && !tour.paused);
  if(animating || time-lastPaint>=32){
    dx+=(pointerX-dx)*.1;dy+=(pointerY-dy)*.1;
    timeline=t;
    if(changed || t<1.92) render(t,time);
    light(t,time);
    lastPaint=time;
    paintNeeded=false;
  }
  frameId=requestAnimationFrame(loop);
}
function measure(){
  width=innerWidth;height=innerHeight;tall=portrait.matches;
  length=Math.max(1,document.documentElement.scrollHeight-height);
  const headerBottom=header.offsetHeight;
  const available=copies[1].offsetTop-headerBottom;
  plateY=headerBottom+available/2;
  plateSize=tall ? Math.max(40,Math.min(width*.384,available*.435)) : Math.min(width*.218,height*.37);
  if(live){
    const d=Math.min(devicePixelRatio,1.5,Math.sqrt(2000000/(width*height)));
    atmosphere.width=Math.round(width*d);
    atmosphere.height=Math.round(height*d);
  } else {
    const box=chapters[1].getBoundingClientRect();
    renderPlate ??= window.createPlate(plate);
    renderPlate({x:box.width*(tall?.5:.27),y:tall?plateY:box.height*.51,radius:plateSize,yaw:.36,roll:-.16,pitch:.13});
  }
  wake();
}
function configure(){
  const initial=chapter<0;
  const anchor=initial?hashIndex():chapter;
  interrupt();
  engine?.destroy();
  engine=null;
  live=liveQuery.matches;
  document.documentElement.classList.toggle('live',live);
  if(!live){
    [...copies,hero,run,end,plate,reel,...shots,...steps,...all('h1,h2,em')].forEach(el=>el.removeAttribute('style'));
    reel.classList.remove('sweep');
    chapters.forEach(s=>s.inert=false);
  }else if(fine.matches && window.Lenis){
    engine=new Lenis({lerp:.105,smoothWheel:true});
  }
  chapter=-1;
  measure();
  if(anchor>=0){
    if(live) window.scrollTo(0,length*anchor/4);
    else chapters[anchor].scrollIntoView({behavior:'instant'});
  }
  if(live) render(clamp(scrollY/length)*4,performance.now());
}
window.addEventListener('touchstart',()=>underTouch=true,{passive:true});
for(const event of ['touchend','touchcancel']) window.addEventListener(event,()=>{underTouch=false;rest()},{passive:true});
function rest(){
  clearTimeout(settle);
  if(!live || playing || underTouch || tour) return;
  // Complete a deliberate movement in the direction of travel. Small
  // motions inside a reading interval stay under direct scroll control.
  settle=setTimeout(()=>{
    const t=clamp(scrollY/length)*4;
    const fraction=t%1;
    const landing=direction>0?Math.ceil(t):Math.floor(t);
    if(!tour && !playing && fraction>.13 && fraction<.9) go(landing,false,false);
  },670);
}
window.addEventListener('scroll',()=>{
  if(scrollY!==lastY) direction=Math.sign(scrollY-lastY);
  lastY=scrollY;
  wake();rest();
},{passive:true});
window.addEventListener('resize',measure);
window.addEventListener('pageshow',measure);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && tour && !tour.paused) toggleTour();
  if(document.hidden){
    cancelAnimationFrame(frameId);
    frameId=0;
  }else wake();
});
document.fonts.ready.then(()=>{
  measure();
  // Generate the textures off the critical path, before they enter frame.
  const prepare=()=>{renderPlate ??= window.createPlate(plate)};
  if('requestIdleCallback' in window) requestIdleCallback(prepare,{timeout:1450});
  else setTimeout(prepare,700);
});
liveQuery.onchange=configure;
fine.onchange=configure;
configure();

'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(pointer: fine) and (min-height: 560px)');
const compact = matchMedia('(max-width: 810px)');
const header = $('header');
const menu = $('#menu');
const sections = all('section');
const trackElement = $('.steps');
const steps = all('.steps article');
const nav = all('nav a');
const bound = value => Math.max(0, Math.min(1, value));
const easeOut = value => 1 - (1 - bound(value)) ** 3;

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!header.contains(event.target)) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
compact.addEventListener('change', () => setMenu(false));

// Touch devices keep native momentum. Scale the wheel easing to match the TPD site.
let scrollEngine;
let engineFrame;
function setMotion() {
  cancelAnimationFrame(engineFrame);
  scrollEngine?.destroy();
  scrollEngine = null;
  if (!reduced.matches && desktop.matches && window.Lenis) {
    scrollEngine = new Lenis({ lerp: .105, smoothWheel: true });
    function advance(time) {
      scrollEngine.raf(time);
      engineFrame = requestAnimationFrame(advance);
    }
    engineFrame = requestAnimationFrame(advance);
  }
  paint();
}
all('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenu(false);
    const target = $(link.hash);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (scrollEngine) {
      scrollEngine.scrollTo(target, { duration: 1.15, easing: t => 1 - (1-t) ** 4 });
    } else {
      target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  });
});

// Reversible scroll timeline. Read layout once before updating styles.
let pending = false;
function paint() {
  pending = false;
  const height = window.innerHeight;
  const frames = sections.map(section => section.getBoundingClientRect());
  const track = trackElement.getBoundingClientRect();
  const active = sections.findLast((_, i) => frames[i].top <= height * .38);
  const animate = !reduced.matches && height >= 520;
  header.classList.toggle('scrolled', scrollY > 30);
  nav.forEach(link => {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  sections.forEach((section,i) => {
    const frame = frames[i];
    if (frame.bottom < -10 || frame.top > height + 100) return;
    if (i === 0) {
      section.style.setProperty('--exit', animate ? bound(-frame.top / frame.height) : 0);
    } else {
      // The leading edge tilts briefly between scenes, then settles flat.
      const reveal = bound((height - frame.top) / height);
      const edge = animate ? Math.sin(Math.PI * bound(reveal / .88)) ** 2 : 0;
      if (section.id === 'coach') sections[0].style.setProperty('--edge-motion', edge.toFixed(4));
      if (section.id === 'contact') sections[i-1].style.setProperty('--tail', edge.toFixed(4));
      else section.style.setProperty('--edge-motion', edge.toFixed(4));
      section.style.setProperty('--enter', animate ? easeOut((reveal - .08) / .78) : 1);
      section.style.setProperty('--title', animate ? easeOut((reveal - .13) / .55) : 1);
      section.style.setProperty('--frame', animate ? easeOut((reveal - (i === 2 ? .28 : .1)) / .63) : 1);
    }
  });
  if (track.top < height && track.bottom > 0) {
    const progress = animate ? bound((height * .95 - track.top) / Math.min(height * .45, track.height)) : 1;
    trackElement.style.setProperty('--progress', progress);
    steps.forEach((step,i) => step.style.setProperty('--stage', easeOut(progress*2 - i*.5)));
  }
}
function requestPaint() {
  if (!pending) requestAnimationFrame(paint);
  pending = true;
}
window.addEventListener('scroll', requestPaint, { passive: true });
window.addEventListener('resize', requestPaint);
window.addEventListener('pageshow', requestPaint);
document.fonts.ready.then(requestPaint);
[reduced,desktop].forEach(query => query.addEventListener('change', setMotion));
setMotion();

const slides = all('.photos img');
let current = 0;
function showSlide(delta) {
  current = (current + slides.length + delta) % slides.length;
  slides.forEach((img,i) => img.classList.toggle('on', i === current));
  $('.rail b').textContent = String(current + 1).padStart(2, '0');
  $('.rail').style.setProperty('--slide', current);
}
all('.rail button').forEach((button,i) => button.onclick = () => showSlide(i ? 1 : -1));
let touch;
$('#top').addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
$('#top').addEventListener('touchend', event => {
  if (!touch) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > Math.max(60, Math.abs(dy)*1.8)) showSlide(dx < 0 ? 1 : -1);
  touch = null;
}, { passive: true });

// Keep the native disclosure semantics, including when JavaScript is disabled.
const options = all('details');
const previews = all('#scene img');
const whatsApp = $('#whatsapp');
const originalLink = whatsApp.href;
function disclose(item, open) {
  const pane = item.querySelector('div');
  const start = item.open ? pane.getBoundingClientRect().height : 0;
  pane.getAnimations().forEach(animation => animation.cancel());
  item.classList.toggle('closing', !open);
  item.open = true;
  function finish() {
    item.open = open;
    item.classList.remove('closing');
    requestPaint();
  }
  if (reduced.matches) return finish();
  const end = open ? pane.scrollHeight : 0;
  const animation = pane.animate(
    [{ height: start + 'px', opacity: open ? .15 : 1 }, { height: end + 'px', opacity: open ? 1 : 0 }],
    { duration: 390, easing: 'cubic-bezier(.2,.72,.18,1)' }
  );
  animation.onfinish = finish;
}
options.forEach((item,i) => {
  const heading = item.querySelector('summary');
  heading.onclick = event => {
    event.preventDefault();
    const expand = !item.open || item.classList.contains('closing');
    options.forEach(row => {
      if (row === item) disclose(row, expand);
      else if (row.open && !row.classList.contains('closing')) disclose(row, false);
    });
    previews.forEach((img,index) => img.classList.toggle('on', index === i));
    const message = 'Hi Elite Kinetics, I’m interested in training with Epshiba. My preference is ' + heading.textContent.toLowerCase() + '. Could you share timings and fees?';
    whatsApp.href = expand ? originalLink.split('?')[0] + '?text=' + encodeURIComponent(message) : originalLink;
  };
});

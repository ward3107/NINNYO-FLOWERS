/* Scroll-controlled, reversible bloom. Native scrolling; no timers or scroll interception. */
(function () {
  'use strict';
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
  function layers(p) {
    p=clamp(p);
    return { opening:smooth(.04,.52,p), bloom:smooth(.47,.91,p), progress:p, scale:1+.035*p };
  }
  // Finish the bloom before the sticky figure releases, leaving a visible final hold.
  function progressForTravel(scrolled,travel,holdFraction) {
    return clamp(scrolled/Math.max(1,travel*(1-holdFraction)));
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports={layers,progressForTravel}; return; }
  const hero=document.querySelector('.hero');
  if(!hero) return;
  const stage=hero.querySelector('.hero-grid');
  const story=hero.querySelector('.bloom-visual-story');
  const photoStage=hero.querySelector('.hero-media');
  const mobileHint=document.getElementById('bloomMobileHint');
  const mobile=window.matchMedia('(max-width: 640px), (max-width: 950px) and (max-height: 520px)');
  const frames=Array.from(hero.querySelectorAll('.hero-frame'));
  const label=document.getElementById('bloomStageLabel');
  const number=document.getElementById('bloomStageNumber');
  const cue=hero.querySelector('.hero-scroll-cue');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0, enabled=false, stageIndex=-1;
  function paint(progress) {
    const p=layers(progress);
    hero.style.setProperty('--opening-layer',p.opening.toFixed(4));
    hero.style.setProperty('--bloom-layer',p.bloom.toFixed(4));
    hero.style.setProperty('--bloom-progress',p.progress.toFixed(4));
    hero.style.setProperty('--hero-scale',p.scale.toFixed(4));
    const index=progress<.34?0:progress<.72?1:2;
    if(index!==stageIndex) {
      stageIndex=index;
      number.textContent=['01','02','03'][index];
      label.textContent=['ניצן','תחילת פריחה','פריחה מלאה'][index];
      if(cue) cue.firstElementChild.textContent=index===2?'לגלות את הזרים שלנו':'גללו, ותנו לפרח להיפתח';
      if(mobileHint) mobileHint.textContent=index===2?'הפרח נפתח — המשיכו לגלות את הזרים':'גללו בעדינות ותראו את הפרח נפתח';
    }
  }
  function render() {
    frame=0;
    if(!enabled) return;
    const isMobile=mobile.matches && story && photoStage;
    const runway=isMobile?story:hero;
    const pinned=isMobile?photoStage:stage;
    const travel=Math.max(1,runway.offsetHeight-pinned.offsetHeight);
    const scrolled=-runway.getBoundingClientRect().top;
    paint(progressForTravel(scrolled,travel,isMobile?.27:.12));
  }
  function schedule() { if(enabled&&!frame) frame=requestAnimationFrame(render); }
  function configure() {
    enabled=!reduced.matches && frames.every(img=>img.complete && img.naturalWidth>0);
    hero.classList.toggle('has-bloom-motion',enabled);
    if(!enabled){
      if(frame) cancelAnimationFrame(frame);
      frame=0;
      paint(1);
      hero.style.setProperty('--hero-scale','1');
      return;
    }
    render();
  }
  frames.forEach(img=>{ if(!img.complete){img.addEventListener('load',configure,{once:true});img.addEventListener('error',configure,{once:true});} });
  if(reduced.addEventListener) reduced.addEventListener('change',configure);
  else if(reduced.addListener) reduced.addListener(configure);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('pageshow',schedule);
  configure();
})();

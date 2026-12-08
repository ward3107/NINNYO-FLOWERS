/* Scroll-controlled, reversible bloom. Native scrolling; no timers or scroll interception. */
(function () {
  'use strict';
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
  function layers(p) {
    p=clamp(p);
    return { opening:smooth(.04,.52,p), bloom:smooth(.47,.91,p), progress:p, scale:1+.035*p };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports={layers}; return; }
  const hero=document.querySelector('.hero');
  if(!hero) return;
  const stage=hero.querySelector('.hero-grid');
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
    }
  }
  function render() {
    frame=0;
    if(!enabled) return;
    const rect=hero.getBoundingClientRect();
    const travel=Math.max(1,hero.offsetHeight-stage.offsetHeight);
    const distance=travel>5?travel:Math.max(120,Math.min(stage.offsetHeight*.42,330));
    paint(clamp(-rect.top/distance));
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

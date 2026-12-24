// Local rendering preferences are isolated from the player's game save.
const KEY = 'sunline-video-v1';
export const TIERS = {
  battery: {
    title: 'Battery', maxRatio: 1, pixels: 510000, detail: 27, actors: 52,
    cars: 68, scenery: 100, water: 0, shadow: 0, description: 'Shorter detail range and a lighter drawing buffer.'
  },
  balanced: {
    title: 'Balanced', maxRatio: 1.5, pixels: 1090000, detail: 43, actors: 69,
    cars: 86, scenery: 145, water: 1, shadow: 1024, description: 'Crisp streets, soft shadows and coastal light for everyday play.'
  },
  high: {
    title: 'High', maxRatio: 2, pixels: 2016000, detail: 64, actors: 84,
    cars: 108, scenery: 180, water: 2, shadow: 2048, description: 'Longer views, finer reflections, sharper shadows and the sharpest picture.'
  }
};
const OPTIONS = ['auto',...Object.keys(TIERS)];
const TIMES = ['live','day','sunset','night'];

export function readVideo(data) {
  return {
    mode: OPTIONS.includes(data?.mode) ? data.mode : 'auto',
    time: TIMES.includes(data?.time) ? data.time : 'live'
  };
}

export function renderScale(width, height, dpr, tier, multiplier=1) {
  const limit = Math.sqrt(tier.pixels / Math.max(1,width*height));
  const scale = Math.min(dpr || 1,tier.maxRatio,limit)*multiplier;
  return Math.max(0.01, Math.floor(scale*100)/100);
}

// Hysteresis and a cooldown keep the picture from pumping when the camera turns.
// Ignore hidden tabs and menus. Several slow windows are needed to drop detail.
// A short loading hitch cannot select a permanently lower preset.
export function makeGovernor() {
  let elapsed=0, frames=0, slow=0, fast=0, penalty=0, cooldown=1.5;
  const reset = () => { elapsed=0; frames=slow=fast=penalty=0; cooldown=1.5; };
  function sample(seconds) {
    if (!Number.isFinite(seconds) || seconds<=0) return false;
    const dt=Math.min(seconds,0.12);
    if (cooldown>0) {cooldown-=dt; return false;}
    elapsed+=dt;
    frames++;
    if (elapsed<2.4 || frames<20) return false;
    const avg=elapsed/frames;
    slow = avg>(penalty<0 ? 1/38 : 1/25) ? slow+1 : 0;
    fast = avg<(penalty===0 ? 1/55 : 1/46) ? fast+1 : 0;
    elapsed=frames=0;
    if (slow>=2 && penalty<3) penalty++;
    else if (fast>=4 && penalty>0) penalty--;
    else if (fast>=6 && penalty===0) penalty=-1;
    else return false;
    slow=fast=0;
    cooldown=4;
    return true;
  }
  return {sample,reset,
    get multiplier() { return [1,.88,.82,.70][Math.max(penalty,0)]; },
    get tier() { return penalty<0 ? 'high' : penalty>=2 ? 'battery' : 'balanced'; },
    get level() { return penalty; }
  };
}

export function createGraphics(renderer,{change,clearControls}) {
  const $=id=>document.getElementById(id);
  const panel=$('graphics-panel');
  const governor=makeGovernor();
  let preferences, available=true, tierName='balanced', ratio=1;
  try {
    preferences=readVideo(JSON.parse(localStorage.getItem(KEY)||'{}'));
  } catch {
    preferences=readVideo(); available=false;
  }
  function apply() {
    const auto=preferences.mode==='auto';
    tierName=auto?governor.tier:preferences.mode;
    const tier=TIERS[tierName];
    ratio=renderScale(innerWidth,innerHeight,devicePixelRatio,tier,auto?governor.multiplier:1);
    if(renderer.domElement.width!==Math.floor(innerWidth*ratio) ||
       renderer.domElement.height!==Math.floor(innerHeight*ratio) || renderer.getPixelRatio()!==ratio)
      renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
    change(tier,preferences.time);
  }
  function reflect() {
    for (const button of panel.querySelectorAll('[data-quality]')) {
      button.setAttribute('aria-pressed',String(button.dataset.quality===preferences.mode));
    }
    for (const button of panel.querySelectorAll('[data-time]')) {
      button.setAttribute('aria-pressed',String(button.dataset.time===preferences.time));
    }
    $('quality-info').textContent=preferences.mode==='auto'?
      'Adjusts the 3D view to match performance. Touch controls always stay sharp.':
      TIERS[preferences.mode].description;
    $('quality-status').textContent=(available?'Saved locally':'This session only')+
      '   ·   '+renderer.domElement.width+' × '+renderer.domElement.height+' px';
    $('quality-name').textContent=preferences.mode==='auto'?'Auto':TIERS[preferences.mode].title;
  }
  function select(update) {
    const next=readVideo({...preferences,...update});
    if (preferences.mode!==next.mode) governor.reset();
    preferences=next;
    try { localStorage.setItem(KEY,JSON.stringify(preferences)); available=true; }
    catch {available=false;}
    apply();
    reflect();
  }
  function open() {
    clearControls();
    reflect();
    if (!panel.open) panel.showModal();
  }
  function close() { panel.close(); clearControls(); }
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.quality) select({mode:button.dataset.quality});
    if (button.dataset.time) select({time:button.dataset.time});
    if (button.id==='graphics-close' || button.id==='graphics-done') close();
  });
  panel.addEventListener('cancel',event=>{event.preventDefault();close();});
  $('graphics-open').addEventListener('click',open);
  apply();
  reflect();
  return {
    get open(){return panel.open;},
    get tier(){return TIERS[tierName];},
    get time(){return preferences.time;},
    sample(dt) { if (preferences.mode==='auto' && governor.sample(dt)) apply(); },
    resize(){apply();reflect();},
    state:()=>({...preferences,active:tierName,ratio,level:governor.level,available})
  };
}

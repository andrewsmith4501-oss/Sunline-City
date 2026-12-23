// The normal browser automation library forces all test tabs into the foreground.
// Drive the public Chromium lifecycle protocol through an isolated pipe instead.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const [base,profile,screenshot]=process.argv.slice(2);
assert.equal(new URL(base).hostname,'127.0.0.1');
const child=spawn(process.env.CHROMIUM_PATH,[
  '--remote-debugging-pipe','--disable-dev-shm-usage','--no-sandbox','--headless',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--no-first-run','--user-data-dir='+profile,'about:blank'
],{stdio:['ignore','ignore','pipe','pipe','pipe']});
const closed=once(child,'exit');
const errors=[];
child.stderr.on('data',raw=>{
  if(/FATAL|WebGL: INVALID/.test(raw.toString()))errors.push(raw.toString());
});
let partial='',seq=0,sessionId;
const callbacks=new Map();
child.stdio[4].setEncoding('utf-8');
child.stdio[4].on('data',raw=>{
  const parts=(partial+raw).split('\0');
  partial=parts.pop();
  for(const line of parts) {
    const msg=JSON.parse(line);
    if(callbacks.has(msg.id)){
      callbacks.get(msg.id)(msg);
      callbacks.delete(msg.id);
    } else if(msg.method==='Runtime.exceptionThrown'||msg.method==='Runtime.consoleAPICalled'
      &&msg.params.type==='error')errors.push(msg.params);
  }
});
function send(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
    const id=++seq;
    const timer=setTimeout(()=>reject(new Error('No response for '+method)),45000);
    callbacks.set(id,msg=>{
      clearTimeout(timer);
      if(msg.error)reject(new Error(method+' '+msg.error.message));
      else resolve(msg.result);
    });
    child.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
}
const call=(method,params)=>send(method,params,sessionId);
async function read(expression) {
  const result=await call('Runtime.evaluate',{expression,returnByValue:true});
  if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception.description);
  return result.result.value;
}
async function until(expr) {
  const start=Date.now();
  while(!await read(expr)){
    if(Date.now()-start>45000)throw new Error('Timed out waiting for '+expr);
    assert.deepEqual(errors,[]);
    await delay(70);
  }
}
async function center(id,n){
  const bounds=await read(`document.getElementById('${id}').getBoundingClientRect().toJSON()`);
  return {id:n,x:bounds.x+.5*bounds.width,y:bounds.y+.5*bounds.height};
}
const touch=(type,...touchPoints)=>call('Input.dispatchTouchEvent',{type,touchPoints});
async function tap(id) {
  await touch('touchStart',await center(id,3));
  await touch('touchEnd');
}
const state=()=>read('sunlineState()');
const stable=s=>[s.position,s.gameSeconds,s.traffic,s.health,s.cash,s.story];
const released=s=>assert.deepEqual(s.controls,{stick:false,look:false,brake:false,boost:false,keys:0});
async function cycle(){
  // No script dispatches events. Verify isTrusted as well as the sequence.
  await call('Emulation.setFocusEmulationEnabled',{enabled:false});
  await call('Page.setWebLifecycleState',{state:'frozen'});
  await delay(1250);
  await call('Page.setWebLifecycleState',{state:'active'});
  const hidden=await state();
  released(hidden);
  await call('Emulation.setFocusEmulationEnabled',{enabled:true});
  await until("document.visibilityState==='visible'");
  const events=await read('window.lifecycleEvents.slice(-4)');
  console.log('Trusted lifecycle',events);
  assert.deepEqual(events.map(e=>e.slice(0,3)),[
    ['visibilitychange','hidden',true],['freeze','hidden',true],
    ['resume','hidden',true],['visibilitychange','visible',true]
  ]);
  assert.ok(events.every(e=>e[3]===events[0][3]));
  const shown=await state();
  released(shown);
  assert.deepEqual(stable(hidden),stable(shown));
  await delay(510);
  assert.deepEqual(stable(hidden),stable(await state()));
  return shown;
}
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank',width:640,height:360});
  ({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}));
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:640,height:360,deviceScaleFactor:1,mobile:true});
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await call('Page.navigate',{url:base});
  await until("typeof sunlineState==='function'&&sunlineState().frameDrawCalls>0");
  await read(`(()=>{
    window.lifecycleEvents=[];
    for(const t of ['visibilitychange','freeze','resume'])document.addEventListener(t,e=>{
      window.lifecycleEvents.push([t,document.visibilityState,e.isTrusted,sunlineState().gameSeconds]);
    });
  })()`);
  await tap('start');
  const stick=await center('joystick',1),run=await center('sprint',2);
  await touch('touchStart',stick,run);
  stick.y-=38;
  await touch('touchMove',stick,run);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW'});
  await until(`(()=>{const s=sunlineState();
    return s.gameSeconds>.44&&s.controls.keys&&s.controls.boost&&s.controls.stick&&s.position.z>-106.2
  })()`);
  const paused=await cycle();
  assert.equal(paused.playing,false);
  assert.equal(await read("document.getElementById('overlay').classList.contains('hidden')"),false);
  assert.equal(await read("document.getElementById('knob').style.transform"),'');
  assert.equal(await read("document.getElementById('sprint').classList.contains('held')"),false);
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW'});
  await touch('touchEnd');
  await tap('start');
  await until('sunlineState().gameSeconds>'+(paused.gameSeconds+.54));
  const resumed=await state();
  released(resumed);
  assert.deepEqual(paused.position,resumed.position);
  assert.equal(resumed.playing,true);
  const frame=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(screenshot,Buffer.from(frame.data,'base64'));
  console.log('PASS Held two-thumb controls and key cleared. Manual resume has no drift.');
  await tap('story');
  await until("sunlineState().story.screen==='journal'");
  const journal=await state();
  const back=await cycle();
  assert.deepEqual(stable(journal),stable(back));
  assert.equal(await read("document.getElementById('story-panel').open"),true);
  await tap('story-close');
  await until('sunlineState().gameSeconds>'+(journal.gameSeconds+.25));
  released(await state());
  assert.equal(await read("document.querySelector('#canvas canvas').getContext('webgl2').getError()"),0);
  assert.deepEqual(errors,[]);
  console.log('PASS A paused journal survives a second background cycle. WebGL and page clean.');
}finally{
  await send('Browser.close').catch(e=>console.error(e.message));
  await closed;
}

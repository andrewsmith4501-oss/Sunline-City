import os,subprocess,time,math
from playwright.sync_api import sync_playwright
server=subprocess.Popen(['python','-m','http.server','8768','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  def play():
   page=b.new_page(viewport={'width':480,'height':320},device_scale_factor=1,is_mobile=True,has_touch=True)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:8768/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');page.tap('#start')
   return page,errors
  def state(p):return p.evaluate('sunlineState()')
  def travel(page,axis,target,fast=True):
   for i in range(120):
    s=state(page);pos=s['position'][axis]
    if abs(target-pos)<1.35:return
    dx=(1 if target>pos else -1) if axis=='x' else 0;dz=(1 if target>pos else -1) if axis=='z' else 0;y=s['cameraYaw'];f=dx*math.sin(y)+dz*math.cos(y);r=-dx*math.cos(y)+dz*math.sin(y);k=('w' if f>0 else 's') if abs(f)>abs(r) else ('d' if r>0 else 'a')
    if fast:page.keyboard.down('Shift')
    page.keyboard.down(k);page.wait_for_timeout(min(1000,max(120,int(abs(target-pos)/(8.2 if fast else 4.7)*950))));page.keyboard.up(k)
    if fast:page.keyboard.up('Shift')
   raise AssertionError((axis,target,state(page)))
  page,errors=play()
  # The taxi approaches the initial east-west red light and must stop at the junction.
  page.wait_for_function("sunlineState().traffic.some(c=>c.taxi&&c.stop==='signal'&&c.speed<1.2)",timeout=25000)
  taxi=next(c for c in state(page)['traffic'] if c['taxi']);assert state(page)['signalNS'],state(page)
  print('red-light stop verified',taxi,flush=True)
  travel(page,'x',taxi['x']);travel(page,'z',-109)
  page.tap('#interact');page.wait_for_timeout(200);s=state(page)
  assert s['vehicle'] and s['wanted']==1 and s['phase']=='heat',s
  print('free roam wanted triggered', {k:s[k] for k in ['wanted','phase','position','cash']},flush=True);page.screenshot(path='traffic-wanted.png')
  # Leave vehicle and sprint to the safehouse; may naturally lose police sooner.
  page.tap('#interact');assert not state(page)['vehicle'],state(page)
  travel(page,'z',-108);travel(page,'x',0);travel(page,'z',0);travel(page,'x',-72);travel(page,'z',72)
  page.wait_for_timeout(3500);s=state(page);assert s['wanted']==0 and s['phase']=='meet' and s['cash']==0,s
  print('wanted cleared without mission payout', {k:s[k] for k in ['wanted','phase','position','cash']},flush=True);assert not errors,errors;page.close()
  # Separate profile: first free parked car, accelerate straight into another vehicle.
  page,errors=play();travel(page,'x',3.2,False);travel(page,'z',-99,False);page.tap('#interact');s=state(page);assert s['vehicle'] and s['wanted']==0,s
  page.keyboard.down('w');page.keyboard.down('Shift');page.wait_for_function('sunlineState().impactCount>0',timeout=30000);page.keyboard.up('w');page.keyboard.up('Shift')
  s=state(page);assert s['impactCount']>=1 and s['lastImpact']=='vehicle' and s['position']['z']<-57,s
  print('car collision stopped forward travel', {k:s[k] for k in ['position','speed','impactCount','wanted','phase','lastImpact']},flush=True);assert not errors,errors;page.close()
  # Slow software renderers can spend several wall seconds on one second of simulation.
  # Enforce the 12-second signal phase itself and check displacement, not just speed.
  page,errors=play()
  page.wait_for_function("sunlineState().traffic.some(c=>c.taxi&&c.stop==='signal'&&c.speed<1.2)",timeout=30000)
  stopped=next(c for c in state(page)['traffic'] if c['taxi'])['x']
  start=time.monotonic()
  page.wait_for_function("""x => {
    const s=sunlineState();
    return !s.signalNS && s.traffic.some(c=>c.taxi && c.speed>2.4 && c.x>x+0.25);
  }""",arg=stopped,timeout=120000)
  s=state(page)
  taxi=next(c for c in s['traffic'] if c['taxi'])
  assert 12 <= s['gameSeconds'] < 14.5 and not s['signalNS'],s
  assert taxi['speed']>2.4 and taxi['x']>stopped+.25,taxi
  print('red to green movement verified',{'from':stopped,'to':taxi['x'],'speed':taxi['speed'],
        'gameSeconds':s['gameSeconds'],'wallSecondsAfterStop':time.monotonic()-start},flush=True)
  assert not errors,errors
  b.close()
finally:server.terminate()

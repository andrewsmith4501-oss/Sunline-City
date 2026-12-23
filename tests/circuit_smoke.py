import os, subprocess, time, math
from playwright.sync_api import sync_playwright
process=subprocess.Popen(['python','-m','http.server','8766','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':450,'height':270},device_scale_factor=1,is_mobile=True,has_touch=True)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:8766/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');page.tap('#start')
  state=lambda:page.evaluate('sunlineState()')
  def travel(axis,target):
   for i in range(25):
    pos=state()['position'][axis]
    if abs(target-pos)<1:return
    k=('a' if target>pos else 'd') if axis=='x' else ('w' if target>pos else 's')
    page.keyboard.down(k);page.wait_for_timeout(min(700,max(100,int(abs(target-pos)/4.7*900))));page.keyboard.up(k)
   raise AssertionError(state())
  travel('x',3.2);travel('z',-99);page.tap('#interact');page.wait_for_timeout(200);assert state()['vehicle'],state()
  # Demonstrate acceleration then touch brake slows the car.
  page.keyboard.down('w');page.wait_for_timeout(1000);page.keyboard.up('w');before=state()['speed'];assert before>0.5,state()
  session=page.context.new_cdp_session(page);r=page.locator('#attack').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
  session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy,'id':1}]});page.wait_for_timeout(900);session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  after=state()['speed'];assert after<before*.55,(before,after);print('touch brake passed',before,after,flush=True)
  page.tap('#circuit');assert state()['phase']=='circuit',state();print('circuit started',state(),flush=True)
  # Drive by pressing the same steering/throttle keys available to a player.
  checkpoints=[(0,-72),(36,-72),(36,-36),(0,-36),(0,-108)]
  active=set();last=-1
  for i in range(600):
   s=state()
   if s['phase']!='circuit':break
   p=s['position'];goal=checkpoints[s['raceIndex']]
   if s['raceIndex']!=last: print('checkpoint target:',s['raceIndex'],p,flush=True);last=s['raceIndex']
   desired=math.atan2(goal[0]-p['x'],goal[1]-p['z']);err=(desired-s['vehicleYaw']+math.pi)%(2*math.pi)-math.pi
   distance=math.hypot(goal[0]-p['x'],goal[1]-p['z']);speed=s['speed']
   want=set()
   if err>0.16: want.add('a')
   if err<-0.16: want.add('d')
   cap=4.5 if abs(err)>.5 else 8
   if distance<8:cap=min(cap,4.2)
   if speed<cap-1.0:want.add('w')
   if speed>cap+1.2:want.add('f')
   for k in active-want:page.keyboard.up(k)
   for k in want-active:page.keyboard.down(k)
   active=want;page.wait_for_timeout(160)
  for k in active:page.keyboard.up(k)
  print('final',state(),flush=True);assert state()['cash']==400 and state()['completed']==1,state();assert not errs,errs
  page.screenshot(path='test-circuit.png');b.close()
finally:process.terminate()

import subprocess, time, json, os
from playwright.sync_api import sync_playwright
p=subprocess.Popen(['python','-m','http.server','8765','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  ctx=b.new_context(viewport={'width':480,'height':320},device_scale_factor=1,is_mobile=True,has_touch=True)
  page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:8765/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');page.tap('#start')
  def state(): return page.evaluate('sunlineState()')
  # Real touch drag on joystick; verify the avatar moves before using keyboard route.
  session=ctx.new_cdp_session(page);r=page.locator('#joystick').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
  session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy,'id':1}]})
  session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx,'y':cy-40,'id':1}]})
  page.wait_for_timeout(900);session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  assert state()['position']['z']>-106.8, state()
  print('touch movement passed',state(),flush=True)
  def travel(axis,target):
   start=state()['position'][axis];pos=start;attempts=0
   while abs(target-pos)>1.3 and attempts<120:
    key=('a' if target>pos else 'd') if axis=='x' else ('w' if target>pos else 's')
    page.keyboard.down('Shift');page.keyboard.down(key);page.wait_for_timeout(min(1000,max(120,int(abs(target-pos)/8.2*950))));page.keyboard.up(key);page.keyboard.up('Shift');pos=state()['position'][axis];attempts+=1
    if attempts%20==0:print(axis,target,pos,flush=True)
   assert abs(target-pos)<=1.3,(axis,target,pos,state())
  # move on marina street then cross east to drop marker and north to safehouse.
  travel('z',-102);travel('x',-3.5);page.tap('#interact');assert state()['phase']=='delivery',state()
  print('accepted',state(),flush=True)
  travel('x',0);travel('z',-36);travel('x',72)
  assert state()['phase']=='escape' and state()['wanted']==2,state();print('pursuit',state(),flush=True)
  travel('z',0);travel('x',-72);travel('z',72);page.wait_for_function('sunlineState().completed===1 && sunlineState().cash===250',timeout=15000)
  assert state()['completed']==1 and state()['cash']==250,state();print('mission passed',state(),flush=True)
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');assert state()['cash']==250,state()
  print('save passed',state(),flush=True)
  assert not errs,errs
  page.evaluate('navigator.serviceWorker.ready')
  ctx.set_offline(True);page.reload(wait_until='load');page.wait_for_function('typeof sunlineState==="function"');assert state()['cash']==250
  print('offline passed',state(),flush=True);b.close()
finally:p.terminate()

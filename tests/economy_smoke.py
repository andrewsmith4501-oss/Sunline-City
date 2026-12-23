import os,subprocess,time,math
from playwright.sync_api import sync_playwright
server=subprocess.Popen(['python','-m','http.server','8769','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':480,'height':320},device_scale_factor=1,is_mobile=True,has_touch=True);errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:8769/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"')
  page.evaluate("localStorage.setItem('sunline-v1',JSON.stringify({cash:450,completed:1,discovered:['marina']}))")
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');state=lambda:page.evaluate('sunlineState()')
  assert state()['cash']==450 and state()['discovered']==['marina'] and not state()['homeOwned'],state()
  page.tap('#start');page.tap('#services');assert state()['servicesOpen'];assert page.locator('[data-buy=garage]').is_disabled()
  page.tap('[data-track=garage]');assert not state()['servicesOpen'] and state()['serviceTarget']=='garage',state()
  def travel(axis,target,fast=True):
   for i in range(125):
    s=state();p=s['position'][axis]
    if abs(target-p)<1.35:return
    dx=(1 if target>p else -1) if axis=='x' else 0;dz=(1 if target>p else -1) if axis=='z' else 0;y=s['cameraYaw'];f=dx*math.sin(y)+dz*math.cos(y);r=-dx*math.cos(y)+dz*math.sin(y);k=('w' if f>0 else 's') if abs(f)>abs(r) else ('d' if r>0 else 'a')
    if fast:page.keyboard.down('Shift')
    page.keyboard.down(k);page.wait_for_timeout(min(1000,max(120,int(abs(target-p)/(8.2 if fast else 4.7)*950))));page.keyboard.up(k)
    if fast:page.keyboard.up('Shift')
   raise AssertionError((axis,target,state()))
  travel('x',3.2,False);travel('z',-99,False);page.tap('#interact');assert state()['vehicle'],state()
  page.keyboard.down('w');page.wait_for_function('sunlineState().position.z>-76.8',timeout=25000);page.keyboard.up('w')
  page.keyboard.down('f');page.wait_for_function('Math.abs(sunlineState().speed)<1.1',timeout=10000);page.keyboard.up('f')
  page.tap('#services');page.tap('[data-buy=garage]');assert state()['cash']==350 and state()['paintUnlocked'] and state()['paintIndex']==0,state()
  page.tap('[data-buy=garage]');assert state()['cash']==350 and state()['paintIndex']==1,state()
  print('garage paid exactly once and free color change passed',state()['paintIndex'],flush=True)
  page.tap('[data-track=market]');page.tap('#interact');assert not state()['vehicle'],state()
  travel('z',-72);travel('x',-54);travel('z',-65);page.tap('#services')
  page.tap('[data-buy=market]');assert state()['cash']==330 and state()['snacks']==1,state()
  page.tap('#service-use');assert state()['snacks']==1 and state()['health']==100,state()
  print('market purchase and full-health protection passed',flush=True);page.screenshot(path='test-services-market.png')
  page.tap('[data-track=home]');travel('z',-72);travel('x',-72);travel('z',72);page.tap('#services')
  page.tap('[data-buy=home]');s=state();assert s['cash']==30 and s['homeOwned'] and s['homeActive'],s
  page.tap('[data-buy=home]');assert state()['cash']==30,state();page.screenshot(path='test-services-safehouse.png')
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');s=state();assert s['cash']==30 and s['completed']==1 and s['snacks']==1 and s['discovered']==['marina'] and s['paintIndex']==1 and s['homeOwned'] and abs(s['position']['x']+72)<1,s
  print('property and economy persisted; spawn at home verified', {k:s[k] for k in ['cash','snacks','homeOwned','homeActive','paintIndex','position']},flush=True)
  page.tap('#start');page.tap('#services');page.tap('[data-home=toggle]');assert not state()['homeActive'];page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');assert state()['position']['z']==-107 and state()['homeOwned'],state()
  assert not errs,errs;print('marina spawn toggle verified',flush=True);b.close()
finally:server.terminate()

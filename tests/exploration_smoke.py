import os,subprocess,time,json
from playwright.sync_api import sync_playwright

server=subprocess.Popen(['python','-m','http.server','8767','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':480,'height':320},device_scale_factor=1,is_mobile=True,has_touch=True)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:8767/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"')
  # Fixture representing a previously completed 0.2 expedition; no discovery field.
  page.evaluate("localStorage.setItem('sunline-v1',JSON.stringify({cash:250,completed:1}))")
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');state=lambda:page.evaluate('sunlineState()')
  assert state()['cash']==250 and state()['completed']==1 and not state()['discovered'],state()
  page.tap('#start');page.tap('#explore');assert state()['exploreMode'] and state()['exploreTarget']=='marina',state();print('prior progress and touch guide passed',state(),flush=True)
  def travel(axis,target):
   for i in range(100):
    pos=state()['position'][axis]
    if abs(target-pos)<1.35:return
    k=('a' if target>pos else 'd') if axis=='x' else ('w' if target>pos else 's')
    page.keyboard.down('Shift');page.keyboard.down(k);page.wait_for_timeout(min(1250,max(120,int(abs(target-pos)/8.2*950))));page.keyboard.up(k);page.keyboard.up('Shift')
   raise AssertionError(('route blocked',axis,target,state()))
  def go(*coords):
   for a,t in coords:travel(a,t)
  def found(id):
   assert id in state()['discovered'],state()
   print('discovered',id,state(),flush=True)
   page.screenshot(path='test-landmark-'+id+'.png')
  go(('z',-116),('x',-25),('z',-131));found('marina')
  go(('z',-110),('x',-36),('z',-72),('x',-54),('z',-65));found('market')
  go(('z',-72),('x',0),('z',0),('x',18),('z',5.5));found('spire')
  go(('z',0),('x',36),('z',36),('x',54),('z',43));found('gardens')
  go(('z',36),('x',-72),('z',72),('x',-90),('z',79));found('northline')
  assert state()['cash']==625 and state()['completed']==1 and not state()['exploreMode'],state()
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');assert len(state()['discovered'])==5 and state()['cash']==625,state()
  # The guide is already complete; repeated activation cannot grant money again.
  page.tap('#start');page.tap('#explore');assert state()['cash']==625 and not state()['exploreMode'],state()
  assert not errs,errs
  print('all five discoveries and save migration passed',state(),flush=True);b.close()
finally:server.terminate()

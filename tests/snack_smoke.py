import os,subprocess,time
from playwright.sync_api import sync_playwright

server=subprocess.Popen(['python','-m','http.server','8770','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':480,'height':320},device_scale_factor=1,is_mobile=True,has_touch=True)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:8770/',wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"')
  page.evaluate("localStorage.setItem('sunline-v1',JSON.stringify({cash:30,completed:1,snacks:1}))")
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');state=lambda:page.evaluate('sunlineState()')
  page.tap('#start');page.tap('#challenge');assert state()['phase']=='brawl'
  def travel(axis,target):
   for i in range(125):
    p=state()['position'][axis]
    if abs(p-target)<1.35:return
    k=('a' if target>p else 'd') if axis=='x' else ('w' if target>p else 's')
    page.keyboard.down('Shift');page.keyboard.down(k);page.wait_for_timeout(min(1000,max(120,int(abs(target-p)/8.2*950))));page.keyboard.up(k);page.keyboard.up('Shift')
   raise AssertionError((axis,target,state()))
  travel('z',-36);travel('x',72);travel('z',-30);page.wait_for_function('sunlineState().health<=85',timeout=20000)
  before=state()['health'];page.tap('#snackQuick');after=state()['health'];assert state()['snacks']==0 and after>before and after<=100,state()
  print('snack healed and consumable decremented',before,after,flush=True)
  page.reload(wait_until='networkidle');page.wait_for_function('typeof sunlineState==="function"');assert state()['snacks']==0 and state()['cash']==30,state()
  assert not errs,errs;b.close()
finally:server.terminate()

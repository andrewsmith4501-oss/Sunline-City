"""Check a real service worker replacement at the same origin, using two local source roots."""
import argparse
import json
import re
import time
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

from browser_support import ROOT, Player, QuietHandler, game_page

parser = argparse.ArgumentParser()
parser.add_argument('previous',type=Path,help='Root of the previous release, with index.html and sw.js')
previous = parser.parse_args().previous.resolve()
assert previous != ROOT and (previous/'sw.js').is_file() and (previous/'game.js').is_file()
release = previous


class Release(QuietHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(release),**kwargs)

    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        super().end_headers()


def version(folder):
    return json.loads((folder/'package.json').read_text())['version']


server=ThreadingHTTPServer(('127.0.0.1',0),Release)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with game_page(base=f'http://127.0.0.1:{server.server_port}/') as page:
        player = Player(page)
        page.evaluate('navigator.serviceWorker.ready')
        old = page.evaluate('caches.keys()')
        assert len(old)==1 and old[0].startswith('sunline-city-'),old
        save=dict(cash=713, completed=6, discovered=['spire','gardens'], homeActive=True,
                  homeOwned=True, snacks=2,paintUnlocked=True,paintIndex=2)
        # Preserve a replay in progress, an existing ending and a muted puzzle.
        if tuple(map(int,version(previous).split('.'))) >= (0,6,0):
            save['story']=dict(checkpoint='spire',endings=['tape'],muted=True)
        def check_progress():
            state=player.state()
            for k,v in save.items():
                if k=='story':
                    for key,value in v.items():
                        assert state['story'][key]==value,(key,value,state['story'])
                else:
                    assert state[k]==v,(k,v,state[k])
            assert state['position']==dict(x=-72,z=69),state['position']
            assert page.evaluate("JSON.parse(localStorage.getItem('sunline-v1'))")==save
        page.evaluate("(s) => localStorage.setItem('sunline-v1',JSON.stringify(s))",save)
        player.reload()
        check_progress()
        print('Loaded',version(previous),'using the previous worker',old,flush=True)
        release=ROOT
        player.reload()
        page.evaluate('async () => { const r=await navigator.serviceWorker.ready; await r.update(); }')
        # A new cache is visible while addAll is still in flight. Read the
        # actual registration and keys, then verify the entire response set
        # before disconnecting the origin. Never assume an install duration.
        expected_key=re.search(r"const CACHE='([^']+)'",(ROOT/'sw.js').read_text()).group(1)
        start=time.monotonic()
        while True:
            active,current=page.evaluate("""async ()=>{
                const reg=await navigator.serviceWorker.getRegistration();
                const c=navigator.serviceWorker.controller;
                return [c?.state==='activated' && c===reg?.active && !reg.installing && !reg.waiting,
                        await caches.keys()];
            }""")
            if active and current==[expected_key] and old[0]!=expected_key:
                break
            assert time.monotonic()-start<90,('install incomplete',active,current,old,expected_key)
            page.wait_for_timeout(120)
        pending=page.evaluate("""async key => {
            const cache=await caches.open(key);
            const urls=await cache.keys();
            return await Promise.all(urls.map(async req=>{
                const res=await cache.match(req);
                return [new URL(req.url).pathname+new URL(req.url).search,res.status,(await res.arrayBuffer()).byteLength];
            }));
        }""",current[0])
        assert all(status==200 and size>0 for _,status,size in pending),pending
        resources=set(re.findall(r"'(\./[^']*)'",(ROOT/'sw.js').read_text()))
        expected={url[1:]:(ROOT/(url[2:].split('?')[0] or 'index.html')).stat().st_size for url in resources}
        assert {url:size for url,_,size in pending}==expected,(pending,expected)
        print('Activated',current,'with',len(pending),'responses',flush=True)
        check_progress()
        player.reload(offline=True)
        check_progress()
        page.wait_for_function("document.getElementById('cache-label')?.classList.contains('ready')")
        assert page.locator('#cache-label').inner_text()=='Offline ready'
        # Fresh navigation in a new tab while offline, over the same persistent origin.
        fresh=page.context.new_page()
        failures=[]
        fresh.on('pageerror',lambda exc:failures.append(str(exc)))
        fresh.on('console',lambda msg:failures.append(msg.text) if
                 msg.type=='error' or 'WebGL: INVALID' in msg.text else None)
        fresh.goto(page.url+'?installed=1',wait_until='load')
        fresh.wait_for_function("""()=>typeof sunlineState==='function'&&
               document.getElementById('cache-label')?.classList.contains('ready')""",timeout=90000)
        assert fresh.evaluate("JSON.parse(localStorage.getItem('sunline-v1'))")==save
        assert fresh.evaluate("sunlineState().position")==dict(x=-72,z=69)
        assert fresh.evaluate("sunlineState().story.checkpoint")==save.get('story',{}).get('checkpoint','marina')
        assert not failures,failures
        fresh.close()
        print('PASS Offline-ready indicator and fresh offline navigation with the exact saved profile.',flush=True)
        player.tap('#start')
        player.tap('#story')
        assert page.locator('#story-title').inner_text()=='Third Bell'
        player.action('start')
        assert player.state()['story']['target']==save.get('story',{}).get('checkpoint','marina')
        player.capture('offline-update')
        print('PASS',version(previous),'→',version(ROOT),'offline with',current,
              'preserved wallet, jobs, discoveries, property, spawn, snacks, paint and journal.',flush=True)
finally:
    server.shutdown()
    server.server_close()

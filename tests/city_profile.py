"""Repeatable 60-second trips in real Chromium, using the public controls.

Targets the 0.6 baseline or a newer local source tree. The read-only state
reports draw counts and pose. All movement comes from keys or touch events.
"""
import argparse
import gzip
import json
import math
import re
import statistics
import time
from pathlib import Path

from browser_support import Player, ROOT, OUTPUT, game_page

parser=argparse.ArgumentParser()
parser.add_argument('--source',type=Path,default=ROOT)
parser.add_argument('--width',type=int,default=640)
parser.add_argument('--height',type=int,default=360)
parser.add_argument('--scale',type=float,default=1)
parser.add_argument('--seconds',type=float,default=60)
parser.add_argument('--label',required=True)
parser.add_argument('--modes',nargs='+',choices=['walk','drive'],default=['walk','drive'])
parser.add_argument('--quality',choices=['auto','battery','balanced','high'])
parser.add_argument('--light',choices=['live','sunset','day','night'],default='sunset')
args=parser.parse_args()
source=args.source.resolve()
assert re.fullmatch(r'[A-Za-z0-9._-]+',args.label)
assert args.seconds>=5 and (source/'game.js').exists() and (source/'sw.js').exists()
version=json.loads((source/'package.json').read_text())['version']
report=dict(version=version,viewport=[args.width,args.height],deviceScaleFactor=args.scale,
            quality=args.quality or 'release default', requestedSeconds=args.seconds, scenes={})


def size():
    urls=set(re.findall(r"""['"](\./[^'"]*)['"]""",(source/'sw.js').read_text()))
    files={u.split('?')[0] for u in urls if u!='./'}
    files.add('./sw.js')
    bodies=[(source/path).read_bytes() for path in files]
    return dict(uniqueFiles=len(bodies),bytes=sum(map(len,bodies)),
                gzip9EstimateBytes=sum(len(gzip.compress(b,compresslevel=9)) for b in bodies))


def percentile(values,p):
    return round(sorted(values)[math.ceil(len(values)*p/100)-1],3)


def begin(page):
    page.evaluate("""ms=>{
        const samples=[];
        window.routeSample={samples,done:false};
        let first,previous;
        const frame=stamp=>{
            if(previous!==undefined) {
                const s=sunlineState();
                samples.push([stamp-first,stamp-previous,s.frameDrawCalls,s.frameTriangles,
                    s.renderRatio,s.position.x,s.position.z,s.gameSeconds]);
            } else {first=stamp;}
            previous=stamp;
            if(stamp-first<ms)requestAnimationFrame(frame);
            else window.routeSample.done=true;
        };
        requestAnimationFrame(frame);
    }""",args.seconds*1000)


def finish(page,player,mode):
    page.wait_for_function('window.routeSample.done',timeout=int((args.seconds+80)*1000))
    readings=page.evaluate('window.routeSample.samples')
    assert len(readings)>10
    t,frame,draws,triangles,ratios,x,z,game=zip(*readings)
    assert t[-1]>=args.seconds*1000 and min(draws)>0 and min(triangles)>0
    s=player.state()
    assert s['vehicle']==(mode=='drive') and s['playing'] and s['phase']=='meet',s
    assert max(z)-min(z)>8,(mode,s['position'])
    # Keep the complete trace locally to diagnose hitches without re-running.
    (OUTPUT/f'{args.label}-{mode}-trace.json').write_text(json.dumps({
      'columns':['elapsedMs','frameMs','draws','triangles','ratio','x','z','simSeconds'],
      'rows':readings},separators=(',',':'))+'\n')
    def block(start,end):
        subset=[r for r in readings if start<=r[6]<end]
        if not subset:return {}
        return {'samples':len(subset),'p95FrameMs':percentile([r[1] for r in subset],95),
                'medianDraws':statistics.median([r[2] for r in subset])}
    stats=dict(samples=len(frame),elapsedSeconds=round(t[-1]*.001,3),
        simulationSeconds=round(game[-1]-game[0],3),start=[round(x[0],2),round(z[0],2)],
        end=[round(x[-1],2),round(z[-1],2)],crossedDowntown=max(z)>=-36,
        frameMs={'median':round(statistics.median(frame),3),'p95':percentile(frame,95),
                 'p99':percentile(frame,99),'max':round(max(frame),2)},
        stalls={str(limit):sum(1 for v in frame if v>limit) for limit in [50,100,250,500,1000]},
        renderRatioRange=[min(ratios),max(ratios)],medianDraws=statistics.median(draws),
        p95Draws=percentile(draws,95),maxDraws=max(draws),
        medianTriangles=statistics.median(triangles),maxTriangles=max(triangles),memory=s['memory'],
        marina=block(-115,-72),central=block(-72,-36),downtown=block(-36,25),
        graphics=s.get('graphics'),impactCount=s['impactCount'])
    report['scenes'][mode]=stats
    print(mode,stats,flush=True)
    player.capture(args.label+'-'+mode+'-end')
    (OUTPUT/f'{args.label}-city.json').write_text(json.dumps(report,indent=2)+'\n')


def drive(page,player):
    # Centre the sedan before passing the car parked by the second junction.
    held=set()
    start=time.monotonic()
    try:
        while time.monotonic()-start<args.seconds+60:
            state,done=page.evaluate('[sunlineState(),window.routeSample.done]')
            if done:break
            x=state['position']['x']
            z=state['position']['z']
            yaw=state['vehicleYaw']
            speed=state['speed']
            wanted=set()
            if z<-.75:
                heading=math.atan2(-x,11)
                error=(heading-yaw+math.pi)%(2*math.pi)-math.pi
                if abs(error)>.112:wanted.add('a' if error>0 else 'd')
                target=5.3 if z<-75 or z>-9 else 8.7
                if speed<target-.6:wanted.add('w')
                if speed>target+1.7:wanted.add('f')
            elif speed>.18:wanted.add('f')
            else:break
            for key in held-wanted:page.keyboard.up(key)
            for key in wanted-held:page.keyboard.down(key)
            held=wanted
            page.wait_for_timeout(112)
    finally:
        for key in held:page.keyboard.up(key)


def walk(page,player):
    stick=player.center('#joystick',1)
    player.touch([stick])
    try:
        stick['y']-=44
        player.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[stick]})
        page.wait_for_function('window.routeSample.done || sunlineState().position.z>=-0.65',
                               timeout=int((args.seconds+45)*1000))
    finally:
        player.touch([])


report['payload']=size()
for mode in args.modes:
    print('Warming',version,mode,report['payload'],flush=True)
    with game_page(args.width,args.height,scale=args.scale,directory=source) as page:
        player=Player(page)
        report['browser']=page.context.browser.version
        report['renderer']=page.evaluate("""()=>{
          const gl=document.querySelector('#canvas canvas').getContext('webgl2');
          const ext=gl.getExtension('WEBGL_debug_renderer_info');
          return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
        }""")
        if args.quality:
            player.tap('#graphics-open')
            player.tap(f'[data-quality="{args.quality}"]')
            player.tap(f'[data-time="{args.light}"]')
            player.tap('#graphics-done')
        player.tap('#start')
        if mode=='drive':
            player.walk(('x',3.2),('z',-99))
            player.tap('#interact')
            assert player.state()['vehicle']
        page.wait_for_function("!document.querySelector('#toast').classList.contains('show')",timeout=120000)
        page.evaluate("""async ()=>{for(let i=0;i<16;i++)await new Promise(r=>requestAnimationFrame(r))}""")
        player.capture(args.label+'-'+mode+'-start')
        page.evaluate("""async ()=>{for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))}""")
        begin(page)
        (walk if mode=='walk' else drive)(page,player)
        finish(page,player,mode)
print('PASS Two controlled routes where selected. Software rasterization is not a phone FPS measurement.')

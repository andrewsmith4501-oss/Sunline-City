"""Reproducible controls and a software-rendered baseline. No in-game state injection."""
import argparse
import json
import math
import re
import statistics

from browser_support import Player, game_page, OUTPUT, ROOT

parser = argparse.ArgumentParser()
parser.add_argument('--width', type=int, default=640)
parser.add_argument('--height', type=int, default=360)
parser.add_argument('--scale', type=float, default=1)
parser.add_argument('--samples', type=int, default=18)
parser.add_argument('--label', default='scene')
parser.add_argument('--quality',choices=['battery','balanced','high','auto'],default='high')
parser.add_argument('--light',choices=['day','sunset','night','live'],default='sunset')
args = parser.parse_args()
assert re.fullmatch(r'[A-Za-z0-9._-]+',args.label) and args.samples >= 4
profile={'build':json.loads((ROOT/'package.json').read_text())['version'],
         'viewport':[args.width,args.height],'deviceScaleFactor':args.scale,
         'quality':args.quality,'light':args.light,'scenes':{}}


def look_at(player, goal):
    """Turn the view with drag gestures on the unobstructed middle of the canvas."""
    page=player.page
    x,y=args.width*.51,args.height*.48
    assert page.evaluate("""([x,y])=>document.elementFromPoint(x,y)===document.querySelector('#canvas canvas')""",
                         [x,y])
    for _ in range(8):
        delta=player.state()['cameraYaw']-goal
        if abs(delta)<0.015:
            return
        dx=max(-args.width*.34,min(args.width*.34,delta/.006))
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y,steps=3)
        page.mouse.up()
    raise AssertionError(('camera turn',goal,player.state()['cameraYaw']))


def measure(player, label):
    raw = player.page.evaluate("""async n => {
        const frame = () => new Promise(r=>requestAnimationFrame(r));
        for(let i=0;i<6;i++) await frame();
        let previous=await frame();
        const samples=[];
        for(let i=0;i<n;i++){
            const now=await frame();
            const state=sunlineState();
            samples.push([now-previous,state.frameDrawCalls,state.frameTriangles,state.renderRatio]);
            previous=now;
        }
        return samples;
    }""",args.samples)
    s=player.state()
    elapsed, draws, triangles, ratios=zip(*raw)
    assert 0 < min(draws) and 0 < min(triangles)
    assert s['graphics']['mode']==args.quality
    assert player.page.evaluate("document.querySelector('#canvas canvas').getContext('webgl2').getError()")==0
    readings=dict(position=s['position'], yaw=s['cameraYaw'], vehicle=s['vehicle'],
                  viewportScale=round(statistics.median(ratios),3),
                  medianFrameMs=round(statistics.median(elapsed),2),
                  p95FrameMs=round(sorted(elapsed)[math.ceil(len(elapsed)*.95)-1],2),
                  medianDraws=statistics.median(draws),medianTriangles=statistics.median(triangles),
                  memory=s['memory'],samples=len(raw))
    profile['scenes'][label]=readings
    player.capture(args.label+'-'+label)
    print(label,readings,flush=True)
    (OUTPUT/f'{args.label}-profile.json').write_text(json.dumps(profile,indent=2)+'\n')


with game_page(args.width,args.height,scale=args.scale) as page:
    player=Player(page)
    profile['browser']=page.context.browser.version
    profile['renderer']=page.evaluate("""() => {
        const gl=document.querySelector('#canvas canvas').getContext('webgl2');
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
    }""")
    print(profile,flush=True)
    player.tap('#graphics-open')
    player.tap(f'[data-quality="{args.quality}"]')
    player.tap(f'[data-time="{args.light}"]')
    player.tap('#graphics-done')
    player.tap('#start')
    page.wait_for_function("!document.querySelector('#toast').classList.contains('show')",timeout=90000)
    measure(player,'marina')
    player.walk(('x',3.2),('z',-99))
    player.tap('#interact')
    assert player.state()['vehicle']
    measure(player,'sedan')
    player.tap('#interact')
    player.walk(('z',-109),('x',-25),('z',-126))
    look_at(player,math.pi)
    measure(player,'pier')
    look_at(player,0)
    player.walk(('z',-109),('x',-36),('z',-72),('x',-54),('z',-65))
    measure(player,'market')
    player.walk(('z',-72),('x',0),('z',-36))
    measure(player,'downtown')
    print('Finished controlled software-rendering sample. These timings do not predict phone FPS.',flush=True)

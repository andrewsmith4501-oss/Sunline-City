"""Exercise the visible graphics settings and the real draw buffer on small screens."""
import math

from browser_support import Player,game_page

SIZES=[(450,270),(640,360),(844,390),(320,568),(390,844)]
MODES=['battery','high','balanced','auto']
LIMITS={'battery':510000,'balanced':1090000,'high':2016000}
PICTURE="""() => {
  const canvas=document.querySelector('#canvas canvas');
  const gl=canvas.getContext('webgl2');
  const s=sunlineState();
  return {width:canvas.width,height:canvas.height,cssWidth:canvas.clientWidth,
          cssHeight:canvas.clientHeight,draws:s.frameDrawCalls,tris:s.frameTriangles,
          active:s.graphics.active,ratio:s.renderRatio,err:gl.getError(),lost:gl.isContextLost()};
}"""


def check_size(page,width,height):
    page.wait_for_function("""([w,h])=>{
      const c=document.querySelector('#canvas canvas'),s=sunlineState();
      return c.width===Math.floor(w*s.renderRatio) && c.height===Math.floor(h*s.renderRatio)
        && c.clientWidth===w && c.clientHeight===h;
    }""",arg=[width,height])
    s=page.evaluate(PICTURE)
    assert s['draws']>0 and s['tris']>0 and s['err']==0 and not s['lost'],s
    assert s['width']*s['height']<=LIMITS[s['active']],s
    assert s['width']==math.floor(width*s['ratio']),s
    return s


def reachable(page,selectors):
    for selector in selectors:
        button=page.locator(selector)
        button.scroll_into_view_if_needed()
        issue=button.evaluate("""el=>{
            const r=el.getBoundingClientRect();
            const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            return !el.contains(hit)||r.top<-.5||r.bottom>innerHeight+.5||
                r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+2;
        }""")
        assert not issue,(selector,page.viewport_size,button.bounding_box())


def simulation(player):
    s=player.state()
    return {k:s[k] for k in ('gameSeconds','phase','vehicle','position','cash','story','traffic',
                              'signalNS','wanted','raceTime','completed','snacks','carPaint')}


with game_page(640,360,scale=2) as page:
    p=Player(page)
    save=dict(cash=615,completed=5,snacks=3,discovered=['market','gardens'],
              homeOwned=True,homeActive=False,paintUnlocked=True,paintIndex=1,
              story=dict(checkpoint='spire',endings=[],muted=True))
    page.evaluate("s=>localStorage.setItem('sunline-v1',JSON.stringify(s))",save)
    p.reload()
    assert p.state()['carPaint']==0x625a91
    assert p.state()['graphics']['mode']=='auto'
    page.wait_for_function("document.getElementById('cache-label')?.classList.contains('ready')")
    paused=simulation(p)
    for width,height in SIZES:
        page.set_viewport_size(dict(width=width,height=height))
        check_size(page,width,height)
        reachable(page,['#start','#graphics-open'])
        assert page.locator('#cache-label').inner_text()=='Offline ready'
        p.capture(f'launch-{width}x{height}')
        p.tap('#graphics-open')
        assert page.locator('#graphics-panel').is_visible()
        reachable(page,['#graphics-done','#graphics-close']+
            [f'[data-quality="{m}"]' for m in MODES]+[f'[data-time="{h}"]' for h in ['day','night','sunset','live']])
        p.capture(f'video-{width}x{height}')
        p.tap('#graphics-close')
        assert simulation(p)==paused
        print('Title and settings',width,height,'OK',flush=True)
    page.set_viewport_size(dict(width=640,height=360))
    p.tap('#graphics-open')
    modes={}
    for m in MODES:
        p.tap(f'[data-quality="{m}"]')
        assert p.state()['graphics']['mode']==m
        assert page.locator('[data-quality][aria-pressed="true"]').count()==1
        modes[m]=check_size(page,640,360)['width']
        assert simulation(p)==paused
    assert modes['battery']<modes['balanced']<modes['high']
    p.tap('[data-quality="balanced"]')
    p.tap('#graphics-done')
    print('Real drawing buffers at DPR 2',modes,flush=True)
    captures=set()
    for light,expected in [('day',12.3),('night',22),('sunset',17.7),('live',17.7)]:
        p.tap('#graphics-open')
        p.tap(f'[data-time="{light}"]')
        p.tap('#graphics-done')
        page.wait_for_function('h=>Math.abs(sunlineState().hour-h)<.0001',arg=expected)
        assert simulation(p)==paused
        assert check_size(page,640,360)['err']==0
        if light!='live':
            frame=page.screenshot()
            assert frame not in captures
            captures.add(frame)
            p.capture('harbor-'+light)
    assert page.evaluate("JSON.parse(localStorage.getItem('sunline-v1'))")==save
    p.tap('#start')
    page.wait_for_function('sunlineState().gameSeconds>1')
    p.tap('#pause')
    before=simulation(p)
    p.tap('#graphics-open')
    for quality in ['battery','balanced','high']:
        p.tap(f'[data-quality="{quality}"]')
        assert simulation(p)==before
    p.tap('[data-time="night"]')
    page.keyboard.press('Escape')
    assert not p.state()['playing']
    assert simulation(p)==before
    p.tap('#start')
    page.wait_for_function('t=>sunlineState().gameSeconds>t+.42',arg=before['gameSeconds'])
    assert p.state()['hour']==22
    p.capture('high-night-hud')
    p.reload(offline=True)
    s=p.state()
    assert s['graphics']['mode']=='high' and s['graphics']['time']=='night',s['graphics']
    assert s['story']['checkpoint']=='spire' and s['carPaint']==0x625a91
    assert page.evaluate("JSON.parse(localStorage.getItem('sunline-v1'))")==save
    assert check_size(page,640,360)['width']==1280
    print('PASS Quality and sky settings, paused simulation, controls, versioned offline resources and unchanged save.')

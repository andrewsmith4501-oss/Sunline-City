"""Deliberate context loss on an offline page, separate from ordinary WebGL checks."""
from browser_support import Player,game_page


def session(p):
    s=p.state()
    return {k:s[k] for k in ('gameSeconds','position','traffic','wanted','cash','snacks','story',
                             'health','vehicle','completed','carPaint','discovered')}


with game_page(640,360) as page:
    p=Player(page)
    page.wait_for_function("document.getElementById('cache-label').classList.contains('ready')")
    fixture=dict(cash=513,completed=6,snacks=2,homeOwned=True,homeActive=False,
                 discovered=['market','northline'],paintIndex=3,paintUnlocked=True,
                 story=dict(checkpoint='spire',endings=['live'],muted=True))
    page.evaluate("s=>localStorage.setItem('sunline-v1',JSON.stringify(s))",fixture)
    p.reload(offline=True)
    p.tap('#start')
    page.keyboard.down('w')
    page.wait_for_function('sunlineState().position.z>-105.9')
    assert page.evaluate("""()=>{
        const surface=document.querySelector('#canvas canvas');
        const gl=surface.getContext('webgl2');
        window.lossTest=gl.getExtension('WEBGL_lose_context');
        window.graphicsEvents=[];
        for(const type of ['webglcontextlost','webglcontextrestored'])
          surface.addEventListener(type,e=>window.graphicsEvents.push([type,e.isTrusted]));
        if(!window.lossTest)return false;
        window.lossTest.loseContext();return true;
    }""")
    page.wait_for_function("!sunlineState().playing && !document.getElementById('error').hidden")
    page.keyboard.up('w')
    before=session(p)
    assert not any(p.state()['controls'].values())
    page.wait_for_timeout(750)
    assert session(p)==before
    p.capture('context-lost')
    page.evaluate('lossTest.restoreContext()')
    page.wait_for_function("""()=>{
        const gl=document.querySelector('#canvas canvas').getContext('webgl2');
        return document.getElementById('error').hidden&&!gl.isContextLost()&&
               sunlineState().frameDrawCalls>0;
    }""",timeout=90000)
    assert page.evaluate('graphicsEvents')==[['webglcontextlost',True],['webglcontextrestored',True]]
    assert not p.state()['playing']
    assert session(p)==before
    assert page.locator('#cache-label').inner_text()=='Offline ready'
    p.tap('#start')
    page.wait_for_function('t=>sunlineState().gameSeconds>t+.62',arg=before['gameSeconds'])
    assert p.state()['position']==before['position']
    assert p.state()['frameTriangles']>5000
    assert page.evaluate("document.querySelector('#canvas canvas').getContext('webgl2').getError()")==0
    assert page.evaluate("JSON.parse(localStorage.getItem('sunline-v1'))")==fixture
    p.capture('context-restored')
    print('PASS Intentional WebGL loss offline, frozen simulation, restore, no drift and unchanged player save.')

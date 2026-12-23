"""Resume a final handoff at a purchased safehouse and check short-screen staging."""
from browser_support import Player, game_page

with game_page(450,270) as page:
    player = Player(page)
    save = dict(cash=225, completed=0, homeOwned=True, homeActive=True, paintUnlocked=True,
                paintIndex=2, snacks=4, discovered=['spire','northline'],
                story={'checkpoint':'northline', 'endings':[], 'muted':True})
    page.evaluate("(s) => localStorage.setItem('sunline-v1', JSON.stringify(s))", save)
    player.reload()
    s = player.state()
    assert s['position']=={'x':-72,'z':69} and s['story']['checkpoint']=='northline',s
    assert s['phase']=='meet' and s['story']['muted']
    player.tap('#start')
    player.tap('#story')
    player.action('start')
    assert player.state()['story']['relayTime']==0
    player.walk(('z',72),('x',-90),('z',79))
    player.tap('#interact')
    player.action('crowd')
    s = player.state()
    assert s['cash']==400 and s['completed']==1 and s['story']['endings']==['crowd'],s
    for width,height in ((450,270),(390,844),(844,390)):
        page.set_viewport_size({'width':width,'height':height})
        page.wait_for_timeout(350)
        assert page.locator('#sidejobs').is_hidden()
        assert page.locator('#story-panel').is_visible()
        assert page.locator('#story-panel .story-scroll').evaluate(
            "e => e.scrollHeight <= e.clientHeight+1"), (width,height)
        player.capture(f'broadcast-{width}x{height}')
    player.action('close')
    assert page.locator('#story').is_visible()
    player.reload(offline=True)
    s=player.state()
    assert s['position']=={'x':-72,'z':69} and s['story']['checkpoint']=='complete'
    assert s['cash']==400 and s['completed']==1
    for field in ('homeOwned','homeActive','paintUnlocked','paintIndex','snacks','discovered'):
        assert s[field]==save[field],(field,s)
    print('PASS Safehouse spawn, court checkpoint, finale framing, saved ending and offline launch.',flush=True)

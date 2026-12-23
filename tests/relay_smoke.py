"""Restore a Gardens checkpoint and make the final run using two continuous touches."""
from browser_support import Player, game_page
from story_smoke import LEGACY, PARK

with game_page() as page:
    player=Player(page)
    checkpoint=dict(LEGACY,cash=590,story={'checkpoint':'gardens','endings':[],'muted':False})
    page.evaluate("(s) => localStorage.setItem('sunline-v1',JSON.stringify(s))",checkpoint)
    player.reload()
    player.tap('#start')
    player.tap('#story')
    player.action('start')
    player.walk(('z',36),('x',54),('z',43))
    player.tap('#interact')
    player.action('accept')
    assert player.state()['story']['relayTime']>0
    player.touch_path(*PARK)
    page.wait_for_function('sunlineState().story.screen!==""', timeout=30000)
    s=player.state()
    assert s['story']['checkpoint']=='northline' and s['story']['screen']=='talk',s
    assert s['cash']==590
    player.action('crowd')
    assert player.state()['cash']==765 and player.state()['completed']==4
    player.capture('relay-touch')
    print('PASS Continuous two-touch route, full reward, no teleport.',flush=True)

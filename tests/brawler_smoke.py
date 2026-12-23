"""Clear the entire original brawler challenge, including its reward and save."""
from browser_support import Player, game_page

with game_page() as page:
    player = Player(page)
    player.tap('#start')
    player.tap('#challenge')
    assert player.state()['phase']=='brawl'
    assert page.locator('#story').is_hidden()
    player.walk(('z',-36),('x',72),('z',-34))
    for _ in range(150):
        if player.state()['phase']!='brawl':
            break
        page.keyboard.press('f')
        page.wait_for_timeout(160)
    final=player.state()
    assert final['cash']==100 and final['completed']==1 and final['phase']=='meet',final
    player.capture('brawler-cleared')
    player.reload()
    assert player.state()['cash']==100 and player.state()['completed']==1
    print('PASS All three opponents, $100, one job and persisted balance.',flush=True)

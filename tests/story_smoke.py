"""Third Bell acceptance. Complete both endings, second pass offline with touch only."""
from browser_support import Player, game_page

LEGACY = dict(cash=365, completed=3, discovered=['marina','market','gardens'],
              snacks=2, homeOwned=True, homeActive=False, paintUnlocked=True, paintIndex=1)
PIER = [('z',-116),('x',-25),('z',-130)]
MARKET = [('z',-109),('x',-36),('z',-72),('x',-54),('z',-65)]
TOWER = [('z',-72),('x',0),('z',0),('x',18),('z',5.5)]
GARDENS = [('z',0),('x',36),('z',36),('x',54),('z',43)]
PARK = [('z',36),('x',-72),('z',72),('x',-90),('z',79)]


def run(page):
    player = Player(page)
    state, tap, action = player.state, player.tap, player.action

    def check(stop, earned, jobs=0, screen=''):
        s = state()
        p = s['story']
        assert (p['checkpoint'], p['screen']) == (stop, screen), s
        assert (s['cash'],s['completed']) == (LEGACY['cash']+earned, LEGACY['completed']+jobs), s
        for field in ('snacks','discovered','homeOwned','homeActive','paintUnlocked','paintIndex'):
            assert s[field]==LEGACY[field], (field,s)
        assert not p['memoryOnly'], s
        print('OK', stop, screen or s['phase'], 'cash', s['cash'], 'jobs', s['completed'],
              'endings', p['endings'], flush=True)

    def talk(name):
        s = state()
        assert s['story']['canInteract'] and not s['vehicle'], s
        tap('#interact')
        assert name in page.locator('#story-title').inner_text(), state()

    # The only save fixture is an unmodified 0.5 data schema in this disposable context.
    page.evaluate("(s) => localStorage.setItem('sunline-v1',JSON.stringify(s))", LEGACY)
    player.reload()
    check('marina',0)
    tap('#start')
    tap('#explore')
    tap('#story')
    assert page.locator('.story-itinerary li').count()==5
    assert page.locator('.story-itinerary li.next').inner_text().find('Bayview Pier')>=0
    player.capture('story-journal')
    action('start')
    assert state()['phase']=='story' and not state()['exploreMode']
    page.keyboard.press('b')
    page.keyboard.press('m')
    tap('#interact')    # Can't accept the courier or advance the story from here.
    assert state()['phase']=='story' and not state()['servicesOpen']
    check('marina',0)
    player.walk(*PIER)
    talk('Inez')
    player.capture('story-inez')
    action('accept')
    check('market',0)
    player.walk(*MARKET)
    talk('Sol')
    player.capture('story-sol')
    action('accept')
    check('spire',100)
    page.keyboard.press('j')
    action('suspend')
    assert state()['phase']=='meet'
    tap('#services')
    assert state()['servicesOpen']
    tap('#service-close')
    player.reload()
    check('spire',100)
    assert state()['phase']=='meet' and state()['position']['z']==-107
    tap('#start')
    page.keyboard.press('j')
    action('start')
    player.walk(('z',0),('x',18),('z',5.5))
    talk('Sol')
    action('note-1')   # Bad first note, followed by a complete retry.
    check('spire',100,screen='miss')
    player.capture('story-miss')
    action('retry')
    action('note-0')
    assert state()['story']['noteIndex']==1
    player.capture('story-tuning')
    page.keyboard.press('3')
    action('note-1')
    check('gardens',225)
    player.walk(*GARDENS)
    talk('Sol')
    action('accept')
    assert state()['story']['target']=='northline'
    tap('#story')
    left = state()['story']['relayTime']
    assert 0 < left <= 55
    page.wait_for_timeout(1100)
    assert state()['story']['relayTime']==left
    action('close')
    page.keyboard.press('Escape')
    paused = state()['story']['relayTime']
    assert not state()['playing']
    page.wait_for_timeout(600)
    assert state()['story']['relayTime']==paused
    tap('#start')
    player.capture('story-relay')
    print('Journal and pause stopped the clock. Waiting for a genuine timeout.',flush=True)
    page.wait_for_function("sunlineState().story.screen==='lost'",timeout=430000)
    check('gardens',225,screen='lost')
    player.capture('story-timeout')
    action('retry')
    assert state()['story']['relayTime']>50
    player.walk(*PARK,allow_dialog=True)
    check('northline',225,screen='talk')
    player.capture('story-finale')
    action('tape')
    check('complete',400,1,screen='ending')
    assert state()['story']['endings']==['tape']
    player.capture('story-tape')
    action('close')
    assert state()['phase']=='meet'
    player.reload(offline=True)
    check('complete',400,1)
    assert state()['story']['endings']==['tape']
    tap('#start')
    tap('#story')
    action('sound')
    assert state()['story']['muted']
    action('replay')
    print('Starting a fully offline, touch-only replay.',flush=True)
    check('marina',400,1)
    for route, name, next_stop in [(PIER,'Inez','market'),(MARKET,'Sol','spire'),
                                   (TOWER,'Sol','gardens'),(GARDENS,'Sol','gardens')]:
        player.walk(*route,touch=True)
        talk(name)
        if route==TOWER:
            for index in (0,2,1):
                action('note-'+str(index))
        else:
            action('accept')
        check(next_stop,400,1)
    player.touch_path(*PARK)
    check('northline',400,1,screen='talk')
    action('crowd')
    check('complete',400,1,screen='ending')
    assert state()['story']['endings']==['tape','crowd']
    player.capture('story-crowd')
    action('journal')
    assert page.locator('.ending-log').inner_text().count('✓')==2
    player.reload(offline=True)
    check('complete',400,1)
    assert state()['story']['endings']==['tape','crowd'] and state()['story']['muted']
    print('PASS Third Bell. Both endings, true timeout, retries, 0.5 migration, offline touch replay.',flush=True)


if __name__=='__main__':
    with game_page() as page:
        run(page)

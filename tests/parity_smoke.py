"""Compare running simulations at identical Playwright clock ticks. No performance claims."""
from browser_support import Player,game_page

def sample(mode):
    with game_page(480,320) as page:
        p=Player(page)
        page.clock.install(time='2026-03-01T00:00:00Z')
        # Reload with the Playwright clock installed before the animation loop starts.
        p.reload()
        p.tap('#graphics-open')
        p.tap(f'[data-quality="{mode}"]')
        p.tap('#graphics-done')
        assert p.state()['graphics']['active']==mode
        page.clock.pause_at('2026-03-01T00:05:00Z')
        page.clock.fast_forward(96)
        page.keyboard.press('Escape')
        assert p.state()['playing']
        page.keyboard.down('w')
        page.keyboard.down('Shift')
        snapshots=[]
        for tick in range(40):
            if tick==9:
                page.keyboard.up('Shift')
                page.keyboard.up('w')
                page.keyboard.down('d')
            if tick==13:
                page.keyboard.up('d')
            page.clock.fast_forward(160)
            if tick in (0,7,11,26,39):
                s=p.state()
                snapshots.append({k:s[k] for k in ('position','traffic','gameSeconds','signalNS','health',
                    'phase','cash','cameraYaw','carPaint','wanted','impactCount','discovered','story')})
        assert len(snapshots[-1]['traffic'])==9 and snapshots[-1]['gameSeconds']>5
        assert snapshots[0]['traffic']!=snapshots[-1]['traffic']
        assert snapshots[0]['position']!=snapshots[-1]['position']
        print(mode,[(round(s['gameSeconds'],3),s['position']) for s in snapshots],flush=True)
        return snapshots

baseline=sample('battery')
assert baseline==sample('balanced')
assert baseline==sample('high')
print('PASS Five matched clock samples across three quality settings, including all nine moving traffic cars.')

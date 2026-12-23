"""Isolated Chromium with a loopback-only game server and real player input."""
import functools
import math
import os
import threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'test-results'
LAUNCH_ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
               '--enable-unsafe-swiftshader', '--disable-dev-shm-usage']


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def game_page(width=480, height=320, *, base=None, directory=ROOT, scale=1):
    """A new browser profile for each run. Always release the HTTP server and browser."""
    OUTPUT.mkdir(exist_ok=True)
    server = None
    if not base:
        serve = functools.partial(QuietHandler, directory=str(directory))
        server = ThreadingHTTPServer(('127.0.0.1', 0), serve)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                         headless=True, args=LAUNCH_ARGS)
            try:
                context = browser.new_context(viewport={'width': width, 'height': height},
                                              device_scale_factor=scale, is_mobile=True, has_touch=True)
                page = context.new_page()
                page.set_default_timeout(45000)
                errors = []
                def record(exc):
                    errors.append(str(exc))
                    print(getattr(exc, 'stack', '') or str(exc),flush=True)
                page.on('pageerror', record)
                page.on('console', lambda msg: record(msg.text) if
                        msg.type == 'error' or 'WebGL: INVALID' in msg.text else None)
                page.goto(base, wait_until='networkidle')
                assert not errors, errors
                page.wait_for_function('typeof sunlineState === "function"')
                assert not errors, errors
                yield page
                assert not errors, errors
                print('No page errors, console errors or WebGL errors detected.', flush=True)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()


class Player:
    def __init__(self, page):
        self.page = page
        self.cdp = page.context.new_cdp_session(page)

    def state(self):
        return self.page.evaluate('sunlineState()')

    def tap(self, selector):
        self.page.tap(selector)

    def action(self, name):
        self.tap(f'#story-panel [data-action="{name}"]')

    def capture(self, name):
        self.page.screenshot(path=OUTPUT / (name+'.png'))

    def reload(self, offline=False):
        if offline:
            self.page.evaluate('navigator.serviceWorker.ready')
            self.page.context.set_offline(True)
        self.page.reload(wait_until='load' if offline else 'networkidle')
        self.page.wait_for_function('typeof sunlineState === "function"')

    def touch(self, points):
        self.cdp.send('Input.dispatchTouchEvent', {
            'type': 'touchStart' if points else 'touchEnd', 'touchPoints': points})

    def center(self, selector, number):
        r = self.page.locator(selector).bounding_box()
        return dict(x=r['x']+r['width']*.5, y=r['y']+r['height']*.5, id=number)

    def walk(self, *steps, touch=False, allow_dialog=False):
        """Hold physical keys or the touch stick to travel along each street."""
        for axis, target in steps:
            print('Moving', axis, target, 'touch' if touch else 'keys', flush=True)
            previous = None
            for attempt in range(200):
                s = self.state()
                if allow_dialog and s['story']['screen']:
                    return
                assert not s['story']['screen'] and s['playing'], s
                position = s['position'][axis]
                delta = target - position
                if abs(delta) < 1.5:
                    break
                if attempt % 14 == 0:
                    assert previous is None or abs(previous-position) > .05, ('blocked', axis, target, s)
                    previous = position
                dx = math.copysign(1, delta) if axis == 'x' else 0
                dz = math.copysign(1, delta) if axis == 'z' else 0
                yaw = s['cameraYaw']
                fwd = dx*math.sin(yaw) + dz*math.cos(yaw)
                right = -dx*math.cos(yaw) + dz*math.sin(yaw)
                key = ('w' if fwd>0 else 's') if abs(fwd)>abs(right) else ('d' if right>0 else 'a')
                if touch:
                    stick = self.center('#joystick', 1)
                    sprint = self.center('#sprint', 2)
                    self.touch([stick, sprint])
                    stick['x'] += right*41
                    stick['y'] -= fwd*41
                    self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [stick, sprint]})
                else:
                    self.page.keyboard.down('Shift')
                    self.page.keyboard.down(key)
                try:
                    if abs(delta) > 6:
                        self.page.wait_for_function(
                            """([a,t,sign]) => {
                                const s = sunlineState();
                                return s.story.screen || sign*(t-s.position[a]) < 1.1;
                            }""", arg=[axis, target, math.copysign(1, delta)],
                            timeout=max(40000, int(abs(delta)*2100)))
                    else:
                        self.page.wait_for_timeout(max(100, int(abs(delta)/8.2 * 820)))
                finally:
                    if touch:
                        self.touch([])
                    else:
                        self.page.keyboard.up(key)
                        self.page.keyboard.up('Shift')
            else:
                raise AssertionError((axis,target,self.state()))

    def touch_path(self, *steps):
        """Keep one thumb on Run, steer with the other and turn without stopping."""
        stick=self.center('#joystick',1)
        sprint=self.center('#sprint',2)
        self.touch([stick,sprint])
        try:
            assert self.page.locator('#sprint').evaluate("el=>el.classList.contains('held')"), \
                'A second thumb did not engage Run'
            for axis,goal in steps:
                s=self.state()
                if s['story']['screen']:
                    return
                p=s['position']
                delta=goal-p[axis]
                print('Holding Run, toward',axis,goal,'from',p,'clock',round(s['story']['relayTime'],2),flush=True)
                if abs(delta)<1.8:
                    continue
                dx=math.copysign(1,delta) if axis=='x' else 0
                dz=math.copysign(1,delta) if axis=='z' else 0
                yaw=s['cameraYaw']
                thumb=dict(stick,x=stick['x']+(-dx*math.cos(yaw)+dz*math.sin(yaw))*42,
                           y=stick['y']-(dx*math.sin(yaw)+dz*math.cos(yaw))*42)
                self.cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[thumb,sprint]})
                self.page.wait_for_function("""([axis,t,sign])=>{
                    const s=sunlineState();
                    return s.story.screen || sign*(t-s.position[axis])<=1.75;
                }""",arg=[axis,goal,math.copysign(1,delta)],timeout=max(50000,int(abs(delta)*2300)))
            print('End of touch path',self.state()['position'],flush=True)
        finally:
            self.touch([])

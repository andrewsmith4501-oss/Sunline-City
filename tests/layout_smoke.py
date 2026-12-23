"""Use mobile viewports at short, portrait, landscape and tablet sizes."""
from browser_support import Player, game_page

SIZES = [(450,270), (480,320), (667,375), (844,390), (896,414), (960,540),
         (320,568), (375,667), (390,844), (430,932), (768,1024), (1024,768)]
HUD = ['#story','#pause','#joystick','#attack','#interact','#sprint',
       '#challenge','#circuit','#explore','#services','#minimap','#mission']
SHEET = ['#story-close','#story-sound','.story-buttons button','.story-scroll']
MEASURE = """selectors => {
  const failures=[];
  const boxes = selectors.map(selector => {
    const element = document.querySelector(selector);
    const r = element.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.left < -0.5 || r.top < -0.5 ||
        r.right > innerWidth+0.5 || r.bottom > innerHeight+0.5) failures.push('offscreen '+selector);
    if (element.matches('button')) {
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if (!element.contains(hit)) failures.push('obscured '+selector);
    }
    return {selector,r};
  });
  for (let i=0;i<boxes.length;i++) for (const b of boxes.slice(i+1)) {
    const a=boxes[i];
    const x=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left);
    const y=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
    if (x>1 && y>1) failures.push(a.selector+' overlaps '+b.selector+' by '+x+' x '+y);
  }
  return failures;
}"""


def run(page):
    player = Player(page)
    failed=[]
    player.tap('#start')
    for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_function("([w,h])=>innerWidth===w && innerHeight===h",arg=[w,h])
        issues=page.evaluate(MEASURE,HUD)
        if issues or (w,h) in [(320,568),(390,844),(450,270),(844,390)]:
            player.capture(f'layout-{w}x{h}')
        player.tap('#story')
        issues.extend(page.evaluate(MEASURE,SHEET))
        if issues or (w,h) in [(320,568),(390,844),(450,270),(844,390)]:
            player.capture(f'journal-{w}x{h}')
        assert page.locator('.story-itinerary li').count()==5
        player.tap('#story-close')
        if issues:
            failed.append((w,h,issues))
        print(f'{w}x{h}', issues or 'OK',flush=True)
    assert not failed,failed


if __name__=='__main__':
    with game_page(450,270) as page:
        run(page)

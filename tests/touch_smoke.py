"""Multi-touch regression in the street and in a parked sedan. All input is delivered by Chromium."""
from browser_support import Player,game_page


def drag(p, steer=0):
    yaw=p.state()['cameraYaw']
    stick=p.center('#joystick',1)
    look=dict(x=357,y=181,id=2)
    assert p.page.evaluate("""pt=>document.elementFromPoint(pt.x,pt.y)===
        document.querySelector('#canvas canvas')""",look)
    p.touch([stick,look])
    stick['x']+=steer
    stick['y']-=42
    look['x']-=66
    look['y']+=8
    p.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[stick,look]})
    p.page.wait_for_function("""yaw=>{const s=sunlineState();return s.controls.stick &&
        s.controls.look && s.cameraYaw-yaw>.27}""",arg=yaw)
    return stick,look


def released(p):
    controls=p.state()['controls']
    assert not any(controls.values()),controls
    assert p.page.locator('#knob').evaluate("el=>!el.style.transform")


with game_page(640,360) as page:
    p=Player(page)
    p.tap('#start')
    start=p.state()
    stick,look=drag(p)
    page.wait_for_function('z=>sunlineState().position.z>z+1.1',arg=start['position']['z'])
    s=p.state()
    assert s['position']['x']>0 and s['cameraYaw']>.27
    p.capture('two-fingers')
    # Let go of only the look finger. Movement must continue until the stick lifts.
    p.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[look]})
    page.wait_for_function('!sunlineState().controls.look && sunlineState().controls.stick')
    page.wait_for_function('z=>sunlineState().position.z>z+.45',arg=s['position']['z'])
    p.touch([])
    released(p)
    before=p.state()
    page.wait_for_function('t=>sunlineState().gameSeconds>t+.45',arg=before['gameSeconds'])
    assert p.state()['position']==before['position']
    assert p.state()['cameraYaw']==before['cameraYaw']
    print('PASS Simultaneous steer/look, independent finger release and no drift.',flush=True)
    # A native cancellation can arrive with no more pointer updates.
    drag(p)
    p.cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
    released(p)
    print('PASS Native two-pointer cancellation.',flush=True)

    p.reload()
    p.tap('#start')
    p.walk(('x',3.2),('z',-99))
    p.tap('#interact')
    car=p.state()
    assert car['vehicle']
    stick,look=drag(p,steer=11)
    page.wait_for_function("""yaw=>{
      const s=sunlineState();return s.speed>2.5 && s.vehicleYaw<yaw-.06
      && s.controls.stick && s.controls.look;
    }""",arg=car['vehicleYaw'])
    # In a car, lift the steering hand first and leave the camera under control.
    p.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[stick]})
    page.wait_for_function('!sunlineState().controls.stick && sunlineState().controls.look')
    locked=p.state()
    look['x']+=24
    p.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[look]})
    page.wait_for_function('yaw=>sunlineState().cameraYaw<yaw-.1',arg=locked['cameraYaw'])
    assert abs(p.state()['vehicleYaw']-locked['vehicleYaw'])<.002
    p.touch([])
    released(p)
    page.wait_for_function('Math.abs(sunlineState().speed)<.07')
    s=p.state()
    assert abs(s['vehicleYaw']-locked['vehicleYaw'])<.002 and s['vehicle']
    p.capture('two-fingers-car')
    print('PASS Real car acceleration, steering, camera movement and independent stick release.',flush=True)

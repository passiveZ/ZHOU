"""Solve the public lamp readings, play the campaign, and exercise WebGL and fallback controls."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import combinations
from pathlib import Path
from threading import Thread
import io
import os
import re
import shutil

from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def tap(t, name):
    t.locator(f'#stage [data-do="{name}"]').first.tap()


def close(t, last=True):
    buttons = t.locator('dialog[open] .actions button')
    (buttons.last if last else buttons.first).click()


def fit(t, scene):
    assert t.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth&&
        [...document.querySelectorAll('.shBar,.shDials,.shGlass,.shEntry,.shLamp,.shChoices,dialog[open]')]
        .every(v=>v.clientWidth+1>=v.scrollWidth)"""), scene
    if os.getenv('SHOTS'):
        t.screenshot(path=os.environ['SHOTS']+scene+'.png', full_page=True)


def hit_test(t):
    # Every numbered plate can be reached on a phone even at the board corners.
    t.locator('#shWorld').scroll_into_view_if_needed()
    result = t.evaluate("""()=>[...document.querySelectorAll('.shPin')].flatMap(v=>{
       const r=v.getBoundingClientRect(),a=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return a?.closest('.shPin')===v||r.y<0||r.bottom>innerHeight?[]:[v.innerText]
    })""")
    assert not result, result


def snapshot(t):
    return t.locator('.shPin').evaluate_all("""a=>a.map(v=>[v.style.left,v.style.top])""")


def lights(t):
    """Read only the lamp labels and the displayed quota. Enumerate people independently."""
    people = t.locator('.shPin').count()
    amount = int(t.locator('#shRedCount').inner_text().split('/')[-1])
    options = list(combinations(range(1, people+1), amount))
    readings = []
    lamps = t.locator('.shLamp')
    for i in range(lamps.count()):
        tap(t, f'shLamp:{i}')
        row = lamps.nth(i)
        expect(row).to_have_attribute('aria-pressed', 'true')
        label = row.get_attribute('aria-label')
        kind, members, result = label.split('，')
        group = set(map(int, re.findall(r'\d+', members)))
        assert len(group) >= 2
        assert group == {int(x) for x in t.locator('.shPin.shLit span').all_text_contents()}
        assert members in t.locator('#shPlate').inner_text()
        if result.endswith('数'):
            options = [a for a in options if len(group.difference(a)) % 2 == int(result == '奇数')]
            expect(t.locator('.shMist')).to_have_text('雾')
        else:
            value = int(result.split(' ')[0])
            options = [a for a in options if len(group.difference(a)) == value]
            expect(t.locator('.shGlass i:not(.shMist)')).to_have_count(value)
        readings.append((kind, members, result))
    assert len(options) == 1, (readings, options)
    return options[0], readings


def submit(t, choices):
    tap(t, 'shFake')
    for num in choices:
        tap(t, f'shMark:{num-1}')
    tap(t, 'shSubmit')
    close(t)
    expect(t.locator('.shOutcome')).to_be_visible()


def invite(t):
    tap(t, 'shShare')
    data = t.locator('#shText').input_value()
    assert re.search(r'https://passivez.github.io/ZHOU/last-train/#shadow=[1-9]\d{5}$', data)
    if os.getenv('SCAN_QR'):
        import zxingcpp
        from PIL import Image
        raw = t.locator('#shQR').screenshot()
        assert zxingcpp.read_barcode(Image.open(io.BytesIO(raw))).text == data.splitlines()[-1]
    fit(t, 'invite')
    close(t)
    return data


def tablet(browser, base, errors):
    # Exercise hardware mode, rotation, touch, focus, persistence and a lost context.
    t = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, reduced_motion='reduce')
    t.set_default_timeout(17000)
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(base)
    tap(t, 'shadow')
    fit(t, 'shelf')
    tap(t, 'shOpen:0')
    expect(t.locator('#shWorld canvas')).to_be_visible()
    expect(t.locator('#shSubmit')).to_be_disabled()
    expect(t.locator('#shTip')).to_be_disabled()
    expect(t.locator('.shPin')).to_have_count(5)
    hit_test(t)
    before = snapshot(t)
    tap(t, 'shRight')
    assert before != snapshot(t)
    tap(t, 'shLeft')
    assert before == snapshot(t)
    bounds = t.locator('#shWorld').bounding_box()
    x, y = bounds['x']+bounds['width']*.4, bounds['y']+bounds['height']*.55
    t.mouse.move(x, y)
    t.mouse.down()
    t.mouse.move(x+78, y+2, steps=4)
    t.mouse.up()
    assert before != snapshot(t)
    expect(t.locator('#shRedCount')).to_have_text('0 / 1')
    tap(t, 'shLamp:0')
    fit(t, 'first')
    tap(t, 'shHuman')
    tap(t, 'shMark:0')
    tap(t, 'shFake')
    tap(t, 'shMark:1')
    tap(t, 'shMark:2')
    expect(t.locator('.shRed span')).to_have_text('2')
    tap(t, 'shUndo')
    expect(t.locator('.shRed')).to_have_count(0)
    first_view = snapshot(t)
    t.tap('#home')
    expect(t.locator('.hallPrimary')).to_contain_text('无影站台')
    t.reload()
    tap(t, 'hallJump:0')
    assert first_view == snapshot(t)
    expect(t.locator('.shGreen')).to_have_count(1)
    tap(t, 'shRedo')
    expect(t.locator('.shRed span')).to_have_text('2')
    expect(t.locator('#shSubmit')).to_be_disabled()
    tap(t, 'shClear')
    tap(t, 'shUndo')
    expect(t.locator('.shGreen')).to_have_count(1)
    tap(t, 'shClear')
    tap(t, 'shFlat')
    expect(t.locator('.shGrid')).to_be_visible()
    hit_test(t)
    t.keyboard.press('v')
    expect(t.locator('canvas')).to_be_visible()
    t.keyboard.press('b')
    expect(t.locator('#shMeter')).to_have_text('2 / 2')
    tap(t, 'shPaper')
    expect(t.locator('dialog .shNoteLine')).to_have_count(2)
    close(t)
    tap(t, 'shHint')
    close(t, False)
    tap(t, 'shHint')
    close(t)
    single = t.locator('.shHint').inner_text()
    close(t)
    tap(t, 'shMark:2')
    tap(t, 'shHint')
    assert t.locator('.shHint').inner_text() == single
    close(t)
    tap(t, 'shSubmit')
    close(t, False)
    expect(t.locator('#shSubmit')).to_be_enabled()
    tap(t, 'shSubmit')
    close(t)
    expect(t.locator('.shDiff')).to_contain_text('按你的标记')
    expect(t.locator('.shOutcome')).to_contain_text('4 号')
    t.locator('.shSteps summary').first.tap()
    expect(t.locator('.shSteps details[open] p')).to_be_visible()
    tap(t, 'shRetry')
    submit(t, [4])
    expect(t.locator('.shOutcome .shMedals')).to_have_attribute('aria-label', '1 星')
    data = invite(t)
    assert '100204' in data and '4 号' not in data
    tap(t, 'shNew')
    close(t)
    tap(t, 'shFlat')
    answer, _ = lights(t)
    tap(t, 'shHint')
    close(t)
    close(t)
    submit(t, answer)
    expect(t.locator('.shOutcome .shMedals')).to_have_attribute('aria-label', '2 星')
    tap(t, 'shadow')
    expect(t.locator('.shLedger')).to_contain_text('2 / 27')
    tap(t, 'shOpen:8')
    t.set_viewport_size(dict(width=320, height=640))
    hit_test(t)
    tap(t, 'shFlat')
    t.set_viewport_size(dict(width=1366, height=768))
    tap(t, 'shLamp:6')
    fit(t, 'night')
    expect(t.locator('canvas')).to_be_visible()
    for _ in range(4):
        t.keyboard.press('ArrowRight')
        hit_test(t)
    if t.evaluate("""()=>{
        const gl=document.querySelector('#shWorld canvas').getContext('webgl2');
        if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
        const ext=gl.getExtension('WEBGL_lose_context');
        if(ext)ext.loseContext();
        return !!ext
    }"""):
        expect(t.locator('.shGrid')).to_be_visible()
        expect(t.locator('#shFlat')).to_be_disabled()
        expect(t.locator('#shMeter')).to_have_text('1 / 7')
    t.close()
    return data

def campaign(browser, base, errors):
    t = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True)
    t.set_default_timeout(14000)
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(base+'#shadow')
    tap(t, 'shOpen:0')
    expect(t.locator('#shFlat')).to_be_disabled()
    expect(t.locator('.shGrid')).to_be_visible()
    refs = []
    for k in range(9):
        expect(t.locator('.shPin')).to_have_count([5,6,7,8,8,9,10,11,12][k])
        hit_test(t)
        if k == 8:
            t.set_viewport_size(dict(width=320, height=640))
            hit_test(t)
        answer, facts = lights(t)
        refs.append(facts)
        assert sum(row[-1].endswith('数') for row in facts) == [0,0,0,0,1,1,1,2,2][k]
        if k == 8:
            fit(t, 'all')
        submit(t, answer)
        expect(t.locator('.shOutcome .shMedals')).to_have_attribute('aria-label', '3 星')
        assert len(t.locator('.shSteps summary').all_text_contents()) >= 2
        if k >= 3:
            assert t.locator('.shSteps details details').count()
        if k == 8:
            assert t.locator('.shSteps details details details').count()
            t.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
            expect(t.locator('.shProof')).to_contain_text('假设不成立')
            assert not re.search('undefined|NaN|null',t.locator('.shProof').inner_text())
            fit(t, 'chain')
        tap(t, 'shNext')
    expect(t.locator('#shCome')).to_be_disabled()
    fit(t, 'glass')
    for i in [0,1]:
        tap(t, f'shEnd:{i}')
        expect(t.locator('.shLast')).to_be_visible()
        tap(t, 'shFinal')
    tap(t, 'shGlassHint')
    close(t)
    tap(t, 'shTurn:0')
    expect(t.locator('#shConnection')).not_to_contain_text('刻槽 0 / 10')
    tap(t, 'shGlassReset')
    close(t)
    expect(t.locator('#shConnection')).to_contain_text('刻槽 0 / 10')
    # Expected solved paths: row 1 turns south then east then north,
    # row 3 turns north then east then south, visiting both central channels.
    goal = [['左右'], ['下左'], ['右下'], ['右下'], ['上右','下左'], ['左上'], ['左上'], ['上右'], ['右左']]
    def matches(v, names):
        return all('通'.join(name) in v or '通'.join(reversed(name)) in v for name in names)
    for i, names in enumerate(goal):
        btn = t.locator(f'[data-do="shTurn:{i}"]')
        for _ in range(4):
            if matches(btn.get_attribute('aria-label'), names):
                break
            btn.tap()
        assert matches(btn.get_attribute('aria-label'), names)
        if i == 3:
            old = t.locator('#shConnection').inner_text()
            t.reload()
            tap(t, 'shFinal')
            expect(t.locator('#shConnection')).to_have_text(old)
    expect(t.locator('#shCome')).to_be_enabled()
    fit(t, 'lit')
    tap(t, 'shEnd:2')
    t.locator('.shLetter summary').tap()
    expect(t.locator('.shLetter p').last).to_be_visible()
    tap(t, 'shadow')
    expect(t.locator('.shLedger')).to_contain_text('27 / 27')
    expect(t.locator('.shLedger')).to_contain_text('3 / 3')
    t.close()
    return refs


def shared(browser, base, errors, text, refs):
    ctx = browser.new_context(viewport=dict(width=375, height=667), has_touch=True, is_mobile=True)
    a = ctx.new_page()
    b = ctx.new_page()
    for t in (a,b):
        t.on('pageerror', lambda e: errors.append(str(e)))
        t.set_default_timeout(14000)
    a.bring_to_front()
    a.goto(base+'#shadow=100204')
    print('First invitation opened',flush=True)
    tap(a, 'shLamp:0')
    b.bring_to_front()
    b.goto(base+'#shadow=100204')
    tap(b, 'shMark:2')
    a.bring_to_front()
    tap(a, 'shMark:1')
    expect(a.locator('.shRed span')).to_have_text('3')
    tap(a, 'shClear')
    _, facts = lights(a)
    assert facts == refs[0]
    tap(a, 'shadow')
    tap(a, 'shFree')
    a.fill('#shCode','000204')
    close(a)
    expect(a.locator('dialog')).to_contain_text('六位数字')
    print('Tab sync verified',flush=True)
    a.fill('#shCode',text)
    a.keyboard.press('Enter')
    expect(a.locator('.shPlay .tag')).to_contain_text('自由 100204')
    tap(a, 'shadow')
    tap(a, 'shFree')
    a.fill('#shCode','900731')
    close(a)
    expect(a.locator('dialog')).to_contain_text('替换自由题')
    close(a,False)
    expect(a.locator('.shPlay .tag')).to_contain_text('自由 100204')
    a.goto(base+'#shadow=900731')
    close(a)
    print('Invitation switched',flush=True)
    answer, facts = lights(a)
    assert facts == refs[8]
    submit(a, answer)
    tap(a,'shadow')
    expect(a.locator('.shLedger')).to_contain_text('0 / 27')
    # Malformed saves cannot inject arbitrary labels, indices or UI state.
    a.evaluate("""()=>{const key='night-express-shadow-0';
      const v=JSON.parse(localStorage.getItem('night-express-shadow-9'));
      localStorage.setItem(key,JSON.stringify({...v,code:'100204',mask:4400}));
    }""")
    tap(a,'shOpen:0')
    expect(a.locator('#shRedCount')).to_have_text('0 / 1')
    print('Bad save rejected',flush=True)
    ctx.close()


def test_shadow():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1',0), Quiet) as web, sync_playwright() as p:
        Thread(target=web.serve_forever,daemon=True).start()
        base=os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        errors=[]
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        invite_text=tablet(browser,base,errors)
        browser.close()
        print('3D rendering, drag, recovery, QR, review and hints OK',flush=True)
        fallback=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-webgl'])
        refs=campaign(fallback,base,errors)
        print('All nine chapters, 27 stars and three endings on the 2D plan OK',flush=True)
        shared(fallback,base,errors,invite_text,refs)
        fallback.close()
        web.shutdown()
        assert not errors,errors
        print('Shadow OK - independent lamp solutions, two-device links, tab sync and fallback')


if __name__=='__main__':
    test_shadow()

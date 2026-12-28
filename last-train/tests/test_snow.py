"""Play the three fixed story maps with touch, then check seeded and failed routes."""
import os
import re
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright


def test_snow():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = os.getenv('GAME_URL', f'http://127.0.0.1:{server.server_port}/last-train/')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        context = browser.new_context(viewport={'width':390, 'height':844}, has_touch=True, is_mobile=True)
        page = context.new_page()
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def btn(name):
            return page.locator(f'[data-do="{name}"]').first

        def tap(name):
            btn(name).tap()

        def confirm():
            page.locator('dialog[open] button.hot').last.tap()

        def visible_ids():
            return page.locator('#stage .snMaybe').evaluate_all('a=>a.map(n=>Number(n.dataset.id))')

        def check(label, gameplay=False):
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),label
            assert page.evaluate("""()=>[...document.querySelectorAll('dialog[open],.snPlay button:not(.snNode),.snBoard,.snControl')].every(
                e=>e.scrollWidth<=e.clientWidth+1)"""), label
            if gameplay:
                assert page.evaluate("""()=>[...document.querySelectorAll('.snBoard button.snNode')].every(el=>{
                 const r=el.getBoundingClientRect();
                 return r.width>=40&&r.height>=40&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                })"""),label
                bottom=page.evaluate("document.querySelector('[data-do=snDrive]').getBoundingClientRect().bottom")
                assert bottom<=page.viewport_size['height']+1, (label,bottom)
            if os.getenv('SHOTS'):
                page.screenshot(path=os.environ['SHOTS']+label+'.png',full_page=True)

        page.goto(url)
        tap('snow')
        expect(page.locator('.snTicket')).to_have_count(3)
        check('snowhome')
        tap('snHelp')
        expect(page.locator('dialog')).to_contain_text('同一站')
        confirm()
        # Rehearsed only from the visible switch table, never read the hidden
        # location or an answer from JavaScript, storage or the page source.
        routes = [[4,1,1], [6,2,1,5,22], [42,6,5,17,2]]
        counts = [[5,2,1], [7,5,3,2,1], [9,5,5,2,1]]
        for level, path in enumerate(routes):
            w,h=[(390,844),(1366,768),(320,640)][level]
            page.set_viewport_size(dict(width=w, height=h))
            tap(f'snStart:{level}')
            expect(page.locator('button.snNode')).to_have_count([9,12,16][level])
            tap('snPlan')
            expect(page.locator('.snPlan')).to_contain_text('第 1')
            page.locator('#sheet').get_by_text('下一轮',exact=True).tap()
            expect(page.locator('.snPlan')).to_contain_text('第 2')
            check('timetable'+str(level))
            confirm()
            for turn,a in enumerate(path):
                tag=f'stop{level}{turn}'
                assert len(visible_ids())==counts[level][turn],tag
                expect(btn('snDrive')).to_be_disabled()
                assert page.locator('.snLocated').count()==0
                check(tag,True)
                if level==2 and turn==1:
                    expect(page.locator('.snRisk')).to_contain_text('暴雪')
                    expect(btn('snTool:2')).to_be_disabled()
                if level==1 and turn==1:
                    page.tap('#home')
                    expect(page.locator('.hallPrimary')).to_contain_text('雪线回声')
                    page.reload()
                    tap('hallJump:0')
                    expect(page.locator('.snTicker')).to_contain_text('第 2')
                if a>=16:
                    tap('snTool:'+str(a//16))
                touch='snPick:'+str(a%16)
                assert 'snCan' in btn(touch).get_attribute('class')
                tap(touch)
                before=visible_ids()
                tap('snPreview')
                expect(page.locator('.snPreview')).to_be_visible()
                assert len(before)==len(visible_ids())
                if 16<=a<32:
                    assert before==visible_ids()
                    assert page.locator('#stage .snSwitch').count()==0
                if level==0 and turn==0:
                    assert before==[0,2,3,4,5]
                    assert visible_ids()==[0,1,2,3,5]
                    check('preview',True)
                    tap('snPreview')
                    assert visible_ids()==before
                tap('snDrive')
            expect(page.locator('.snReport')).to_contain_text('截获红伞')
            expect(page.locator('.snHero')).to_contain_text('★★★')
            check('capture'+str(level))
            tap('snReplay:0')
            for step in range(len(path)):
                expect(page.locator('.snLocated')).to_have_count(1)
                expect(page.locator('.snReplay')).to_contain_text('到站回声')
                tap(f'snReplay:{step+1}')
            expect(page.locator('.snReplay')).to_contain_text('同站')
            check('replay'+str(level))
            tap('snCloseReview')
            if level<2:
                tap('snBack')
        tap('snFinal')
        expect(page.locator('.snHero')).to_contain_text('隐藏尾声')
        tap('snShare')
        text = page.input_value('#snCopy')
        assert text.count('★')==9
        assert text.endswith('/last-train/#snow')
        assert '红灯' not in text
        page.locator('#sheet .actions button').tap()
        tap('snBack')
        expect(page.locator('.snSub')).to_contain_text('9 / 9')
        tap('snStart:0')
        tap('snReset')
        confirm()
        # Remaining stationary at the depot cannot win.
        for turn in range(6):
            tap('snPick:7')
            tap('snDrive')
        expect(page.locator('.snHero')).to_contain_text('风雪封了山线')
        tap('snReplay:0')
        page.keyboard.press('ArrowRight')
        check('miss')
        tap('snCloseReview')
        tap('snReset')
        confirm()
        page.set_viewport_size(dict(width=375,height=667))
        tap('snPick:4')
        tap('snDrive')
        tap('snLog')
        expect(page.locator('.snLog[open]')).to_contain_text('松林、炭窑')
        page.locator('#sheet .actions button').tap()
        tap('snUndo')
        confirm()
        expect(btn('snUndo')).to_be_disabled()
        tap('snTip')
        expect(page.locator('.snAdvice')).to_be_visible()
        tap('snDrive')
        tap('snBack')
        expect(page.locator('.snSub')).to_contain_text('9 / 9')
        tap('snInput')
        page.fill('#snCode','000000')
        confirm()
        expect(page.locator('#sheet[open] input')).to_be_visible()
        page.fill('#snCode','412016')
        confirm()
        tap('snStart:2')
        seeded=visible_ids()
        tap('snBack')
        tap('snShare')
        msg=page.input_value('#snCopy')
        assert re.search(r'#snow=412016$',msg)
        page.locator('#sheet .actions button').tap()
        page.goto(url+'#snow=123456')
        tap('snStart:2')
        expect(page.locator('#sheet[open]')).to_contain_text('替换')
        page.locator('#sheet').get_by_text('继续旧班次',exact=True).tap()
        assert visible_ids()==seeded
        page.goto(url+'#snow=412016')
        tap('snStart:2')
        for i in range(8):
            tap('snTip')
            if i==0:
                confirm()
            expect(page.locator('.snAdvice')).to_be_visible()
            tap('snDrive')
            if page.locator('.snReport').count():
                break
        expect(page.locator('.snHero')).to_contain_text('★☆☆')
        page.goto(url+'#snow=123456')
        tap('snInput')
        page.fill('#snCode',msg)
        confirm()
        expect(page.locator('.snHero')).to_contain_text('412016')
        page.goto(url+'#snow')
        expect(page.locator('.snSub')).to_contain_text('9 / 9')
        assert not errors,errors
        print('Snow OK - touch, 3 routes, 9 stars, replay, loss, tools, resume, undo, guided win and sharing')
        browser.close()
        server.shutdown()


if __name__=='__main__':
    test_snow()

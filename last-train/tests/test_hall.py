"""Station navigation, search, small screens and resumable multi-mode saves."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
import shutil

from playwright.sync_api import sync_playwright, expect


def test_hall():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as pw:
        Thread(target=web.serve_forever, daemon=True).start()
        base = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(has_touch=True, is_mobile=True, reduced_motion='reduce')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def tap(cmd):
            page.locator(f'[data-do="{cmd}"]').first.tap()

        def close():
            page.locator('dialog[open] .actions button').last.tap()

        def fits():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.evaluate("""()=>[...document.querySelectorAll(
                '.hallMain>*,.hallTile,.hallRows button,dialog[open]')].every(
                    b=>b.scrollWidth<=b.clientWidth+1)""")

        page.goto(base)
        expect(page.locator('.hallPrimary')).to_have_attribute('href', 'classic.html')
        expect(page.locator('.hallTile')).to_have_count(12)
        for w, h in [(320, 640), (375, 667), (390, 844), (412, 915), (500, 650),
                     (766, 1024), (844, 390), (930, 720), (1366, 768), (1440, 900), (1920, 1080)]:
            page.set_viewport_size(dict(width=w, height=h))
            fits()
            if w > 860:
                assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+1'), w
        y = page.locator('.hallTabs').bounding_box()['y']
        for i, cmd in [(1, 'casebook'), (2, 'yard'), (3, 'story'), (4, 'cgDuel'), (5, 'hallEdit')]:
            tap(f'hallFilter:{i}')
            expect(page.locator(f'#hallMenu [data-do="{cmd}"]')).to_be_visible()
            assert abs(page.locator('.hallTabs').bounding_box()['y']-y)<1
        page.set_viewport_size({'width':320, 'height':640})
        tap('hallEdit')
        query = page.locator('#hallQuery')
        query.fill('不存在的线路')
        expect(page.locator('#hallList')).to_contain_text('没找到')
        query.fill('失物')
        page.tap('[data-fav="claim"]')
        query.fill('推理 牌')
        page.tap('[data-fav="cards"]')
        fits()
        close()
        expect(page.locator('.hallTile')).to_have_count(2)
        page.reload()
        tap('hallFilter:5')
        expect(page.locator('.hallTile')).to_have_count(2)
        tap('claim')
        tap('clJoin:732025')
        tap('clDevice:1')
        expect(page.locator('.clPaper')).to_be_visible()
        page.tap('#home')
        expect(page.locator('.hallPrimary')).to_contain_text('第零站')
        fits()
        tap('hallJump:0')
        expect(page.locator('.clPaper')).to_be_visible()
        page.tap('#home')
        tap('cards')
        expect(page.locator('.deckBoard button')).to_have_count(9)
        page.tap('#home')
        expect(page.locator('.hallPrimary')).to_contain_text('暗格牌局')
        tap('hallVisits')
        fits()
        expect(page.locator('.hallRows button')).to_have_count(2)
        page.tap('[data-saved="1"]')
        expect(page.locator('.clPaper')).to_be_visible()
        page.tap('#home')
        page.tap('.hallDay')
        page.wait_for_selector('#seats button', state='attached')
        page.keyboard.press('1')
        first = page.locator('h1').inner_text()
        page.tap('.brand')
        expect(page.locator('.hallPrimary')).to_contain_text('每日谜题')
        expect(page.locator('.hallDay')).to_contain_text('值班日历')
        fits()
        tap('hallJump:0')
        expect(page.locator('h1')).to_have_text(first)
        page.tap('.brand')
        page.wait_for_selector('.hallTabs')
        page.keyboard.press('/')
        query.fill('同题')
        query.press('Enter')
        expect(page.locator('#cgCode')).to_be_visible()
        page.tap('#home')
        tap('hallFilter:2')
        page.locator('.hallGrid button').filter(has_text='零号车厢').tap()
        expect(page.locator('#stage h2').first).to_contain_text('异常档案')
        page.tap('#home')
        tap('hallFilter:1')
        tap('casebook')
        tap('caseOpen:1')
        page.tap('#home')
        expect(page.locator('.hallPrimary')).to_contain_text('第 2 案')
        tap('hallFilter:1')
        tap('casebook')
        tap('caseOpen:2')
        page.tap('#home')
        expect(page.locator('.hallPrimary')).to_contain_text('第 3 案')
        tap('hallVisits')
        expect(page.locator('.hallRows button')).to_have_count(5)
        page.tap('[data-saved="1"]')
        expect(page.locator('.witness').first).to_be_visible()
        assert not errors, errors
        print('Station OK - 11 sizes, tabs, search, favorites and 5 resumable sessions')
        browser.close()
        web.shutdown()


if __name__ == '__main__':
    test_hall()

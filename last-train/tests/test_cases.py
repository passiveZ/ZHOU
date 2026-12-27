"""Solve all 12 cases using only evidence displayed to the user."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import itertools, os, re, shutil
from playwright.sync_api import sync_playwright

def solve(page):
    counts = set(map(int, re.findall(r'\d+', page.inner_text('.guessSheet h3'))))
    rows = page.locator('.witness,.guessSheet section:nth-child(2) .guide').all_inner_texts()
    def matches(ids, line):
        if '损坏' in line:
            return True
        seats = [int(y) for y in re.findall(r'0(\d)\s*号', line)]
        speaker = 0 if '热源' in line else seats.pop(0)
        count = len(set(seats) & ids)
        if '身份' in line:
            truth = (count == 1) == ('不同' in line)
        elif '等于' in line:
            truth = (count == int(re.search(r'等于(\d)', line)[1])) != ('不等于' in line)
        else:
            truth = (count == 1) == ('是伪人' in line)
        return truth == ((speaker in ids) == ('反向' in line))
    valid = [set(s) for n in counts for s in itertools.combinations(range(1, 6), n)
             if all(matches(set(s), line) for line in rows)]
    assert len(valid) == 1, (rows, valid)
    return valid[0]

def test_cases():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as host, sync_playwright() as p:
        Thread(target=host.serve_forever,daemon=True).start()
        url = os.getenv('GAME_URL', f'http://127.0.0.1:{host.server_port}/last-train/')
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        errors=[]
        page = browser.new_page(viewport={'width':390,'height':844})
        page.set_default_timeout(7000)
        page.on('pageerror', lambda e:errors.append(str(e)))
        page.goto(url)
        def press(command):
            page.locator(f'[data-do="{command}"]').first.click()
        press('detect')
        page.get_by_text('十二宗疑案', exact=True).click()
        for i in range(12):
            if i == 6:
                page.set_viewport_size({'width':1366,'height':768})
            press('caseOpen:'+str(i))
            if os.getenv('SHOTS') and i in (4, 10):
                page.screenshot(path=os.getenv('SHOTS')+str(i)+'.png')
            result=solve(page)
            for j in range(5):
                for _ in range(2 if j+1 in result else 1):
                    page.locator('.witness').nth(j).click()
            press('caseVerify')
            assert '已破案' in page.inner_text('h2')
            press('casebook')
        assert '36 / 36' in page.inner_text('#stage')
        press('caseOpen:11')
        press('caseReroll')
        page.locator('dialog .hot').click()
        press('caseHelp')
        page.locator('dialog button').last.click()
        assert '推导出' in page.inner_text('dialog')
        page.keyboard.press('Escape')
        press('casebook')
        page.locator('a[href="classic.html"]').click()
        page.wait_for_selector('#seats button',state='attached')
        page.keyboard.press('1')
        page.keyboard.press('m')
        assert '1 / 1' in page.inner_text('#quota')
        page.reload()
        assert '1 / 1' in page.inner_text('#quota')
        assert not errors, errors
        browser.close()
        host.shutdown()
        print('12 unique solutions read from the UI, 36 stars, reroll, hint and classic save OK')

if __name__=='__main__':
    test_cases()

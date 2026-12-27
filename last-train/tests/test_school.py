"""Complete all training steps using only screen text."""
import itertools
import os
from pathlib import Path
import re
import shutil
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread

from playwright.sync_api import sync_playwright, expect


def solve(p):
    q = p.inner_text('.scQuestion h3')
    guide = p.inner_text('.scQuestion div')
    seats = p.locator('.scSeat > span').all_inner_texts()
    target = int(re.search(r'0(\d)', p.inner_text('.scPrompt'))[1])-1
    if q.startswith('假设'):
        return int('是人类' in q)

    def fits(values):
        if not all(s == '未知' or (s == '伪人') == v for s, v in zip(seats, values)):
            return False
        if q.startswith('广播'):
            return sum(values) == int(re.search(r'有 (\d) 名',q)[1])
        speaker = int(q[0:2])-1
        s = q.split('「')[1].strip('」')
        ids = [int(i)-1 for i in re.findall(r'0(\d)\s*号',s)]
        k = sum(values[j] for j in ids)
        if s.startswith('我和'):
            k += values[speaker]
            right = k >= 1 if '至少' in s else k == 1
        elif s.startswith('这节'):
            total = int(re.search(r'有 (\d) 名',guide)[1])
            right = total > 1 if '不止' in s else total == 1
        elif s.startswith('如果'):
            right = not (not values[ids[0]] and not values[ids[1]])
        elif '身份' in s:
            right = (k == 1) == ('不同' in s)
        elif len(ids) == 1:
            right = (k == 1) == ('是伪人' in s)
        else:
            right = (k == int(re.search(r'有(\d)名',s)[1])) != ('并非' in s)
        return right != values[speaker]

    possible = {x[target] for x in itertools.product([0,1],repeat=5) if fits(x)}
    return {():3,(0,1):2,(0,):0,(1,):1}[tuple(sorted(possible))]


os.chdir(Path(__file__).resolve().parents[2])
with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as http, sync_playwright() as pw:
    Thread(target=http.serve_forever,daemon=True).start()
    url=os.getenv('GAME_URL',f'http://127.0.0.1:{http.server_port}/last-train/')
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    def tap(action):
        page.locator('[data-do="'+action+'"]').first.tap()
    def capture(name):
        assert page.evaluate('document.body.scrollWidth<=innerWidth'),name
        if os.getenv('SHOTS'):
            page.screenshot(path=os.environ['SHOTS']+name+'.png',full_page=True)
    page.goto(url+'classic.html')
    page.locator('#rules').tap()
    page.locator('#openSchool').tap()
    expect(page.locator('.scPoster')).to_be_visible()
    capture('hub')
    for i in range(9):
        w,h=[(390,844),(320,640),(844,390),(1366,768)][i%4]
        if i==8:
            w,h=320,640
        page.set_viewport_size({'width':w,'height':h})
        tap('scOpen:'+str(i))
        idx,deep=0,False
        while page.locator('.scAwait').count():
            correct=solve(page)
            if not idx:
                capture('question'+str(i))
            if page.locator('.scPath span').count()==2 and not deep:
                deep=True
                capture('deep')
            tap('scPick:'+str(correct))
            expect(page.locator('.scReply')).to_contain_text('判断正确')
            if not idx and i in [0,8]:
                page.reload()
                tap('scOpen:'+str(i))
                expect(page.locator('.scReply')).to_contain_text('判断正确')
                capture('reply'+str(i))
            if idx==2 and i==8:
                tap('scHistory')
                expect(page.locator('dialog details')).to_have_count(2)
                page.locator('dialog button').last.tap()
            tap('scNext')
            idx+=1
            assert idx<50
        if i==8:
            assert deep
            expect(page.locator('.scPass')).to_contain_text('全课结业')
        expect(page.locator('.scPass')).to_contain_text(str(3*(i+1))+' / 27 星')
        capture('summary'+str(i))
        tap('school')
    tap('scOpen:0')
    for _ in range(3):
        tap('scPick:'+str((solve(page)+1)%4))
        expect(page.locator('.scReply')).to_contain_text('你选了')
        tap('scNext')
    expect(page.locator('.scPass .scStars')).to_have_attribute('aria-label','1 星')
    expect(page.locator('.scPass')).to_contain_text('27 / 27 星')
    tap('school')
    page.locator('.scLinks a').first.tap()
    expect(page.locator('#clock')).to_have_text('23:47:00')
    assert not errors, errors
    browser.close()
    http.shutdown()
    print('实训 OK · 九课满星 · 中文逐步解答 · 双层假设 · 刷新 · 误判后保留最高分 · 正式值班隔离')

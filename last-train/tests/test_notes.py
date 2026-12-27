"""Compare manual hypotheses without giving the notebook an answer callback."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os, shutil, re

os.chdir(Path(__file__).resolve().parents[2])
with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    base=os.getenv('GAME_URL',f'http://127.0.0.1:{server.server_port}/last-train/')
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    page=browser.new_page(viewport={'width':320,'height':640},has_touch=True,is_mobile=True)
    page.set_default_timeout(5500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    def tap(css):
        page.locator(css).first.tap()
    def pencil(task):
        tap(f'[data-pencil="{task}"]')
    def capture(name):
        assert page.evaluate('document.body.scrollWidth<=innerWidth && document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1'),name
        if os.getenv('SHOTS'):
            page.screenshot(path=os.environ['SHOTS']+name+'.png')
    page.goto(base+'classic.html?daily=1')
    tap('#mobile button');tap('#notebook');tap('#draft')
    expect(page.locator('.padRefs button:disabled')).to_have_count(4)
    expect(page.locator('#useDraft')).to_be_disabled()
    pencil('ref 0')
    expect(page.locator('.padHead>div').nth(1)).to_have_class('linked')
    pencil('mark 0 0');pencil('mark 0 1');pencil('mark 0 1')
    pencil('copy');pencil('mark 1 0')
    expect(page.locator('#useDraft')).to_be_disabled()
    pencil('strike');pencil('select 0')
    expect(page.locator('.padLane.struck')).to_have_count(1)
    capture('partial')
    pencil('clear');pencil('undo')
    expect(page.locator('#useDraft')).to_be_enabled()
    page.reload();page.keyboard.press('d')
    expect(page.locator('.padLane.struck')).to_have_count(1)
    tap('#useDraft');tap('#adoptDraft')
    expect(page.locator('[data-seat="1"]')).to_have_text('撤销')
    expect(page.locator('#clock')).to_have_text('23:47:45')
    page.keyboard.press('Escape')
    for n in range(2,6):
        page.locator('#mobile button').nth(n-1).tap()
    tap('#notebook');tap('#draft')
    for i, line in enumerate(page.locator('.padRefs button span').all_inner_texts()):
        pencil('ref '+str(i))
        refs={i+1}|{int(x) for x in re.findall(r'0(\d)\s*号',line)}
        actual=page.locator('.padHead .linked b').all_inner_texts()
        assert refs==set(map(int,actual)),(line,refs,actual)
    for w,h in [(320,640),(390,844),(844,390),(1280,740)]:
        page.set_viewport_size(dict(width=w,height=h))
        capture('draft'+str(w))
    page.keyboard.press('Escape')
    page.keyboard.press('n')
    tap('#check');tap('#useCheck')
    original=page.locator('.savedCheck').text_content()
    tap('#draft')
    for j in range(5):
        pencil('clear')
        pencil('mark 0 '+str(j));pencil('mark 0 '+str(j))
        assert not any(phrase in page.locator('#sheet').inner_text() for phrase in ['吻合','冲突','正确','已找到'])
    tap('#useDraft');tap('#adoptDraft')
    expect(page.locator('#check')).to_be_disabled()
    assert page.locator('.savedCheck').text_content()==original
    expect(page.locator('#clock')).to_have_text('23:50:45')
    page.get_by_text('隔离',exact=True).last.tap()
    tap('#confirm')
    page.get_by_text('查看当时的推理草稿').tap()
    expect(page.locator('.padLane')).to_have_count(3)
    tap('#advance')
    page.keyboard.press('d')
    expect(page.locator('.padMark.m0')).to_have_count(15)
    assert not errors,errors
    browser.close()
    server.shutdown()
    print('草稿 OK · 未询问证词 · 关联高亮 · 三行假设 · 存档 · 撤回 · 一次推演 · 复盘与换厢')

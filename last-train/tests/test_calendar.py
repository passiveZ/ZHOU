"""Two players in different time zones, calendar archives and share ticket downloads."""
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import os
import shutil
import sys

from playwright.sync_api import sync_playwright, expect
sys.dont_write_bytecode = True
from test_classic import answer


def catch_image(page, name):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    assert page.evaluate('!document.querySelector("dialog").open || document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1'),name
    if os.getenv('SHOTS'):
        page.screenshot(path=os.environ['SHOTS']+name+'.png',full_page=True)


def recorded(page, key):
    return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)


def clock(page, month, day):
    page.clock.set_fixed_time(datetime(2028,month,day,1,10,tzinfo=timezone.utc))


def run(page, checked=False):
    page.wait_for_selector('#seats button',state='attached')
    itinerary=[]
    for i in range(3):
        words=[]
        for j in range(1,6):
            page.keyboard.press(str(j))
            words.append(page.inner_text('h1').strip('「」'))
            itinerary.append((words[-1],page.inner_text('#dialogue p')))
        people=answer(words,1 if not i else 2)
        page.keyboard.press('n')
        for p in people:
            page.locator(f'[data-seat="{p-1}"]').tap()
        if i==0 and checked:
            page.click('#check');page.click('#useCheck')
            expect(page.locator('.savedCheck')).to_contain_text('全部吻合')
            page.reload()
            page.wait_for_selector('#seats button',state='attached')
            page.keyboard.press('n')
            expect(page.locator('#check')).to_be_disabled()
        page.locator('dialog .actions').get_by_text('隔离',exact=True).tap()
        page.click('#confirm')
        expect(page.locator('#heading')).to_have_text('隔离成功')
        page.click('#advance')
    expect(page.locator('#share')).to_be_visible()
    return itinerary


def photo(page, name, folder):
    page.click('#share')
    text=page.input_value('#record')
    page.click('#photoTicket')
    expect(page.locator('#ticketPicture')).to_be_visible()
    catch_image(page,'photo'+name)
    with page.expect_download() as download:
        page.click('#saveTicket')
    path=Path(folder)/(name+'.png')
    download.value.save_as(path)
    assert path.stat().st_size > 40000
    if os.getenv('SCAN_QR'):
        from PIL import Image
        import zxingcpp
        pic=Image.open(path)
        assert pic.size==(1080,1440)
        assert zxingcpp.read_barcode(pic).text==text.splitlines()[-1]
        assert zxingcpp.read_barcode(pic.resize((540,720))).text==text.splitlines()[-1]
    page.get_by_text('返回分享',exact=True).click()
    page.get_by_text('返回结局',exact=True).click()
    return text


def tap(p,key):
    p.locator(f'[data-do="{key}"]').first.tap()


os.chdir(Path(__file__).resolve().parents[2])
with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as web, sync_playwright() as pc, TemporaryDirectory() as folder:
    Thread(target=web.serve_forever,daemon=True).start()
    url=os.getenv('GAME_URL',f'http://127.0.0.1:{web.server_port}/last-train/')
    classic=url+'classic.html'
    browser=pc.chromium.launch(executable_path=shutil.which('chromium'))
    a=browser.new_page(viewport={'width':320,'height':640},has_touch=True,is_mobile=True,timezone_id='America/Los_Angeles')
    b=browser.new_page(viewport={'width':1366,'height':768},has_touch=True,timezone_id='Pacific/Auckland')
    errors=[]
    for panel in (a,b):
        panel.set_default_timeout(8500)
        panel.on('pageerror',lambda e:errors.append(str(e)))
        clock(panel,2,28)
    key='night-express-classic-journal'
    a.goto(url)
    tap(a,'detect')
    catch_image(a,'picker')
    a.locator('.cgMode').get_by_text('值班日历',exact=True).tap()
    expect(a.locator('[data-date="2028-02-29"]')).to_be_disabled()
    catch_image(a,'calendar')
    a.click('#cgEnter')
    first=run(a)
    result=photo(a,'daily',folder)
    assert '🟩🟩🟩' in result and result.endswith('?daily=1&date=2028-02-28')
    a.click('#endCalendar')
    expect(a.locator('.cgNumbers b').first).to_have_text('1')
    clock(a,2,29)
    a.reload()
    expect(a.locator('[data-date="2028-02-29"]')).to_be_enabled()
    a.click('#cgEnter')
    assert run(a)!=first
    a.click('#endCalendar')
    expect(a.locator('.cgNumbers b').first).to_have_text('2')
    tap(a,'cgPrev')
    expect(a.locator('.cgMonth')).to_contain_text('1 月')
    tap(a,'cgNext')
    a.click('[data-date="2028-02-25"]')
    a.click('#cgEnter')
    run(a)
    a.click('#endCalendar')
    assert [x[5] for x in recorded(a,key)['days']]==[0,1,1]
    assert a.locator('.cgNumbers b').all_text_contents()==['2','2','3','3']
    catch_image(a,'tracked')
    a.click('[data-date="2028-02-28"]');a.click('#cgEnter')
    expect(a.locator('#heading')).to_have_text('凭证词归来')
    assert not a.locator('dialog').get_by_text('再值一班',exact=True).count()
    clock(b,3,1)
    b.goto(classic+'?daily=1&date=2090-12-31')
    assert '2028-03-01' in b.title()
    b.goto(classic+result.split('classic.html')[-1])
    assert '2028-02-28' in b.title() and run(b)==first
    assert recorded(b,key)['days'][0][5]==0
    b.click('#endCalendar')
    catch_image(b,'desktop')
    b.evaluate('localStorage.removeItem("night-express-classic-journal")')
    b.reload()
    assert recorded(b,key)['days'][0][1]==7
    expect(b.locator('.cgNumbers b').first).to_have_text('0')

    # A new match permits one complete read per car on each device.
    a.goto(url+'#match')
    catch_image(a,'lounge')
    tap(a,'cgNew')
    assert '?match=' in a.locator('#cgInvite').input_value()
    a.locator('#sheet .actions button').first.tap()
    a.fill('#cgCode','123456#bad')
    tap(a,'cgJoin')
    expect(a.locator('#cgError')).to_contain_text('确认')
    a.fill('#cgCode','931057')
    tap(a,'cgJoin')
    a.locator('#sheet .hot').tap()
    expect(a.locator('#heading')).to_contain_text('931057')
    a.click('#acceptMatch')
    a.keyboard.press('1');a.keyboard.press('m')
    expect(a.locator('#submit')).to_be_disabled()
    a.keyboard.press('m')
    a.goto(url+'#match')
    expect(a.locator('.cgHistory')).to_contain_text('继续第 1 节')
    a.locator('.cgHistory a').first.tap()
    expect(a.locator('#clock')).to_have_text('23:47:45')
    test=run(a,checked=True)
    invite=photo(a,'duel',folder)
    assert invite.endswith('?match=931057#vs=3.1.0.720')
    b.goto(url+'#match')
    b.fill('#cgCode',invite)
    tap(b,'cgJoin')
    expect(b.locator('#sheet')).to_contain_text('收到对方成绩')
    b.locator('#sheet .hot').tap()
    expect(b.locator('#sheet')).to_contain_text('收到朋友的成绩')
    b.click('#acceptMatch')
    expect(b.locator('#clock')).to_have_text('23:47:00')
    assert run(b)==test
    expect(b.locator('.vsReport')).to_contain_text('你领先')
    catch_image(b,'compare')
    answer_text=photo(b,'reply',folder)
    assert answer_text.endswith('?match=931057#vs=3.0.0.675')
    a.goto(classic+answer_text.split('classic.html')[-1])
    expect(a.locator('.vsReport')).to_contain_text('朋友领先')
    a.reload()
    expect(a.locator('.vsReport')).to_contain_text('朋友领先')
    catch_image(a,'answer')
    assert len(recorded(a,key)['days'])==3
    assert len(recorded(a,key)['matches'])==1
    a.click('#endCalendar')
    tap(a,'cgDuel')
    a.locator('.cgHistory a').first.tap()
    expect(a.locator('.vsReport')).to_contain_text('朋友领先')
    assert not errors,errors
    browser.close()
    web.shutdown()
    print('日历 OK · 北京时间闰日 · 连续和补题 · 隔日复现 · 班次互邀 · 独立额度 · 计分和复盘 · 车票下载')

"""Compose, print and independently solve custom puzzles in two clean browsers."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import os
import re
import shutil
import sys
from playwright.sync_api import sync_playwright, expect

sys.dont_write_bytecode=True
from test_classic import answer


def tap(page,key):
    page.locator(f'#stage [data-do="{key}"]:visible').first.tap()


def close(page):
    page.locator('#sheet[open] .actions button').last.click()


def fits(page,label):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),label
    assert page.evaluate("""()=>[...document.querySelectorAll('.wsForm, .wsArgs label, .wsEntry button, dialog[open]')].every(
            e=>e.scrollWidth<=e.clientWidth+1)"""),label
    if os.getenv('SHOTS'):
        page.screenshot(path=os.environ['SHOTS']+label+'.png',full_page=True)


def download(page,button,file,url):
    with page.expect_download() as d:
        page.click(button)
    d.value.save_as(file)
    assert file.stat().st_size>50000
    if os.getenv('SCAN_QR'):
        from PIL import Image
        import zxingcpp
        image=Image.open(file)
        assert image.size==(1080,1440)
        assert zxingcpp.read_barcode(image).text==url
        assert zxingcpp.read_barcode(image.resize((540,720))).text==url
        if os.getenv('SHOTS'):
            image.save(os.environ['SHOTS']+file.name)


def collect(page):
    all_words=[]
    for i in range(3):
        tap(page,'wsLevel:'+str(i))
        all_words.append(page.locator('#stage .wsPhrase em').all_text_contents())
    return all_words


def solve(page,expected,check=False):
    page.wait_for_selector('#seats button',state='attached')
    route=[]
    for l in range(3):
        words=[]
        for i in range(5):
            page.keyboard.press(str(i+1))
            line=page.inner_text('h1').strip('「」')
            words.append(line)
            route.append((line,page.inner_text('#dialogue p')))
        assert expected[l]==words,(l,expected[l],words)
        picks=answer(words,1 if l==0 else 2)
        page.keyboard.press('n')
        for i in picks:
            page.locator(f'[data-seat="{i-1}"]').tap()
        if check and l==0:
            page.click('#check')
            page.click('#useCheck')
            expect(page.locator('.savedCheck')).to_contain_text('全部吻合')
            page.reload()
            page.wait_for_selector('#seats button',state='attached')
            page.keyboard.press('n')
            expect(page.locator('#check')).to_be_disabled()
        page.locator('dialog .actions').get_by_text('隔离',exact=True).tap()
        page.click('#confirm')
        expect(page.locator('#heading')).to_have_text('隔离成功')
        assert page.locator('.review .step').count()>=2
        page.click('#advance')
    expect(page.locator('#share')).to_be_visible()
    assert page.evaluate('localStorage.getItem("last-train-v1-best")===null')
    assert page.evaluate('JSON.parse(localStorage.getItem("night-express-studio-best"))')==[3,int(not check)]
    return route


def test_studio():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as web, sync_playwright() as pw, TemporaryDirectory() as folder:
        Thread(target=web.serve_forever,daemon=True).start()
        url=os.getenv('GAME_URL',f'http://127.0.0.1:{web.server_port}/last-train/')
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        errors=[]

        def prepare(w,h):
            p=browser.new_page(has_touch=True,is_mobile=True,viewport={'width':w,'height':h})
            p.set_default_timeout(8000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            return p

        author=prepare(390,844)
        author.goto(url)
        tap(author,'studio')
        fits(author,'editor')
        expect(author.locator('.wsPrint')).to_contain_text('三阶')
        tap(author,'wsStyle:2')
        tap(author,'wsOption:1')
        issue=author.locator('[data-do="wsIssue"]')
        expect(issue).to_be_disabled()
        tap(author,'wsFill')
        expect(author.locator('.wsNote')).to_contain_text('单独泄露')
        tap(author,'wsUndo')
        tap(author,'wsRedo')
        author.reload()
        tap(author,'studio')
        expect(issue).to_be_disabled()
        tap(author,'wsLock:0')
        tap(author,'wsFix')
        author.locator('dialog [data-fix]').first.tap()
        expect(issue).to_be_enabled()
        tap(author,'wsLevel:1')
        tap(author,'wsStyle:3')
        tap(author,'wsOption:1')
        if author.locator('.wsPin').get_attribute('aria-pressed')=='false':
            tap(author,'wsLock:0')
        tap(author,'wsFill')
        expect(author.locator('blockquote')).to_contain_text('我和')
        tap(author,'wsLevel:2')
        tap(author,'wsStyle:4')
        for w,h in [(320,640),(390,844),(660,730),(840,390),(930,720),(1366,768)]:
            author.set_viewport_size(dict(width=w,height=h))
            fits(author,'triple'+str(w))
        tap(author,'wsStyle:5')
        author.select_option('[data-arg="0"]',value='2')
        author.select_option('[data-arg="1"]',value='4')
        expect(author.locator('blockquote')).to_contain_text('如果 03 号是人类，那么 05 号是伪人')
        if author.locator('.wsPin').get_attribute('aria-pressed')=='false':
            tap(author,'wsLock:0')
        tap(author,'wsFill')
        expect(author.locator('blockquote')).to_contain_text('如果 03 号是人类，那么 05 号是伪人')
        expect(issue).to_be_enabled()
        author.set_viewport_size(dict(width=320,height=640))
        tap(author,'wsFull')
        expect(author.locator('dialog .wsEntry')).to_have_count(5)
        fits(author,'all')
        close(author)
        expected=collect(author)
        tap(author,'wsIssue')
        author.wait_for_selector('#wsDownload')
        invite=author.input_value('#wsGift')
        link=invite.splitlines()[-1]
        code=link.split('=')[-1]
        assert re.fullmatch('T1[A-Za-z0-9_-]{17}',code)
        assert link=='https://passivez.github.io/ZHOU/last-train/classic.html?craft='+code
        fits(author,'ticket')
        download(author,'#wsDownload',Path(folder)/'invitation.png',link)
        author.click('#wsPlay')
        author.click('#acceptMatch')
        author.keyboard.press('1')
        expect(author.locator('#clock')).to_have_text('23:47:45')
        author.click('.brand')
        expect(author.locator('.hallPrimary')).to_contain_text('工坊题')
        tap(author,'hallJump:0')
        expect(author.locator('#clock')).to_have_text('23:47:45')
        first=solve(author,expected,True)
        author.click('#share')
        result=author.input_value('#record')
        other_link=result.splitlines()[-1]
        assert other_link==link+'#vs=3.1.0.720',other_link
        author.click('#photoTicket')
        download(author,'#saveTicket',Path(folder)/'result.png',other_link)
        author.get_by_text('返回分享',exact=True).click()
        author.get_by_text('返回结局',exact=True).click()
        author.click('#remixCraft')
        expect(author.locator('dialog[open]')).to_contain_text('载入')
        close(author)
        assert collect(author)==expected
        tap(author,'wsShelf')
        expect(author.locator('[data-do="wsRemix:0"]')).to_be_visible()
        tap(author,'wsReissue:0')
        assert author.input_value('#wsGift')==invite
        close(author)

        guest=prepare(1280,800)
        guest.goto(url+'#studio')
        tap(guest,'wsInput')
        guest.fill('#wsTake',result)
        close(guest)
        expect(guest.locator('dialog[open]')).to_contain_text('已收到朋友的成绩')
        guest.click('#acceptMatch')
        assert solve(guest,expected)==first
        expect(guest.locator('.vsReport h3')).to_have_text('你领先')
        guest.click('#remixCraft')
        expect(guest.locator('#sheet[open]')).to_contain_text('改编')
        close(guest)
        assert collect(guest)==expected
        guest.goto(url+'classic.html?craft='+code[:-1]+'!')
        expect(guest.locator('dialog[open]')).to_contain_text('题票无法查验')
        assert guest.evaluate("localStorage.getItem('last-train-v1')===null")
        guest.goto(url+'#works')
        expect(guest.locator('.wsCollection')).to_contain_text('正确 3 / 3')
        assert not errors,errors
        print('Studio OK - author changes, pins, one-clue repairs, saving, unique proofs, QR downloads, friend comparison and remix')
        browser.close()
        web.shutdown()


if __name__=='__main__':
    test_studio()

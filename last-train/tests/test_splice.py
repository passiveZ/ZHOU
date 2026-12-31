"""Play the tape room by reading the five visible statements and sound maps."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from itertools import permutations
from threading import Thread
import os
import re
import sys
import shutil
from playwright.sync_api import sync_playwright, expect

sys.dont_write_bytecode=True
from test_classic import possible


def play(page,cmd):
    page.locator(f'#stage [data-do="{cmd}"]').first.tap()


def last(page):
    page.locator('dialog[open] .actions button').last.click()


def fit(page,name):
    assert page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('.spClip,.spSide,.spPlan,.spReason,.spConsole,dialog[open]')].every(x=>x.scrollWidth<=x.clientWidth+1)"""),name
    if os.getenv('SHOTS'):
        page.screenshot(path=os.environ['SHOTS']+name+'.png',full_page=True)


def puzzle(page):
    a=page.locator('.spClip')
    expect(a).to_have_count(5)
    words=dict(zip(a.locator('.spGrip').all_inner_texts(),a.locator('.spWords').all_inner_texts()))
    locks={}
    for i in range(5):
        if 'spFixed' in a.nth(i).get_attribute('class'):
            locks[i]=a.nth(i).locator('.spGrip').inner_text()
    maps={}
    for el in page.locator('.spDevice').all():
        key=el.locator('button').inner_text().split()[1]
        maps[key]=[int(x) for x in el.locator('.spLit').all_inner_texts()]
    quota=int(page.locator('.spHeaders span').last.inner_text().split('/')[-1])
    orders=[]
    winners=[]
    for order in permutations('ABCDE'):
        if any(order[i]!=x for i,x in locks.items()):
            continue
        if any(x in maps and i not in maps[x] for i,x in enumerate(order,1)):
            continue
        if any(str(i) in re.findall(r'0(\d)\s*号',words[x]) for i,x in enumerate(order,1)):
            continue
        orders.append(order)
        for mask in possible([words[x] for x in order],quota):
            winners.append((order,mask))
    assert len(winners)==1 and len(orders)>1,(words,orders,winners,maps,locks)
    return winners[0][0],winners[0][1],orders,words


def arrange(page,desired,orders):
    play(page,'spPaper')
    assert page.locator('dialog .spPlan').count()==len(orders)
    real=[tuple(btn.locator('b').all_inner_texts()) for btn in page.locator('[data-sp-plan]').all()]
    assert real==orders
    page.locator(f'[data-sp-plan="{orders.index(desired)}"]').tap()
    assert tuple(page.locator('.spGrip').all_inner_texts())==desired


def submit(page,ids):
    for i in ids:
        play(page,'spMark:'+str(i-1))
    play(page,'spSubmit')
    last(page)
    expect(page.locator('.spReview')).to_be_visible()


def test_splice():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as web,sync_playwright() as p:
        Thread(target=web.serve_forever,daemon=True).start()
        base=os.getenv('GAME_URL',f'http://127.0.0.1:{web.server_port}/last-train/')
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        errors=[]

        def new(w,h):
            page=browser.new_page(has_touch=True,is_mobile=True,viewport=dict(width=w,height=h))
            page.set_default_timeout(7000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            return page

        page=new(390,844)
        page.goto(base)
        play(page,'splice')
        fit(page,'shelf')
        play(page,'spOpen:0')
        play(page,'spRules')
        last(page)
        original=puzzle(page)
        a=page.locator('[data-grip]').first
        b=page.locator('[data-grip]').last
        before=page.locator('.spGrip').all_inner_texts()
        a.drag_to(b)
        after=page.locator('.spGrip').all_inner_texts()
        assert before!=after
        play(page,'spUndo')
        assert before==page.locator('.spGrip').all_inner_texts()
        play(page,'spRedo')
        assert after==page.locator('.spGrip').all_inner_texts()
        play(page,'spReset')
        page.keyboard.press('p')
        page.locator('[data-sp-x="0"]').tap()
        last(page)
        page.tap('#home')
        expect(page.locator('.hallPrimary')).to_contain_text('剪接室')
        play(page,'hallJump:0')
        assert puzzle(page)==original
        play(page,'spPaper')
        expect(page.locator('[data-sp-x="0"]')).to_have_text('恢复')
        last(page)
        for n in range(9):
            wanted,fakes,orders,words=puzzle(page)
            if n==0:
                letters=list('ABCDE')
                for k,x in enumerate(wanted):
                    i=letters.index(x)
                    if i==k:
                        continue
                    play(page,'spPick:'+str(k))
                    play(page,'spPick:'+str(i))
                    letters[i],letters[k]=letters[k],letters[i]
                assert tuple(page.locator('.spGrip').all_inner_texts())==wanted
            else:
                arrange(page,wanted,orders)
            if n in (3,6,8):
                for b in page.locator('.spDevice button').all():
                    b.tap()
                    expect(page.locator('#spListen')).to_contain_text('号附近')
                expect(page.locator('#audio')).to_have_attribute('aria-pressed','true')
                page.tap('#audio')
            if n==8:
                for w,h in [(320,640),(375,667),(412,915),(720,480),(844,390),(920,740),(1366,768),(390,844)]:
                    page.set_viewport_size(dict(width=w,height=h))
                    fit(page,'end'+str(w))
                play(page,'spShare')
                gift=page.input_value('#spShareText')
                assert gift.endswith('#splice=902731')
                last(page)
            submit(page,fakes)
            expect(page.locator('.spReview h2')).to_contain_text('录音归位')
            assert page.locator('.spReason').count()==len(orders)
            assert page.locator('.spSolved b').all_inner_texts()==list(wanted)
            assert len(page.locator('.spSolved em.bad').all())==len(fakes)
            if n!=8:
                play(page,'spNext')
        fit(page,'report')
        play(page,'spFinal')
        fit(page,'final')
        for i in [0,1,2]:
            play(page,f'spEnd:{i}')
            expect(page.locator('.spLast')).to_contain_text(str(i+1)+' / 3')
            play(page,'spFinal')
        play(page,'splice')
        expect(page.locator('.spStarTotal')).to_contain_text('27 / 27')
        assert {56,57,58,59}.issubset(page.evaluate('JSON.parse(localStorage.getItem("night-express-career-v1")).owned'))
        assert page.locator('.spCipher').inner_text().replace('\n','')=='请别回答自己的声音'
        fit(page,'unlocked')
        other=new(320,640)
        other.goto(base+'#splice')
        play(other,'spFree')
        other.fill('#spCode',gift)
        last(other)
        assert puzzle(other)==(wanted,fakes,orders,words)
        play(other,'spHint')
        last(other)
        reason=other.locator('dialog .spProof').inner_text()
        last(other)
        other.reload()
        expect(other.locator(".spShelves")).to_be_visible()
        play(other,'spOpen:9')
        play(other,'spHint')
        assert other.locator('dialog .spProof').inner_text()==reason
        last(other)
        arrange(other,next(x for x in orders if x!=wanted),orders)
        submit(other,fakes)
        expect(other.locator('.spReview h2')).to_have_text('声轨冲突')
        expect(other.locator('.spFailed')).to_contain_text('但')
        other.locator('.spReason summary').first.tap()
        fit(other,'wrong')
        play(other,'spRetry')
        play(other,'spReset')
        arrange(other,wanted,orders)
        submit(other,fakes)
        expect(other.locator('.spHeading .spStars')).to_have_attribute('aria-label','1 星')
        play(other,'spNew')
        last(other)
        changed=puzzle(other)
        assert changed[3]!=words
        other.goto(base+'#splice=902731')
        expect(other.locator('dialog[open]')).to_contain_text('更换加班录音')
        last(other)
        assert puzzle(other)==(wanted,fakes,orders,words)
        play(other,'spHint')
        last(other)
        last(other)
        arrange(other,wanted,orders)
        submit(other,fakes)
        expect(other.locator('.spHeading .spStars')).to_have_attribute('aria-label','2 星')
        play(other,'splice')
        expect(other.locator('.spStarTotal')).to_contain_text('0 / 27')
        other.goto(base+'#splice=1234')
        expect(other.locator('#spError')).to_contain_text('六位数字')
        other.locator('dialog .actions button').first.click()
        assert not errors,errors
        print('Splice OK - independent nine reels, drag, touch, undo, paper, 27 stars, three endings, failed and assisted runs, invite, resume')
        browser.close()
        web.shutdown()


if __name__=='__main__':
    test_splice()

"""Complete five stations by combining the numbers shown on the screen."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from itertools import combinations
from playwright.sync_api import sync_playwright, expect
import os, re, shutil


def public_candidates(page):
    quota = int(re.search(r'伪人 (\d)', page.locator('.deckCap b').first.inner_text())[1])
    records = page.locator('.deckRecord').evaluate_all("""items=>items.map(el=>[
        el.querySelector('b').textContent,el.querySelector('strong').textContent])""")
    constraints = [(set(int(s) for s in words.split(' · ')),int(n)) for words,n in records]
    candidates = [x for x in combinations(range(1,10),quota)
                  if all(len(people.intersection(x)) == n for people,n in constraints)]
    assert int(page.locator('.deckCount strong').inner_text())==len(candidates)
    return candidates


def test_deck():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever, daemon=True).start()
        base = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
        page.set_default_timeout(8000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))

        def snap(label):
            assert page.evaluate('document.body.scrollWidth<=innerWidth'),label
            if os.getenv('SHOTS'):
                page.screenshot(path=os.getenv('SHOTS')+label+'.png', full_page=True)

        def button(name):
            return page.locator(f'[data-do="{name}"]').first

        def tap(name):
            button(name).tap()

        def answer(ids):
            for user in ids:
                tap('cardSeat:'+str(user-1))
            tap('cardSubmit')
            page.locator('#sheet .hot').tap()

        def order():
            return page.locator('.deckBoard button').evaluate_all('els=>els.map(el=>el.dataset.do)')

        page.goto(base)
        snap('hub')
        tap('cards')
        snap('phone')
        initial=order()
        assert len(set(initial))==9
        first=initial[0]
        tap(first)
        tap('cardPick:0')
        tap(first)
        assert page.locator('.deckBoard .scope').count()==3
        tap('cardPick:4')
        tap(initial[1])
        expect(button('cardPlay')).to_be_disabled()
        tap(first)
        assert page.locator('.deckBoard .scope').count()==3
        tap('cardPick:3')
        tap(first)
        assert page.locator('.deckBoard .scope').count()==4
        tap('cardPick:2')
        tap(initial[7]);tap(initial[2])
        assert page.locator('.deckBoard .scope').count()==2
        tap(initial[2])
        expect(button('cardPlay')).to_be_disabled()
        page.goto(base+'#cards')
        assert order()==initial
        assert page.locator('.deckBoard .mark').count()==1
        tap(first)
        tap('cardHelp')
        page.locator('#sheet .hot').tap()
        turns=0
        for station in range(5):
            page.set_viewport_size(dict(zip(['width','height'],[(390,844),(320,640),(1366,768),(844,390),(390,844)][station])))
            snap('station'+str(station))
            start=order()
            count=public_candidates(page)
            for move in range(10):
                if len(count)==1:
                    break
                tap('cardSuggest')
                scope=page.locator('.deckBoard .scope')
                assert 2<=scope.count()<=4
                if move==0:
                    snap('target'+str(station))
                tap('cardPlay')
                turns+=1
                new=public_candidates(page)
                assert len(new)<len(count)
                count=new
                if station==4 and move==0:
                    assert order()!=start
                    expect(page.locator('.deckMove')).to_contain_text('换座')
                    page.reload()
                    assert public_candidates(page)==count
                    tap('cardLog:1')
                    log=button('cardLog:1').locator('b').inner_text()
                    target=sorted(int(v.strip()) for v in log.split(' · '))
                    actual=sorted(int(v) for v in page.locator('.deckBoard .scope b').all_inner_texts())
                    assert target==actual
                    snap('moved')
                    tap('cardMark')
            assert len(count)==1
            if station==0:
                wrong=next(g for g in combinations(range(1,10),2) if g!=count[0])
                answer(wrong)
                expect(page.locator('#sheet')).to_contain_text('隔离有误')
                page.locator('#sheet button').last.tap()
                assert '× 2' in page.inner_text('.deckScore')
            answer(count[0])
            if station<4:
                snap('reward'+str(station))
                page.reload()
                tap('cardGift:'+str([2,1,0,1][station]))
        expect(page.locator('#stage h2')).to_contain_text('最后一张车票')
        assert page.locator('.deckReport').count()==5
        snap('end')
        page.reload()
        assert page.locator('.deckReport').count()==5
        tap('cardStart')
        tap('cardSOS')
        page.locator('#sheet .hot').tap()
        expect(button('cardSOS')).to_be_disabled()
        assert page.locator('.deckCard').count()==6
        target=order()
        tap(target[0])
        expect(button('cardPlay')).to_be_disabled()
        tap(target[8]);tap('cardPlay')
        assert page.locator('.deckRecord').first.locator('small').inner_text()=='电台'
        tap('cardHelp')
        page.locator('#sheet button').first.tap()
        page.locator('#sheet .hot').tap()
        assert page.locator('.deckCard').count()==5
        page.locator('#home').tap()
        tap('detect')
        page.locator('dialog').get_by_text('每日谜题',exact=True).tap()
        expect(page.locator('#mode')).to_have_text('普通值班')
        assert not errors,errors
        browser.close()
        web.shutdown()
        print('Five stops solved via visible evidence in',turns,'turns. Seats, cards, saved rewards, costs, reset and daily link OK.')


if __name__=='__main__':
    test_deck()

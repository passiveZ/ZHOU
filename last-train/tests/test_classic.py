"""Read the Chinese text as a player would and solve the three classic cars."""
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from itertools import combinations
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os, re, shutil


def possible(lines, quota):
    def matches(speaker, words, fake):
        ids = [int(s) for s in re.findall(r'0(\d)\s*号', words)]
        n = sum(i in fake for i in ids)
        if words.startswith('我和'):
            n += speaker in fake
            value = n >= 1 if '至少' in words else n == 1
        elif words.startswith('这节'):
            value = quota > 1 if '不止' in words else quota == 1
        elif words.startswith('如果'):
            value = not (ids[0] not in fake and ids[1] not in fake)
        elif '身份' in words:
            value = (n == 1) == ('不同' in words)
        elif len(ids) == 1:
            value = (n == 1) == ('伪人' in words)
        else:
            value = (n == int(re.search(r'有(\d)名', words)[1])) != ('并非' in words)
        return value != (speaker in fake)
    return [p for p in combinations(range(1, 6), quota)
            if all(matches(i, words, p) for i, words in enumerate(lines, 1))]


def answer(lines, quota):
    valid = possible(lines, quota)
    assert len(valid) == 1, (lines, valid)
    return valid[0]


def test_classic():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as host, sync_playwright() as p:
        Thread(target=host.serve_forever, daemon=True).start()
        base = os.getenv('GAME_URL', f'http://127.0.0.1:{host.server_port}/last-train/')
        url = base+'classic.html'
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        errors = []

        def setup(page):
            page.set_default_timeout(7000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.clock.set_fixed_time(datetime(2026, 12, 27, 16, 5, tzinfo=timezone.utc))
            return page

        def capture(page, name):
            assert page.evaluate('document.body.scrollWidth <= innerWidth'), name
            assert page.evaluate('!document.querySelector("dialog").open || document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1'), name
            if os.getenv('SHOTS'):
                page.screenshot(path=os.getenv('SHOTS') + name + '.png', full_page=True)

        def reply(page, label):
            page.locator('dialog .actions').get_by_text(label, exact=True).click()

        def inspect(page):
            lines, talk = [], []
            for i in range(1, 6):
                if page.locator('#mobile').is_visible():
                    page.locator('#mobile button').nth(i-1).click()
                else:
                    page.keyboard.press(str(i))
                lines.append(page.inner_text('h1').strip('「」'))
                talk.append(page.inner_text('#dialogue p'))
            return lines, talk

        def mark(page, selection):
            for i in selection:
                page.locator(f'[data-seat="{i-1}"]').click()

        def scan(page, seats):
            page.click('#thermometer')
            expect(page.locator('#takePair')).to_be_disabled()
            for i in seats:
                page.click(f'[data-pair="{i-1}"]')
            expect(page.locator('#takePair')).to_be_enabled()
            assert page.locator('[data-pair]:disabled').count() == 3

        phone_ctx = browser.new_context(viewport={'width':360,'height':780}, is_mobile=True,
                                       has_touch=True, timezone_id='America/Los_Angeles', reduced_motion='reduce')
        phone=setup(phone_ctx.new_page())
        desk = setup(browser.new_page(viewport={'width':1366,'height':768}, timezone_id='Asia/Shanghai'))
        phone.goto(url)
        for width, height in [(320,568),(360,780),(390,844),(768,1024),(844,390),(1366,768)]:
            phone.set_viewport_size({'width':width,'height':height})
            capture(phone, 'size'+str(width))
            assert phone.evaluate("""() => {
                const box=s=>document.querySelector(s).getBoundingClientRect();
                return box('.brand').right<=box('#route').left && box('#route').right<=box('nav').left
            }"""),width
        phone.set_viewport_size({'width':360,'height':780})
        phone.click('#audio')
        expect(phone.locator('.caption')).to_contain_text('计数')
        phone.click('#audio')
        phone.click('#mobile button')
        phone.click('#flag')
        phone.click('#notebook')
        expect(phone.locator('#check')).to_be_disabled()
        reply(phone,'返回')
        phone.click('#mode')
        expect(phone).to_have_title('每日谜题 2026-12-28 · 末班车')
        assert phone.inner_text('#clock')=='23:47:00'
        desk.goto(url+'?daily=1')
        assert desk.title()==phone.title()
        desk.click('#audio')
        snapshot = []
        for level in range(3):
            lines,talk = inspect(phone)
            assert (lines,talk)==inspect(desk)
            expected = answer(lines,1 if level==0 else 2)
            snapshot.append((lines,talk,expected))
            assert any(line.startswith(['这节','我和','如果'][level]) for line in lines)
            phone.click('#notebook')
            desk.click('#notebook')
            if level==0:
                before=phone.inner_text('#clock')
                scan(phone,[1,2])
                capture(phone,'scan')
                reply(phone,'取消')
                assert phone.inner_text('#clock')==before
                scan(phone,[expected[0],expected[0]%5+1])
                phone.click('#takePair')
                expect(phone.locator('#sheet')).to_contain_text('至少有一名伪人')
                assert '°C' not in phone.inner_text('#sheet')
                reply(phone,'查看笔录')
                assert phone.locator('#thermometer').count()==0
                assert phone.inner_text('#clock')=='23:52:15'
            capture(phone,'notes'+str(level))
            mark(desk,expected)
            desk.click('#check')
            desk.click('#useCheck')
            expect(desk.locator('.savedCheck')).to_contain_text('全部吻合')
            reply(desk,'隔离')
            desk.click('#confirm')
            expect(desk.locator('#heading')).to_have_text('隔离成功')
            if level<2:
                desk.click('#advance')
                expect(desk.locator('.caption')).to_contain_text(['第二节','第三节'][level])
            else:
                desk.click('#advance')
            wrong=next(combo for combo in combinations(range(1,6),len(expected)) if combo!=expected)
            mark(phone,wrong)
            phone.click('#check')
            reply(phone,'返回笔录')
            expect(phone.locator('#check')).to_be_enabled()
            phone.click('#check')
            phone.click('#useCheck')
            expect(phone.locator('.savedCheck')).to_contain_text('冲突')
            expect(phone.locator('#check')).to_be_disabled()
            old=phone.locator('.savedCheck').text_content()
            mark(phone,wrong)
            mark(phone,expected)
            assert phone.locator('.savedCheck').text_content()==old
            reply(phone,'返回')
            phone.reload()
            phone.click('#notebook')
            expect(phone.locator('#check')).to_be_disabled()
            assert phone.locator('.savedCheck').text_content()==old
            assert phone.locator('#thermometer').count()==0
            mark(phone,expected)
            mark(phone,wrong)
            if level==2:
                assert phone.inner_text('#clock')=='23:59:45'
                reply(phone,'返回')
                phone.keyboard.press('2')
                expect(phone.locator('#heading')).to_have_text('零点广播')
                capture(phone,'midnight')
                reply(phone,'继续调查')
                phone.click('#notebook')
            reply(phone,'隔离')
            phone.click('#confirm')
            expect(phone.locator('#heading')).to_contain_text('混入')
            phone.keyboard.press('Escape')
            assert phone.locator('.review').count()==1
            capture(phone,'wrong'+str(level))
            for step in phone.locator('details.step > summary').all():
                step.click()
            assert phone.locator('.branch .step').count()>=level
            if level==2:
                assert phone.locator('.branch .branch .step').count()>0
                expect(phone.locator('.review')).to_contain_text('出现矛盾')
            capture(phone,'proof'+str(level))
            phone.reload()
            phone.click('#advance')
        assert desk.inner_text('#heading')=='凭证词归来'
        assert '23:58:15' in desk.inner_text('#sheet')
        expect(phone.locator('#heading')).to_contain_text('第零站')
        assert '漏放乘客' in phone.inner_text('#sheet')
        capture(phone,'final')
        phone.click('[data-review="2"]')
        reply(phone,'返回结局')
        phone.click('#share')
        content = phone.input_value('#record')
        assert '🟥🟥🟥' in content and '已测温' in content and '第零站' in content
        assert all(x not in content for x in ('号','伪人','标记','证词','隔离'))
        phone.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
        phone.click('#copy')
        expect(phone.locator('#copyStatus')).to_contain_text('已选中')
        capture(phone,'share')
        phone.reload()
        expect(phone.locator('#heading')).to_contain_text('第零站')
        phone.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        phone_ctx.set_offline(True)
        phone.click('#enterClaim')
        expect(phone.locator('.clHero')).to_contain_text('失物招领')
        phone.click('[data-do="clJoin:732025"]')
        expect(phone.locator('.clRoom')).to_be_visible()
        phone_ctx.set_offline(False)
        desk.click('#share')
        assert '🟩🟩🟩' in desk.input_value('#record')
        desk.click('#copy')
        expect(desk.locator('#copyStatus')).not_to_be_empty()
        phone.goto(url)
        assert '1 / 1' in phone.inner_text('#quota')
        assert phone.inner_text('#clock')=='23:47:45'
        phone.clock.set_fixed_time(datetime(2026,12,28,16,1,tzinfo=timezone.utc))
        phone.click('#mode')
        expect(phone).to_have_title('每日谜题 2026-12-29 · 末班车')
        assert inspect(phone)[0] != snapshot[0][0]
        # When two tabs share one shift, the first paid action must survive both.
        other = phone_ctx.new_page()
        other.set_default_timeout(5000)
        other.on('pageerror', lambda e: errors.append(str(e)))
        other.goto(url+'?daily=1')
        phone.click('#notebook')
        other.click('#notebook')
        mark(phone,[1])
        expect(other.locator('#sheet')).not_to_be_visible()
        other.click('#notebook')
        other.click('#check')
        other.click('#useCheck')
        phone.click('#notebook')
        expect(phone.locator('#check')).to_be_disabled()
        reply(phone,'返回')
        other.close()

        # Complete the third car using a scan that carries the clock past midnight.
        # This fixture also checks a negative combined reading and manual selection.
        fresh = setup(browser.new_page(viewport={'width':320,'height':610}, reduced_motion='reduce'))
        fresh.goto(url)
        for level in range(3):
            found=answer(inspect(fresh)[0],1 if level==0 else 2)
            if level==2:
                fresh.keyboard.press('1')
            fresh.click('#notebook')
            if level==2:
                not_fake=[i for i in range(1,6) if i not in found][:2]
                scan(fresh,not_fake)
                assert '跨过零点' in fresh.inner_text('#sheet')
                fresh.click('#takePair')
                expect(fresh.locator('#heading')).to_have_text('零点广播')
                reply(fresh,'查看联测结果')
                expect(fresh.locator('#sheet')).to_contain_text('两人中没有伪人')
                reply(fresh,'查看笔录')
            mark(fresh,found)
            reply(fresh,'隔离')
            fresh.click('#confirm')
            fresh.click('#advance')
        assert '第零站 · 最后的乘客' in fresh.inner_text('#heading')
        expect(fresh.locator('.finalArt')).to_be_visible()
        fresh.locator('.finalArt').evaluate('img=>img.decode()')
        capture(fresh,'midnightPerfect')
        reply(fresh,'再值一班')
        assert fresh.inner_text('#clock')=='23:47:00'
        assert 'rounds' not in fresh.evaluate("localStorage.getItem('last-train-v1')")

        # An old saved cycle with a spent one-person thermometer still opens.
        legacy={'level':1,'selected':2,'marked':1,'seen':7,'phase':'play',
                'scan':{'level':1,'seat':2},'history':[{'marked':1}],'rounds':[]}
        for mask in (1,3,5):
            clues=[]
            for j in range(5):
                target=1<<((j+1)%5)
                clues.append({'targets':target,'n':1,'yes':bool(mask&target)!=bool(mask&(1<<j))})
            legacy['rounds'].append({'clues':clues,'answer':mask})
        fresh.evaluate("data=>localStorage.setItem('last-train-v1', JSON.stringify(data))",legacy)
        fresh.reload()
        assert fresh.inner_text('#cam')=='02'
        assert '1 / 2' in fresh.inner_text('#quota')
        fresh.click('#notebook')
        assert '旧班次已使用' in fresh.inner_text('#sheet')
        assert '°C' not in fresh.inner_text('#sheet')
        assert fresh.locator('#thermometer').count()==0
        reply(fresh,'返回')
        fresh.keyboard.press('2')
        fresh.keyboard.press('m')
        fresh.click('#submit')
        fresh.click('#confirm')
        expect(fresh.locator('#heading')).to_have_text('隔离成功')

        # Navigate without a network after the service worker has cached the shell.
        fresh.evaluate("navigator.serviceWorker.ready.then(()=>true)")
        fresh.context.set_offline(True)
        fresh.goto(url+'?daily=1')
        assert answer(inspect(fresh)[0],1)
        fresh.reload()
        assert fresh.inner_text('#clock')=='23:50:45'
        fresh.context.set_offline(False)
        # Optional on machines whose managed browser allows file URLs.
        if os.getenv('TEST_FILE_URL'):
            local=browser.new_page()
            local.on('pageerror',lambda e:errors.append(str(e)))
            local.goto((Path(__file__).resolve().parents[1]/'classic.html').as_uri())
            assert answer(inspect(local)[0],1)
            local.reload()
            assert local.inner_text('#clock')=='23:50:45'
            local.close()

        stats=desk.evaluate('auditPuzzles(1000)')
        for i,row in enumerate(stats):
            assert row[['直接','一层反证','两层反证'][i]]==1000
            assert row['深度异常']==row['解异常']==row['无法完成']==0
        print('Batch audit',stats)
        print('Shared tab, paired negative scan, midnight perfect, legacy progress and offline cache OK.')
        assert not errors,errors
        browser.close()
        host.shutdown()
        print('3 cars solved independently in 2 time zones. Charges, snapshots, nested proofs, midnight, score sharing, dates and saves OK.')


if __name__=='__main__':
    test_classic()

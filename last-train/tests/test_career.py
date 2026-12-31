"""Validate new profiles and migrate old achievements without changing gameplay saves."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os, shutil, re
from playwright.sync_api import sync_playwright, expect


def run():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever,daemon=True).start()
        url=os.getenv('GAME_URL',f'http://127.0.0.1:{web.server_port}/last-train/')
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        page=browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def action(name):
            page.locator(f'[data-do="{name}"]').first.click()
        def dialog(title):
            page.locator('#sheet[open]').get_by_text(title,exact=True).click()
        def shot(name):
            assert page.evaluate('document.body.scrollWidth<=innerWidth'),name
            if os.getenv('SHOTS'):
                page.screenshot(path=os.getenv('SHOTS')+name+'.png')
        def card(n):
            action('certificate')
            expect(page.locator('#certificate img')).to_have_attribute('alt',re.compile(str(n)+' / 60$'))
            with page.expect_download() as report:
                page.click('#saveCertificate')
            file=report.value.path()
            assert file.stat().st_size>50000
            if os.getenv('SCAN_QR'):
                from PIL import Image
                import zxingcpp
                pic=Image.open(file)
                assert pic.size==(1080,1440)
                for size in [pic,pic.resize((540,720))]:
                    assert zxingcpp.read_barcode(size).text=='https://passivez.github.io/ZHOU/last-train/'
            if os.getenv('SHOTS'):
                shutil.copy(file,os.environ['SHOTS']+'card'+str(n)+'.png')
            dialog('返回')
        def migrate(data):
            page.evaluate("""data=>{for (const [k,v] of Object.entries(data))
              localStorage.setItem('night-express-'+k,JSON.stringify(v))}""",data)
            page.reload()
        page.goto(url+'#files')
        expect(page.locator('.rankHeader')).to_contain_text('0 / 60')
        card(0)
        expect(page.locator('[data-do="zero"]')).to_be_disabled()
        action('covers')
        action('coverPreview:5')
        expect(page.locator('#sheet')).to_contain_text('还需 12')
        dialog('查看徽章')
        expect(page.locator('.honors button')).to_have_count(60)
        action('medalInfo:25')
        dialog('前往地下夜巡')
        action('patrolStart:0')
        dialog('进入地下票厅')
        page.wait_for_function("""()=> !document.querySelector("#pTarget").innerText.includes('启动')""")
        action('patrolMap')
        page.locator('[data-walk="3"]').click()
        action('patrolShoot')
        dialog('收好')
        action('patrolPause')
        dialog('保存离开')
        expect(page.locator('#files')).to_have_class('unread')
        page.click('#files')
        action('medals')
        expect(page.locator('.honors .earned')).to_have_count(1)
        expect(page.locator('#files')).not_to_have_class('unread')
        action('medalInfo:25')
        dialog('佩戴徽章')
        page.click('#home')
        expect(page.locator('.pinned')).to_have_text('✦ 留声')
        old=page.evaluate("localStorage.getItem('night-express-patrol-v1')")
        page.evaluate("localStorage.setItem('last-train-v1-best','3')")
        page.reload()
        expect(page.locator('.rankHeader')).to_contain_text('3 / 60')
        action('zero')
        dialog('返回')
        migrate({'vigil-best':[700,2300,0], 'mirror-ends':[0,1,2,3],
                 'records':{'found':list(range(15)),'best':930,'runs':1},
                 'party-finished':True, 'zero-win':True, 'gate-stats':{'wins':1,'best':2950},
                 'cases-v1':{'ranks':{str(i):3 for i in range(12)},'games':{}},
                 'sixth-ends':[0,1,2,3], 'two':{'stage':5,'seed':731000,'role':1},
                 'line-stats':{'best':1300,'win':1,'daily':{'20261226':1500}},
                 'patrol-log':{'pages':[0,1,2],'perfect':1,'wins':[0,1]},
                 'yard-log':{'count':2,'perfect':1,'records':[]}})
        expect(page.locator('.rankHeader')).to_contain_text('32 / 60')
        card(32)
        expect(page.locator('.rankHeader')).to_contain_text('终身站长')
        shot('archive')
        action('medals')
        expect(page.locator('.honors .earned')).to_have_count(32)
        page.locator('#medalSource').select_option('claim')
        expect(page.locator('.honors button')).to_have_count(5)
        expect(page.locator('.honors .earned')).to_have_count(0)
        page.locator('#medalSource').select_option('')
        action('filterMedals:1')
        expect(page.locator('.honors button')).to_have_count(28)
        migrate({'cards-best':{'score':870,'wins':1,'clean':True},
                 'claim-stats':{'wins':2,'best':2550,'perfect':1,'endings':[0,1,2],'relics':list(range(9))},
                 'school-log':[3]*9,
                 'classic-journal':{'days':[[f'2025-01-{i:02d}',7,0,0,675,1] for i in range(1,8)],
                                    'matches':[['987654',7,0,0,675,0]]}})
        expect(page.locator('.rankHeader')).to_contain_text('48 / 60')
        expect(page.locator('.rankHeader')).to_contain_text('雾港守望者')
        action('medals')
        expect(page.locator('.honors .earned')).to_have_count(48)
        page.locator('#medalSource').select_option('splice')
        expect(page.locator('.honors button')).to_have_count(4)
        expect(page.locator('.honors .earned')).to_have_count(0)
        works=page.evaluate("()=>[631,632,633].map(i=>RailStudio.encode(RailStudio.generate(i)))")
        record=page.evaluate("""code=>({phase:'end',scan:null,checks:[null,null,null],
          history:RailStudio.decode(code).reports.map(r=>({marked:r.solutions[0]}))})""",works[0])
        migrate({'snow-log':{'stars':[3,3,3],'wins':8,'clean':5},
                 'splice-log':{'stars':[3]*9,'endings':7},
                 'studio-book':works,'craft-'+works[0]:record})
        expect(page.locator('.rankHeader')).to_contain_text('60 / 60')
        expect(page.locator('.rankHeader')).to_contain_text('全线守灯人')
        assert page.evaluate("localStorage.getItem('night-express-studio-best')")=='[3,1]'
        action('medals')
        expect(page.locator('.honors .earned')).to_have_count(60)
        for choice in ['snow','studio','splice']:
            page.locator('#medalSource').select_option(choice)
            expect(page.locator('.honors .earned')).to_have_count(4)
        page.locator('#medalSource').select_option('')
        shot('medals')
        action('filterMedals:1')
        expect(page.locator('#stage')).to_contain_text('所有徽章已收齐')
        action('filterMedals:2')
        action('medalInfo:23')
        dialog('佩戴徽章')
        action('covers')
        shot('collect')
        action('coverPreview:5')
        dialog('设为封面')
        expect(page.locator('.pinned')).to_have_text('✦ 星夜')
        shot('lantern')
        page.set_viewport_size({'width':1366,'height':768})
        shot('desk')
        page.reload()
        action('home')
        assert 'lantern.webp' in page.locator('#stage').evaluate('el=>getComputedStyle(el).backgroundImage')
        assert page.evaluate("localStorage.getItem('night-express-patrol-v1')")==old
        page.locator('.pinned').click()
        dialog('前往十二宗疑案')
        expect(page.locator('#stage')).to_contain_text('36 / 36')
        page.goto(url+'#covers')
        action('coverPreview:9')
        expect(page.locator('#sheet img')).to_have_attribute('src','snow.webp')
        dialog('设为封面')
        assert 'snow.webp' in page.locator('#stage').evaluate('el=>getComputedStyle(el).backgroundImage')
        shot('snow')
        for i,name in enumerate(['printer','splice','keeper'],10):
            page.goto(url+'#covers')
            page.reload()
            expect(page.locator('.coverWall button')).to_have_count(13)
            action('coverPreview:'+str(i))
            expect(page.locator('#sheet img')).to_have_attribute('src',name+'.webp')
            dialog('设为封面')
            assert name+'.webp' in page.locator('#stage').evaluate('el=>getComputedStyle(el).backgroundImage')
        shot('keeper')
        page.set_viewport_size({'width':320,'height':640})
        shot('keeperMobile')
        page.goto(url+'#medals')
        card(60)
        action('medalInfo:47')
        dialog('前往同题挑战')
        expect(page.locator('#cgCode')).to_be_visible()
        assert not errors,errors
        browser.close()
        web.shutdown()
        print('New profile, 32 legacy and 28 additional badges, rank, secret, filters, pinned badge and covers OK')

if __name__=='__main__':
    run()

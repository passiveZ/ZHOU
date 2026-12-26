"""Travel through three stations. Only the visible punched tickets are used for deduction."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os, shutil
from playwright.sync_api import sync_playwright, expect


def run():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever, daemon=True).start()
        url = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        mode = int(os.getenv('HUNT', 0))
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True, is_mobile=True)
        page.set_default_timeout(10500)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url+'#patrol')
        dialog = page.locator('#sheet[open]')
        def do(name):
            page.locator(f'[data-do="{name}"]').first.tap()
        def choose(txt):
            dialog.get_by_text(txt, exact=True).tap()
        def motion():
            return page.locator('[data-do="patrolComfort"]')
        def select(i):
            do('patrolMap')
            dialog.locator(f'[data-walk="{i}"]').tap()
            if dialog.is_visible():
                choose('切换并带路')
            page.wait_for_function("""n => document.querySelector("#pTarget").innerText.startsWith(n)""",
                                   arg='手记' if i==level+3 else f'{i+1} 号',timeout=19000)
        def holes():
            return [[v=='孔' for v in row.get_attribute('aria-label').split()]
                    for row in dialog.locator('.holes').all()]
        if not mode and os.getenv('COMFORT') and '开' not in motion().inner_text():
            motion().tap()
        do('patrolStart:'+str(mode))
        choose('进入地下票厅')
        page.wait_for_function("""()=> !document.querySelector("#pTarget").innerText.includes('启动')""")
        page.keyboard.press('Escape')
        choose('继续巡查')
        for level in range(3):
            if level==1:
                page.set_viewport_size({'width':844,'height':390})
            if level==2:
                page.set_viewport_size({'width':1280,'height':800})
            suspects=[]
            for i in range(3+level):
                select(i)
                do('patrolShoot')
                if not i and not level:
                    do('patrolPause')
                    choose('保存离开')
                    page.reload()
                    do('patrolResume')
                    expect(page.locator('#pTask')).to_contain_text('切换另一面')
                    page.wait_for_function("""()=> !document.querySelector("#pTarget").innerText.includes('启动')""")
                do('patrolFlip')
                do('patrolShoot')
                expect(dialog).to_be_visible()
                a,b=holes()
                assert sum(a)==sum(b)==4
                truth = [[0,1,2,3,4,5,6,7,8],[2,1,0,5,4,3,8,7,6],[6,3,0,7,4,1,8,5,2]][level]
                fake = b!=[a[j] for j in truth]
                if level:
                    choose('还原底片')
                    x,y=holes()
                    assert (x!=y)==fake
                if fake:
                    suspects.append(i)
                    choose('标为伪人')
                choose('返回巡查')
                if page.inner_text('#pMode')=='底片':
                    do('patrolFlip')
            assert len(suspects)==[1,1,2][level]
            print('Suspects from film',level,suspects,flush=True)
            select(3+level)
            do('patrolShoot')
            choose('收好')
            do('patrolAlbum')
            if level==0:
                # Accuse an innocent passenger first to test recovery from an error.
                def log(i):
                    dialog.locator(f'[data-doc="{i}"]').tap()
                wrong=(suspects[0]+1)%3
                log(suspects[0])
                choose('取消标记')
                log(wrong)
                choose('标为伪人')
                choose('提交名单')
                expect(dialog).to_contain_text('有人被认错了')
                choose('查看相册')
                log(wrong)
                choose('取消标记')
                log(suspects[0])
                choose('标为伪人')
            choose('提交名单')
            expect(page.locator('#stage h2')).to_have_text('第四张底片' if level==2 else '站厅放行')
            if level<2:
                do('patrolNext')
        do('patrol')
        expect(page.locator('[data-do="patrolLore"]')).to_contain_text('3 / 3')
        assert not errors,errors
        print('3 maps, 12 tickets, 3 notes, pause, restore, false accusation, secret ending OK. Hunt',mode)
        browser.close()
        web.shutdown()

if __name__=='__main__':
    run()

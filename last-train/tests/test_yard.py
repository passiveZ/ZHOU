"""Make a map on a phone. Share it into a separate browser and solve it using ticket photos."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os, shutil


def test_yard():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever, daemon=True).start()
        url = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        phone = browser.new_page(viewport={'width':390, 'height':844}, is_mobile=True, has_touch=True)
        friend = browser.new_page(viewport={'width':1280,'height':770}, reduced_motion='reduce')
        errors = []
        for page in [phone,friend]:
            page.set_default_timeout(6000)
            page.on('pageerror', lambda e: errors.append(str(e)))
        def capture(page, label):
            assert page.evaluate('document.body.scrollWidth <= window.innerWidth'),label
            if os.getenv('SHOTS'):
                page.screenshot(path=os.getenv('SHOTS')+label+'.png', full_page=True)
        def cmd(name):
            return phone.locator(f'[data-do="{name}"]').first
        def play(name):
            friend.locator(f'[data-do="{name}"]').first.click()
        def dialog(text):
            friend.locator('#sheet[open]').get_by_text(text,exact=True).click()
        phone.goto(url+'#yard')
        capture(phone,'hub')
        cmd('draft:0').tap()
        capture(phone,'edit')
        for cell in [122,124,110]:
            phone.locator(f'[data-pos="{cell}"]').tap()
        expect(cmd('shareDraft')).to_be_disabled()
        capture(phone,'error')
        cmd('rewindDraft').tap()
        expect(cmd('shareDraft')).to_be_enabled()
        cmd('redoDraft').tap()
        expect(cmd('previewDraft')).to_be_disabled()
        for i in range(3):
            cmd('rewindDraft').tap()
        phone.select_option('[data-setting="name"]','8')
        phone.select_option('[data-setting="quota"]','2')
        phone.select_option('[data-setting="face"]','2')
        cmd('remixDraft').tap()
        cmd('shareDraft').tap()
        link = phone.input_value('#yLink')
        code = phone.input_value('#yCode')
        assert link.endswith('#yard='+code)
        phone.locator('#sheet[open]').get_by_text('关闭',exact=True).tap()
        phone.reload()
        cmd('draft:0').tap()
        cmd('shareDraft').tap()
        assert phone.input_value('#yCode')==code
        friend.goto(url+'#patrol')
        play('patrolStart:0')
        dialog('进入地下票厅')
        play('patrolPause')
        dialog('保存离开')
        storySave=friend.evaluate("localStorage.getItem('night-express-patrol-v1')")
        friend.goto(url)
        friend.goto(link)
        expect(friend.locator('#stage')).to_contain_text('观潮门站')
        friend.reload()
        expect(friend.locator('#stage')).to_contain_text('观潮门站')
        capture(friend,'receive')
        play('offerPlay')
        dialog('出发')
        friend.wait_for_function("""()=> !document.querySelector("#pTarget").innerText.includes('启动')""")
        found = []
        for i in range(3):
            play('patrolMap')
            friend.locator(f'[data-walk="{i}"]').click()
            expect(friend.locator('#pTarget')).to_contain_text(f'{i+1} 号')
            play('patrolShoot')
            play('patrolFlip')
            play('patrolShoot')
            sides=friend.locator('#sheet[open] .holes')
            expect(sides).to_have_count(2)
            if sides.first.get_attribute('aria-label')!=sides.last.get_attribute('aria-label'):
                found.append(i)
                dialog('标为伪人')
            dialog('返回巡查')
            play('patrolFlip')
        assert len(found)==2
        play('patrolMap')
        friend.locator('[data-walk="3"]').click()
        if friend.locator('#sheet[open]').count():
            dialog('切换并带路')
        play('patrolShoot')
        dialog('关闭')
        play('patrolAlbum')
        dialog('提交名单')
        expect(friend.locator('#stage')).to_contain_text('识破伪人')
        capture(friend,'solved')
        play('sendMap')
        assert friend.input_value('#yCode')==code
        dialog('关闭')
        play('yard')
        play('yardInput')
        friend.fill('#blueprintCode','🚧')
        dialog('查看挑战')
        expect(friend.locator('dialog')).to_contain_text('无法读取图纸')
        dialog('重新输入')
        friend.fill('#blueprintCode',code)
        dialog('查看挑战')
        play('offerSave')
        expect(friend.locator('[data-setting="name"]')).to_have_value('8')
        capture(friend,'copy')
        play('yard')
        play('patrol')
        assert friend.evaluate("localStorage.getItem('night-express-patrol-v1')")==storySave
        expect(friend.locator('[data-do=patrolResume]')).to_be_visible()
        assert not errors,errors
        browser.close()
        web.shutdown()
        print('Invalid layout, undo/redo, mobile drafting, link, manual code, two impostors, note and isolated campaign OK')

if __name__=='__main__':
    test_yard()

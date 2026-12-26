"""Play through game over, resume, and restart using the real-time pursuer."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os, shutil
from playwright.sync_api import sync_playwright


def run():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever, daemon=True).start()
        url = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(viewport={'width':1280, 'height':750})
        page.set_default_timeout(45000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url+'#patrol')
        dialog = page.locator('#sheet[open]')
        def do(name):
            page.locator(f'[data-do="{name}"]').first.click()
        def choose(txt):
            dialog.get_by_text(txt, exact=True).click()
        do('patrolStart:1');choose('进入地下票厅')
        page.wait_for_function("""()=> !document.getElementById('pTarget').innerText.includes('启动')""")
        page.keyboard.down('w')
        page.wait_for_function("""()=>document.getElementById('pTarget').innerText.includes('1 号')""")
        page.keyboard.up('w')
        page.keyboard.press('e')
        page.keyboard.press('f')
        page.keyboard.press('m')
        page.wait_for_timeout(1300)
        print('map pauses the game',page.locator('#pLife').inner_text(),flush=True)
        choose('返回巡查')
        for i in range(3):
            if i:page.keyboard.press('f')
            page.wait_for_function("""()=> document.getElementById('scene').classList.contains('danger')""")
            if i==0:
                page.keyboard.press('ArrowRight')
                page.evaluate('window.dispatchEvent(new Event("blur"))')
                page.wait_for_timeout(1500)
                assert page.locator('#sheet[open]').count()==1
                choose('继续巡查')
            if i==2:
                page.locator('#stage h2').filter(has_text='信号消失').wait_for()
                break
            page.locator('#sheet[open] h2').filter(has_text='提灯人抓住').wait_for()
            print('catch',i+1,page.locator('#pLife').inner_text(),flush=True)
            assert str(2-i) in page.locator('#pLife').inner_text()
            choose('继续')
        do('patrolRetry')
        assert page.inner_text('#pLife')=='信号 3'
        page.keyboard.down('ArrowLeft')
        page.wait_for_timeout(200);page.keyboard.up('ArrowLeft')
        page.click('#files');page.wait_for_timeout(120)
        assert not page.locator('#scene').count()
        assert not errors,errors
        browser.close()
        web.shutdown()
        print("Three captures, pause, game over, restart and archive OK")

if __name__=="__main__":
    run()

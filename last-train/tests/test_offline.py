"""Exercise a real service worker through live updates on an isolated loopback origin."""
from collections import Counter
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import json
import mimetypes
import os
import shutil

from playwright.sync_api import expect, sync_playwright


ROOT=Path(__file__).resolve().parents[1]
LIST=(ROOT/'cache-list.js').read_text()
NAMES=json.loads(LIST.split('const assets=')[1].split(';')[0])
DATA={n:(ROOT/n).read_bytes() for n in NAMES}
SW=(ROOT/'sw.js').read_bytes()
OLD=b"""'use strict';
const bucket='last-train-shell-'+self.registration.scope+'-previous';
self.addEventListener('install',e=>e.waitUntil(caches.open(bucket).then(c=>c.addAll(['1.webp','ann21.mp3']))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));"""


class Release:
    def __init__(self):
        self.block=''
        self.count=Counter()
        self.update(1)

    def update(self,n):
        self.rev=n
        self.assets=DATA.copy()
        if n>=2:
            self.assets['station.css']+=b'\n/* revision two */\n'
        if n>=3:
            self.assets['audio.js']+=b'\n/* revision three */\n'
            self.assets['zero.js']+=b'\n/* revision three */\n'
        self.manifest=LIST.encode() if n==1 else (
            "const version='revised"+str(n)+"';\nconst assets="+json.dumps(NAMES)+";\nconst revisions="+
            json.dumps([[sha256(data).hexdigest(),len(data)] for data in self.assets.values()])+";\n").encode()
        self.count.clear()


def handler(release):
    class Local(BaseHTTPRequestHandler):
        def do_GET(self):
            key=urlsplit(self.path).path.removeprefix('/last-train/') or 'index.html'
            if key=='cache-list.js':
                body=release.manifest
            elif key=='sw.js':
                body=SW if release.rev else OLD
            elif key=='previous.html':
                body=b'<!doctype html><title>older release</title>'
            elif key in release.assets:
                release.count[key]+=1
                body=release.assets[key]
                if key==release.block:
                    # A partly propagated update can have a 200 response of
                    # the expected length with different bytes.
                    body=body[:-1]+bytes([body[-1]^1])
            else:
                return self.send_error(404)
            self.send_response(200)
            self.send_header('Content-Type',mimetypes.guess_type(key)[0] or 'application/octet-stream')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self,*args):
            pass
    return Local


def worker(page,cmd):
    return page.evaluate("""async type=>{
      const reg=await navigator.serviceWorker.ready;
      return await new Promise((resolve,reject)=>{
        const ch=new MessageChannel();
        const id=setTimeout(()=>reject(Error('worker has not replied')),20000);
        ch.port1.onmessage=e=>{clearTimeout(id);resolve(e.data)};
        reg.active.postMessage({type},[ch.port2]);
      });
    }""",cmd)


def wait_ready(page):
    expect(page.locator('#offlinePhase')).to_have_text('离线资源就绪',timeout=55000)
    page.wait_for_function('Boolean(navigator.serviceWorker.controller)')
    info=worker(page,'k731-status')
    assert info['done']==info['total']==len(NAMES),info
    assert info['bytes']==info['size']
    if os.getenv('SHOTS'):
        page.screenshot(path=os.getenv('SHOTS')+'ready.png')
    return info


def vanish(page,name,replace=False):
    page.evaluate("""async ([n,broken])=>{
      const bucket=(await caches.keys()).find(k=>k.endsWith('-files'));
      const cache=await caches.open(bucket);
      const key=(await cache.keys()).find(k=>new URL(k.url).pathname.endsWith('/'+n));
      if(!broken)await cache.delete(key);
      else{
        const bytes=await(await cache.match(key)).arrayBuffer();
        new Uint8Array(bytes)[55]^=1;
        await cache.put(key,new Response(bytes));
      }
    }""",[name,replace])


def ranges(page):
    for header,start,end in [('bytes=0-0',0,0),('bytes=47-368',47,368),('bytes=-7',-7,-1),('bytes=390-',390,-1)]:
        result=page.evaluate("""async range=>{
          const r=await fetch('ann24.mp3?player=test',{headers:{Range:range}});
          return [r.status,r.headers.get('Content-Range'),(await r.arrayBuffer()).byteLength];
        }""",header)
        size=len(DATA['ann24.mp3'])
        left=start%size
        right=end%size
        assert result==[206,f'bytes {left}-{right}/{size}',right-left+1],result
    assert page.evaluate("async()=> (await fetch('ann24.mp3',{headers:{Range:'bytes=9999999-'}})).status")==416


def offline_trip(page,base):
    page.context.set_offline(True)
    try:
        ranges(page)
        page.goto(base+'classic.html?daily=1')
        page.wait_for_selector('#seats button',state='attached')
        page.keyboard.press('1')
        expect(page.locator('#clock')).to_have_text('23:47:45')
        page.goto(base+'#splice')
        page.locator('[data-do="spOpen:8"]').tap()
        expect(page.locator('.spClip')).to_have_count(5)
        page.goto(base+'#shadow=100204')
        page.locator('[data-do="shLamp:0"]').tap()
        expect(page.locator('.shPin')).to_have_count(5)
        expect(page.locator('#shPlate')).to_contain_text('留下 2 道影')
        assert page.evaluate("async()=> (await fetch('ann28.mp3')).status===200")
        page.goto(base+'#studio')
        expect(page.locator('.wsPrint')).to_contain_text('三阶')
        page.goto(base+'#snow')
        expect(page.locator('.snTickets')).to_be_visible()
    finally:
        page.context.set_offline(False)


def test_offline():
    release=Release()
    with ThreadingHTTPServer(('127.0.0.1',0),handler(release)) as server,sync_playwright() as pw:
        server.request_queue_size=64
        Thread(target=server.serve_forever,daemon=True).start()
        online=os.getenv('GAME_URL')
        base=online or f'http://127.0.0.1:{server.server_port}/last-train/'
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        page=browser.new_page(viewport={'width':360,'height':740},has_touch=True,is_mobile=True)
        page.set_default_timeout(15000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'#offline',wait_until='domcontentloaded',timeout=60000)
        info=wait_ready(page)
        print('Initial load',info,flush=True)
        assert info['version'] in LIST
        if online:
            await_status=worker(page,'k731-repair')
            assert await_status['reused']==len(NAMES),await_status
            page.locator('dialog .actions button').last.click()
            offline_trip(page,base)
            assert not errors,errors
            print('Published installation and all four modes offline OK')
            browser.close()
            return

        page.evaluate("""async ()=>{
          const c=await caches.open('unrelated-test-game');
          await c.put('/',new Response('standalone'));
          localStorage.setItem('separate-test','untouched');
        }""")
        page.locator('dialog .actions button').last.click()
        vanish(page,'ann24.mp3')
        page.tap('#files')
        page.tap('[data-do="offline"]')
        expect(page.locator('#offlinePhase')).to_contain_text('1 项资源缺失')
        release.count.clear()
        page.tap('#offlineCheck')
        wait_ready(page)
        assert release.count=={'ann24.mp3':1},release.count
        print('One eviction repaired',release.count,flush=True)
        vanish(page,'ann22.mp3',True)
        release.count.clear()
        page.tap('#offlineCheck')
        expect(page.locator('#offlineFoot')).to_contain_text('复用 '+str(len(NAMES)-1)+' 项')
        assert release.count=={'ann22.mp3':1},release.count
        print('One damaged entry repaired',release.count,flush=True)

        release.update(2)
        page.tap('#offlineCheck')
        page.wait_for_selector('#updateNote',state='attached')
        assert wait_ready(page)['version']=='revised2'
        assert release.count=={'station.css':1},release.count
        print('One-file deployment',release.count,flush=True)
        page.reload()
        assert wait_ready(page)['version']=='revised2'

        release.update(3)
        release.block='zero.js'
        page.tap('#offlineCheck')
        expect(page.locator('#offlinePhase')).to_contain_text('更新未完成',timeout=20000)
        assert worker(page,'k731-status')['version']=='revised2'
        assert release.count=={'zero.js':2,'audio.js':1},release.count
        print('Inconsistent update safely rejected',release.count,flush=True)
        page.locator('dialog .actions button').last.click()
        offline_trip(page,base)
        page.tap('#files')
        page.tap('[data-do="offline"]')
        release.block=''
        release.count.clear()
        page.tap('#offlineCheck')
        page.wait_for_selector('#updateNote',state='attached',timeout=30000)
        assert wait_ready(page)['version']=='revised3'
        assert release.count=={'zero.js':1},release.count
        print('Resumed only unfinished file',release.count,flush=True)
        page.wait_for_function("navigator.serviceWorker.controller.state==='activated'")
        cache_state=page.evaluate("""async ()=>{
          const c=await caches.open('unrelated-test-game');
          const list=await caches.keys(),store=await caches.open(list.find(k=>k.endsWith('-files')));
          const keys=(await store.keys()).map(k=>new URL(k.url).pathname);
          return [keys.length,await(await c.match('/')).text(),localStorage.getItem('separate-test'),keys.filter((k,i)=>keys.indexOf(k)<i)];
        }""")
        assert cache_state==[len(NAMES),'standalone','untouched',[]],cache_state
        assert not errors,errors
        page.context.close()

        # A separate profile installs the old release format first.
        release.update(0)
        legacy=browser.new_page()
        legacy.goto(base+'previous.html')
        legacy.evaluate("""async()=>{
           await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});
           await navigator.serviceWorker.ready;
        }""")
        legacy.wait_for_function('!!navigator.serviceWorker.controller')
        assert release.count=={'1.webp':1,'ann21.mp3':1}
        release.update(1)
        legacy.evaluate("async()=>{const r=await navigator.serviceWorker.ready; window.previousWorker=r.active;await r.update()}")
        legacy.wait_for_function('navigator.serviceWorker.controller!==window.previousWorker&&navigator.serviceWorker.controller?.state==="activated"')
        legacy.wait_for_function("""async()=>{
          const keys=await caches.keys();return keys.some(k=>k.endsWith('-files'))&&!keys.some(k=>k.endsWith('-previous'))
        }""")
        assert '1.webp' not in release.count and 'ann21.mp3' not in release.count,release.count
        assert worker(legacy,'k731-status')['done']==len(NAMES)
        print('Previous release reused both matching files, no saves affected',flush=True)
        browser.close()
        server.shutdown()


if __name__=='__main__':
    test_offline()

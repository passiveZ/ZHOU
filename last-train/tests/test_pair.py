import http.server,threading,os,shutil
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[2])
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'))
 page=b.new_page()
 page.on('pageerror',lambda e:print(e))
 page.goto(f'http://127.0.0.1:{s.server_port}/last-train/index.html')
 page.set_default_timeout(10000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 click=page.click
 ev=page.evaluate
 def action(s):
  page.locator('dialog .actions button').filter(has_text=s).first.click()
 def press(s):click('[data-do="'+s+'"]')
 def size(w,h):page.set_viewport_size(dict(width=w,height=h))
 import re,itertools
 size(390,844)
 press('duo');press('duoCreate');action('接入')
 url=page.input_value('#duoLink')
 a,c=page,b.new_page()
 c.set_default_timeout(10000)
 c.on('pageerror',lambda e:errors.append(str(e)))
 c.goto(page.url+'?'+url.split('?')[1])
 c.click('dialog .hot');action('进入')
 def labels(t,selector='.symbols div'):return t.locator(selector).all_inner_texts()
 def finish(code):
  for pg in [a,c]:
   pg.fill('#answer',code)
   pg.click('[data-do="duoCheck"]')
   pg.click('dialog .hot')
 box=dict(s.split() for s in labels(c))
 finish(''.join(box[x] for x in labels(a)))

 coords=re.findall(r'\d+',c.inner_text('.intel .tag'))
 k=(int(coords[0])-1)*3+int(coords[1])-1
 ans=''
 for line in labels(c):
  k+={'上':-3,'下':3,'左':-1,'右':1}[line[-1]]
  ans+=labels(a)[k]
 finish(ans)
 def manifest(pg):
  return {x[0]:x[1:] for x in [v.split() for v in labels(pg,'.intel .row')]}
 m,n=manifest(a),manifest(c)
 finish(next(n[k][-1] for k in n if m[k]!=n[k]))
 c.reload()
 a.reload();press('duo');press('duoResume')
 log=labels(a,'.intel .guide')+labels(c,'.intel .guide')
 opt=[set(map(int,re.findall(r'0(\d)号',s))) for s in log]
 results=[s for s in itertools.combinations(range(1,6),2) if all(len(set(s)&p)==1 for p in opt)]
 assert len(results)==1
 for pg in [a,c]:
  for num in results[0]:pg.click(f'[data-do="duoSeat:{num-1}"]')
  pg.click('[data-do="duoCheck"]');pg.click('dialog .hot')
 receipts=sorted(labels(a)+labels(c))
 finish(''.join(x[-1] for x in receipts))
 for pg in [a,c]:assert '通话结束' in pg.inner_text('h2')
 assert not errors,errors
 print('both players reached destination, zero direct answer reads')

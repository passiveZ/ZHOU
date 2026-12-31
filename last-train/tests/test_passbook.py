"""Round-trip downloaded achievement files between independent browser profiles."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import json, os, shutil


def test_passbook():
    os.chdir(Path(__file__).resolve().parents[2])
    with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as web, sync_playwright() as p:
        Thread(target=web.serve_forever,daemon=True).start()
        url=os.getenv('GAME_URL',f'http://127.0.0.1:{web.server_port}/last-train/')
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        a=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
        b=browser.new_page(viewport={'width':1280,'height':780},accept_downloads=True)
        errors=[]
        for page in (a,b):
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_default_timeout(8000)
            page.goto(url+'#pass')
        def prepare(page,values):
            page.evaluate("""values=>{
              for(const [k,v] of Object.entries(values))localStorage.setItem('night-express-'+k,JSON.stringify(v))
            }""",values)
            page.reload()
        def local(page):
            return page.evaluate('()=>({...localStorage})')
        def shot(page,name):
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            if os.getenv('SHOTS'):
                page.screenshot(path=os.getenv('SHOTS')+name+'.png',full_page=True)
        def export(page):
            with page.expect_download() as report:
                page.click('[data-do="saveRecord"]')
            return report.value.path()
        works=a.evaluate("()=>Array.from({length:31},(_,i)=>RailStudio.encode(RailStudio.generate(7751+i)))")
        prepare(a,{'records':{'found':[0,3,4,5],'best':1120,'runs':2},
                   'snow-log':{'stars':[3,1,0],'wins':2,'clean':1},
                   'splice-log':{'stars':[2,0,3,0,1,0,0,0,0],'endings':1},
                   'studio-best':[3,1],'studio-book':works[:3],
                   'sixth-ends':[1,3],'patrol-log':{'pages':[0,2],'perfect':0,'wins':[1,1]},
                   'cases-v1':{'ranks':{'1':3,'2':2},'games':{}},
                   'line-stats':{'win':2,'best':571,'daily':{'20260221':481}},
                   'gate-stats':{'best':1200,'wins':0},
                   'vigil-best':[460,1000,0],
                   'claim-stats':{'wins':1,'best':2350,'perfect':1,'relics':[4,7,8],'endings':[1,2]},
                   'school-log':[3,1,3,0,0,0,0,0,0],
                   'cards-best':{'score':840,'wins':1,'clean':True},
                   'classic-journal':{'days':[['2026-01-30',7,0,0,675,1]],'matches':[['667788',3,0,0,720,0]]}})
        a.evaluate("localStorage.setItem('last-train-v1-best','2')")
        a.reload()
        shot(a,'pass')
        file=export(a)
        data=json.loads(file.read_text())
        assert data['classic']==2 and data['notes']==[0,2]
        assert data['game']=='K731/pass/3'
        assert data['works']==works[:3] and data['snow']==[3,1,0,2,1]
        assert 'games' not in data and 'trip' not in data
        prepare(b,{'records':{'found':[2,5],'best':300,'runs':0},
                   'snow-log':{'stars':[2,3,1],'wins':5,'clean':2},
                   'splice-log':{'stars':[3,3,0,0,0,0,0,2,0],'endings':2},
                   'studio-best':[1,0],'studio-book':works[2:4],
                   'studio-draft':{'label':'preserve'},'splice-1':{'phase':'play'},'snow-2':{'path':[1]},
                   'sixth-ends':[2],'cases-v1':{'ranks':{'2':3},'games':{}},
                   'line-stats':{'win':1,'best':970,'daily':{'20260222':371}},
                   'vigil-best':[1540,170,3000],
                   'school-log':[1,3,0,1,0,0,0,0,0],
                   'claim-stats':{'wins':2,'best':1800,'perfect':0,'relics':[0,2],'endings':[0]},
                   'classic-journal':{'days':[['2026-01-29',6,1,0,720,1]],'matches':[]},
                   'cards':{'version':1,'level':1,'phase':'play'},'claim-story':{'version':1},
                   'lesson-5':{'seed':543,'picks':[0],'shown':True}})
        b.evaluate("""()=>{
          localStorage.setItem('unrelated-game','KEEP');
          localStorage.setItem('night-express-yard-drafts',JSON.stringify({2:Yard.theatre}));
        }""")
        b.click('#home')
        b.click('[data-do="patrol"]')
        b.click('[data-do="patrolStart:0"]')
        b.locator('dialog .hot').click()
        b.click('[data-do="patrolPause"]')
        b.locator('dialog').get_by_text('保存离开').click()
        b.click('#files')
        b.click('[data-do="passbook"]')
        before=local(b)
        b.fill('#recordText',json.dumps({**data,'classic':12}))
        b.click('[data-do="reviewRecord"]')
        expect(b.locator('#transferStatus')).to_contain_text('格式不符')
        assert local(b)==before
        b.fill('#recordText',json.dumps({**data,'works':['T1UBEIFpKIbVSxiROD1']}))
        b.click('[data-do="reviewRecord"]')
        expect(b.locator('#transferStatus')).to_contain_text('格式不符')
        assert local(b)==before
        b.locator('#recordFile').set_input_files(file)
        expect(b.locator('dialog')).to_contain_text('合并预览')
        shot(b,'merge')
        b.locator('#sheet').get_by_text('取消',exact=True).click()
        assert local(b)==before
        b.click('[data-do="reviewRecord"]')
        b.locator('dialog .hot').click()
        expect(b.locator('#badges')).to_be_visible()
        merged=local(b)
        for key in ['unrelated-game','night-express-patrol-v1','night-express-yard-drafts',
                    'night-express-cards','night-express-claim-story','night-express-lesson-5',
                    'night-express-studio-draft','night-express-splice-1','night-express-snow-2']:
            assert merged[key]==before[key]
        b.click('[data-do="passbook"]')
        result=json.loads(export(b).read_text())
        assert result['classic']==2 and result['found']==[2,5,0,3,4] and 1 in result['badges']
        assert result['vigil']==[1540,1000,3000]
        assert result['route']==[970,2] and result['daily']==[[20260221,481],[20260222,371]]
        assert result['cases'][1:3]==[3,3]
        assert result['school']==[3,3,3,1,0,0,0,0,0]
        assert result['works']==works[2:4]+works[:2]
        assert result['snow']==[3,3,1,5,2] and result['studio']==[3,1]
        assert result['splice']==[3,3,3,0,1,0,0,2,0] and result['spliceEnds']==[0,1]
        assert result['cards']==[840,1,1] and result['claim']==[2,2350,1]
        assert result['relics']==[0,2,4,7,8] and result['claimEnds']==[0,1,2]
        assert len(result['races'])==1 and len(result['puzzles'])==2
        b.fill('#recordText',file.read_text())
        b.click('[data-do="reviewRecord"]')
        expect(b.locator('#transferStatus')).to_contain_text('无需合并')
        latest=['snow','splice','spliceEnds','studio','works']
        second={k:v for k,v in data.items() if k not in latest}
        second['game']='K731/pass/2'
        second['badges']=[n for n in second['badges'] if n<48]
        second['watch']=[1350,4]
        b.fill('#recordText',json.dumps(second))
        b.click('[data-do="reviewRecord"]')
        b.locator('dialog .hot').click()
        expect(b.locator('#badges')).to_be_visible()
        b.click('[data-do="passbook"]')
        assert json.loads(export(b).read_text())['watch']==[1350,4]
        old={k:v for k,v in second.items() if k not in ['school','cards','claim','relics','claimEnds','races','puzzles']}
        old['game']='K731/pass/1'
        old['badges']=[n for n in old['badges'] if n<32]
        old['classic']=3
        b.fill('#recordText',json.dumps(old))
        b.click('[data-do="reviewRecord"]')
        b.locator('dialog .hot').click()
        expect(b.locator('#badges')).to_be_visible()
        b.click('[data-do="passbook"]')
        upgraded=json.loads(export(b).read_text())
        assert upgraded['classic']==3
        for k in ['school','cards','claim','relics','claimEnds','races','puzzles']+latest:
            assert upgraded[k]==result[k],k
        prepare(b,{'studio-book':works[4:27]})
        b.click('[data-do="passbook"]')
        b.set_viewport_size(dict(width=320,height=640))
        b.fill('#recordText',file.read_text())
        b.click('[data-do="reviewRecord"]')
        expect(b.locator('#passCount')).to_contain_text('已选 1 / 3')
        expect(b.locator('[data-offer="2"]')).to_be_disabled()
        b.locator('[data-offer="0"]').uncheck()
        b.locator('[data-offer="2"]').check()
        shot(b,'choice')
        b.evaluate("localStorage.setItem('night-express-studio-book',JSON.stringify("+json.dumps(works[5:28])+"))")
        b.locator('dialog .hot').click()
        expect(b.locator('#transferStatus')).to_contain_text('已变动')
        b.click('[data-do="reviewRecord"]')
        b.locator('[data-offer="0"]').uncheck()
        b.locator('[data-offer="2"]').check()
        b.locator('dialog .hot').click()
        expect(b.locator('#badges')).to_be_visible()
        assert json.loads(local(b)['night-express-studio-book'])==works[5:28]+[works[2]]
        b.click('[data-do="passbook"]')
        b.fill('#recordText',file.read_text())
        b.click('[data-do="reviewRecord"]')
        expect(b.locator('#transferStatus')).to_contain_text('题匣已满')
        assert not errors,errors
        browser.close()
        web.shutdown()
        print('Download and merge, repeat, cancel, damaged file, in-progress patrol and unrelated data OK')

if __name__=='__main__':
    test_passbook()

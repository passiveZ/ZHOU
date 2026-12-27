"""Black-box walkthrough. Decode only the displayed clues and control states."""
import itertools
import os
import shutil
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright, expect


def touch(panel, action):
    panel.locator(f'[data-do="{action}"]').first.tap()


def solve_tickets(page):
    tiles = page.locator('.clCuts').evaluate_all(
        'els => els.map(x=>Array.from(x.children,c=>c.innerText))')
    want, last = page.locator('.clCap .clPunch').all_inner_texts()
    for i in range(len(tiles)):
        j = next(j for j, (left, _) in enumerate(tiles) if left == want)
        if j != i:
            touch(page, f'clPiece:{i}')
            touch(page, f'clPiece:{j}')
            tiles[i], tiles[j] = tiles[j], tiles[i]
        want = tiles[i][1]
    assert want == last


def lamp_moves(page):
    cells = page.locator('.clPaper span').evaluate_all('els=>els.map(e=>e.className)')
    side = int(len(cells)**.5)
    def locations(cls):
        return {(i % side, i // side) for i, item in enumerate(cells) if cls in item}
    glass = locations('glass')
    sx, sy = min(glass)
    size = int(len(glass)**.5)
    dots = {(x-sx, y-sy) for x, y in locations('dot')}
    for angle in range(4):
        for dx, dy in itertools.product(range(side - size + 1), repeat=2):
            if {(dx+x, dy+y) for x, y in dots} == locations('ring'):
                return ([4]*angle + [int(dx>sx)]*abs(dx-sx)
                        + [2+int(dy>sy)]*abs(dy-sy))
        dots = {(size-1-y, x) for x, y in dots}
    raise ValueError('No alignment')


def tape_moves(page):
    data, diff = [], []
    for i, track in enumerate(page.locator('.clTape section').all()):
        links = track.locator('.clGauge small').inner_text()
        data.append({i} | {j for j, label in enumerate('ABC') if label in links})
        cells = track.locator('.clWave span').evaluate_all('els=>els.map(e=>e.className)')
        def pos(key):
            return next(j for j, c in enumerate(cells) if key in c)
        diff.append((pos('peak')-pos('cursor')) % 5)
    for path in itertools.product(range(-2, 3), repeat=len(data)):
        if all(sum(v for v, row in zip(path, data) if i in row) % 5 == d
               for i, d in enumerate(diff)):
            return [2*i+int(v>0) for i, v in enumerate(path) for _ in range(abs(v))]
    raise ValueError('No solution for tape')


def solve_register(page):
    names = page.locator('.clWitness .frame b').all_inner_texts()
    claims = page.locator('.clWords').all_inner_texts()
    records = page.locator('.clRegister aside > div:not(.tag) span').all_inner_texts()
    objects = page.locator('.clObjects button small').all_inner_texts()
    assert len(records) == 3 and len(names) == len(objects) == len(claims)

    def check(line, order, i=None):
        if i is None:
            i = next(i for i, name in enumerate(names) if line.startswith(name))
        x = order[i]
        if '寄存' in line:
            return (objects[x] in line) != ('没有' in line)
        if '奇数' in line or '偶数' in line:
            return x % 2 == int('偶数' in line)
        if '两端' in line or '最左' in line:
            return (x in (0, len(names)-1)) == ('最左' in line)
        y = next(order[j] for j, name in enumerate(names) if i != j and name in line)
        if '紧挨' in line:
            return abs(x-y) == 1
        if '不相邻' in line:
            return abs(x-y) > 1
        if '隔一个' in line:
            return abs(x-y) == 2
        if '右边' in line:
            return x == y+1
        if '比' in line:
            return (x > y) == ('大' in line)
        raise ValueError(line)

    answers = []
    for order in itertools.permutations(range(len(names))):
        if all(check(r, order) for r in records):
            lies = [i for i, s in enumerate(claims) if not check(s, order, i)]
            if len(lies) == 1:
                answers.append((order, lies[0]))
    assert len(answers) == 1, (records, claims, answers)
    return answers[0]


os.chdir(Path(__file__).resolve().parents[2])
with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as web, sync_playwright() as p:
    Thread(target=web.serve_forever, daemon=True).start()
    origin = os.getenv('GAME_URL', f'http://127.0.0.1:{web.server_port}/last-train/')
    browser = p.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def tap(action):
        touch(page, action)
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), name
        if os.getenv('SHOTS'):
            page.screenshot(path=os.environ['SHOTS']+name+'.png', full_page=True)
    def confirm():
        page.locator('#sheet .hot').tap()
    def close():
        page.locator('#sheet .actions button').first.tap()

    digits = []
    def memory(level):
        tap('clClock' if level < 2 else 'clRecall:2')
        btn = page.locator('.clMemory button').filter(has_text=('红伞','日记本','怀表')[level])
        digits.append(str(int(btn.get_attribute('data-memory'))+1))
        btn.tap()
        expect(page.locator('#sheet')).to_contain_text('信物')
        close()

    page.goto(origin)
    tap('claim')
    tap('clJoin:732025')
    for i, (w, h) in enumerate([(390, 844), (1366, 768), (320, 644)]):
        page.set_viewport_size({'width':w,'height':h})
        shot('desk'+str(i))
        if i < 2:
            memory(i)
        tap('clLedger')
        expect(page.locator('[data-do="clSubmit"]')).to_be_disabled()
        tap('clDevice:0')
        shot('ticket'+str(i))
        solve_tickets(page)
        expect(page.locator('.clRecovered')).to_be_visible()
        tap('clDevice:1')
        if not i:
            page.reload()
            if not page.locator('.clHero').count():
                tap('claim')
            tap('clJoin:732025')
        shot('lamp'+str(i))
        for m in lamp_moves(page):
            tap('clMove:'+str(m))
        expect(page.locator('.clRecovered')).to_be_visible()
        tap('clDevice:2')
        shot('tape'+str(i))
        for m in tape_moves(page):
            tap('clMove:'+str(m))
        expect(page.locator('.clRecovered')).to_be_visible()
        tap('clLedger')
        order, liar = solve_register(page)
        tap('clExclude'); tap('clCell:0')
        expect(page.locator('.clNo')).to_have_count(1)
        tap('clUndo'); tap('clAssign')
        expect(page.locator('.clNo')).to_have_count(0)
        for k, v in enumerate(order):
            tap('clCell:'+str(10*k+v))
        tap('clLiar:'+str(liar))
        tap('clNotes')
        expect(page.locator('.clBrief button')).to_have_count(len(order))
        page.locator('.clBrief button').last.tap()
        expect(page.locator('.clCells').last.locator('button').first).to_be_focused()
        shot('ledger'+str(i))
        tap('clSubmit')
        confirm()
        expect(page.locator('#stage h2')).to_have_text('物归原主')
        expect(page.locator('.clTheory')).to_have_count(len(order))
        page.locator('.clTheory summary').nth(liar).tap()
        shot('result'+str(i))
        tap('clNext')
    expect(page.locator('[data-do="clSignal"]')).to_be_disabled()
    for ending in (0, 1):
        tap(f'clExit:{ending}')
        tap('clRevisit')
    memory(2)
    tap('clSignal'); confirm()
    expect(page.locator('#clDialResult')).to_contain_text('没有接通')
    for i, v in enumerate(digits):
        page.select_option('#clDial'+str(i), v)
    confirm()
    expect(page.locator('#stage h2')).to_have_text('迟了十七年的红灯')
    expect(page.locator('#stage h3')).to_contain_text('2550 / 2550')
    shot('secret')
    tap('clCopy')
    share = page.locator('#clCopy').input_value()
    assert share.endswith('#claim=732025') and '🟩🟩🟩' in share and '2550' in share
    close()
    tap('clReview:1'); tap('clBack')
    tap('clHub')
    assert page.evaluate('load("claim-stats").wins') == 1
    page.set_viewport_size({'width':844,'height':390})
    tap('clInput')
    page.fill('#clCode','a1')
    confirm()
    expect(page.locator('#clCodeError')).to_contain_text('六位')
    page.fill('#clCode', '123456')
    confirm()
    tap('clDevice:0')
    tap('clStep'); confirm()
    while not page.locator('.clRecovered').count():
        tap('clStep')
    for i in (1, 2):
        tap('clDevice:'+str(i))
        tap('clDelegate'); confirm()
    tap('clLedger')
    pairs, fake = solve_register(page)
    shot('landscape')
    for i, j in enumerate(pairs):
        tap('clCell:'+str(10*i+j))
    tap('clLiar:'+str((fake+1)%4)); tap('clSubmit'); confirm()
    expect(page.locator('#stage h2')).to_contain_text('穿过了闸机')
    expect(page.locator('#stage')).to_contain_text('修复奖励 25 分')
    page.goto(origin+'#claim=123456')
    expect(page.locator('.clInvite')).to_contain_text('123456')
    tap('clJoin:123456')
    expect(page.locator('#stage h2')).to_contain_text('穿过了闸机')
    tap('clHub'); tap('clJoin:732025')
    expect(page.locator('#stage h2')).to_have_text('迟了十七年的红灯')
    assert not errors, errors
    browser.close()
    web.shutdown()
    print('第零站 OK · 九台设备 · 三批中文认领记录 · 三结局 · 独立存档 · 案号邀请 · 辅助和错判')

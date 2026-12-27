"""Browser checks. Needs: pip install playwright, and Chrome.  Run: python3 tests/page_test.py [site folder]"""
import datetime, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=SITE)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/'
FAST = """(()=>{const F=%d,d0=Date.now(),n0=performance.now(),D=Date.now.bind(Date),P=performance.now.bind(performance),st=setTimeout,si=setInterval;Date.now=()=>d0+(D()-d0)*F;performance.now=()=>n0+(P()-n0)*F;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/F,...a);window.setInterval=(f,ms,...a)=>si(f,Math.max(4,(ms||0)/F),...a)})();"""
_h = datetime.datetime.now(datetime.timezone.utc).hour - 12; NOON = f'Etc/GMT{_h:+d}' if _h else 'Etc/GMT' # about noon, so the trophy for playing at night stays out of the sums
tests, pw = [], sync_playwright().start()
exe = os.environ.get('CHROME', '/usr/bin/google-chrome'); chrome = pw.chromium.launch(executable_path=exe if os.path.exists(exe) else None, args=['--no-sandbox'])
def test(f): tests.append(f); return f
def page(save=None, fast=0, w=390, h=780, still=False, init='', ctx=None):
    c = ctx or chrome.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if still else 'no-preference', timezone_id=NOON); q = c.new_page(); q.errs = []
    q.on('pageerror', lambda x: q.errs.append(str(x)[:300]))
    if save is not None: q.add_init_script("if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('teenpatti-v1',%s)}" % json.dumps(save if isinstance(save, str) else json.dumps(save)))
    if fast: q.add_init_script(FAST % fast)
    if init: q.add_init_script(init)
    q.goto(URL); q.wait_for_timeout(250); return q
def same(a, b, what=''): assert a == b, f'{what} {a!r} is not {b!r}'

@test
def every_game_opens():
    q = page(); ids = q.evaluate('Object.keys(K.games)'); assert len(ids) >= 20, ids
    for g in ids:
        q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(150); same(q.evaluate('K.view'), g); assert q.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{g} is wider than the screen'
    same(q.errs, [])

@test
def bad_saves_are_repaired_not_wiped():
    q = page({'chips': 'abc', 'stats': None, 'fun': {'xp': 500, 'lv': 5, 'back': 'constructor', 'got': 7}, 'so': {'spider': {'p': 3}, 'sudoku': []}, 'day': {'k': 5}, 'pk': 4, 'sound': False})
    for g in q.evaluate('Object.keys(K.games)'): q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(60)
    same(q.errs, []); same(q.evaluate('Number.isFinite(K.S.chips)'), True); same(q.evaluate('K.S.fun.xp'), 500, 'points are kept'); same(q.evaluate('K.S.sound'), False)
    for s in ('[]', '5', '{"chips":1e999}', '{"chips":-5}', 'nonsense', '"x"', 'null'):
        q = page(s); same(q.errs, [], s); assert q.evaluate('K.S.chips') >= 0

def bet_blackjack(q):
    q.evaluate("K.show('blackjack')")
    for _ in range(3): q.evaluate("document.querySelector('#j-chips [data-c=\"500\"]').click()")
    q.click('#j-deal'); q.wait_for_timeout(1500)
@test
def a_reload_mid_round_gives_the_bet_back():
    for _ in range(5):
        q = page({'chips': 20000}); bet_blackjack(q)
        if q.locator('#j-stand:visible').count(): break
    assert q.evaluate('K.S.chips') < 20000; q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'), 20000)
    q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'), 20000, 'only once')
@test
def every_stake_is_covered_by_the_saved_note():
    for g, go in (('teen-patti', '#l-go'), ('three-card', '[data-a=go]'), ('roulette', '[data-a=go]'), ('hi-lo', '[data-a=go]'), ('andar-bahar', '[data-a=go]'), ('baccarat', '[data-a=go]'), ('callbreak', 'dialog[open] .cta')):
        q = page({'chips': 20000}); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(250); q.locator(go if 'l-go' in go or 'dialog' in go else f'#v-{g} {go}').first.click(); q.wait_for_timeout(700)
        c = q.evaluate("JSON.parse(localStorage.getItem('teenpatti-v1'))"); assert c['chips'] < 20000, f'{g} did not start'; same(c['chips'] + c['play'], 20000, g); q.reload(); q.wait_for_timeout(250); same(q.evaluate('K.S.chips'), 20000, g)
@test
def a_reload_mid_poker_hand_gives_everything_back():
    q = page({'chips': 20000}); q.evaluate("K.show('poker')"); q.wait_for_timeout(300); q.evaluate("document.querySelector('#v-poker dialog[open] .cta, dialog[open] .cta')?.click()"); q.wait_for_timeout(2500)
    assert q.evaluate('K.S.chips') < 20000, 'no hand started'; q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'), 20000)
@test
def a_reset_profile_has_the_starting_chips():
    for _ in range(4):
        q = page({'chips': 9000000}); bet_blackjack(q)
        if q.locator('#j-stand:visible').count(): break
    q.evaluate("K.show('teen-patti');document.querySelector('#lobby').close();document.querySelector('#m-stats').click();document.querySelector('#s-reset').click();document.querySelector('#s-reset').click()"); q.wait_for_timeout(200)
    same(q.evaluate('K.S.chips'), 20000); q.evaluate("K.show('blackjack')"); same(q.locator('#j-stand:visible').count(), 0, 'old round is gone'); q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'), 20000); same(q.errs, [])

@test
def rounds_count_once_and_arcade_runs_are_neutral():
    q = page(); q.evaluate("K.show('roulette')"); g = "(()=>{const f=K.S.fun;return[f.w,f.l,f.st,f.ls]})()"
    q.evaluate("K.fun.over('roulette',true);FX.win(500,100,document.body)"); a = q.evaluate(g); same(a[0], 1); q.evaluate("K.fun.over('roulette',null)"); same(q.evaluate(g), a, 'neutral'); q.evaluate("K.fun.over('roulette',false)"); same(q.evaluate(g), [1, 1, 0, 1])
@test
def level_chips_wait_while_at_a_friends_table():
    q = page({'chips': 20000}); q.evaluate("window.MP.game='poker'"); n = q.evaluate("(()=>{for(let i=0;i<9;i++)K.fun.over('poker',true);return K.S.chips})()"); same(n, 20000, 'wallet untouched at the table'); owe = q.evaluate('K.S.fun.owe'); assert owe > 0
    q.evaluate("window.MP.game=null"); q.wait_for_timeout(2500); same(q.evaluate('K.S.chips'), 20000 + owe); same(q.evaluate('K.S.fun.owe'), 0)
@test
def levels_match_the_old_steps():
    q = page(); same(q.evaluate("""(()=>{let t=0,bad=[];for(let l=1;l<60;l++){for(const x of[t,t+1])if(K.funTest.levelOf(x)!==l)bad.push([x,l]);t+=K.funTest.need(l)}return bad})()"""), [])
@test
def a_huge_saved_score_does_not_freeze():
    q = page({'fun': {'xp': 1e300, 'lv': 1}}); q.evaluate("K.show('fun')"); assert q.evaluate('K.S.fun.xp') <= 1e7; same(q.errs, [])

@test
def an_older_tab_steps_aside():
    c = chrome.new_context(viewport={'width': 390, 'height': 780}); a = page(ctx=c); b = page(ctx=c); a.wait_for_timeout(400)
    same(a.locator('dialog.away[open]').count(), 1); same(b.locator('dialog.away[open]').count(), 0)
    a.keyboard.press('Escape'); a.keyboard.press('Escape'); a.evaluate("K.show('poker');K.show('home')"); a.wait_for_timeout(200); same(a.locator('dialog.away[open]').count(), 1, 'can not be dismissed')
    b.evaluate('K.S.chips=777;K.save()'); a.evaluate('K.S.chips=5;K.save()'); same(b.evaluate("JSON.parse(localStorage.getItem('teenpatti-v1')).chips"), 777)

CLOCK = "(()=>{const D=Date;window.__off=%d;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+window.__off)}static now(){return D.now()+window.__off}}})();"
DAY = 864e5
@test
def finished_goals_are_paid_at_midnight():
    q = page({'chips': 20000}, init=CLOCK % 0); q.evaluate("K.show('daily')"); q.wait_for_timeout(100)
    q.evaluate("(()=>{const t=K.daily,d=K.S.day;d.base=d.t.map(x=>t.TASKS[x][3](K.S)-t.TASKS[x][2]);K.save()})()"); q.evaluate(f"K.show('home');window.__off={DAY}"); q.evaluate("K.show('daily')"); q.wait_for_timeout(200)
    got = q.evaluate('K.S.chips-20000'); assert got > 0, 'nothing paid'; assert 'finished before' in q.evaluate("document.querySelector('#v-daily').innerText"); same(q.evaluate('K.S.day.st'), 1)
    q.evaluate("K.show('home');K.show('daily')"); same(q.evaluate('K.S.chips-20000'), got, 'only once')
@test
def a_wrong_clock_long_ago_does_not_freeze_the_streak():
    q = page(init=CLOCK % 0); q.evaluate("K.daily.day();K.S.day.last='2030-1-1';K.S.day.st=4")
    for n in (1, 2, 3):
        q.evaluate("K.show('daily');(()=>{const t=K.daily,d=t.day();d.base=d.t.map(x=>t.TASKS[x][3](K.S)-t.TASKS[x][2])})();K.show('home');K.show('daily')"); q.locator('#y-l button', has_text='Collect').first.click(); same(q.evaluate('K.S.day.st'), n); q.evaluate(f'window.__off+={DAY}')
@test
def a_damaged_spin_date_does_not_lock_the_wheel():
    q = page({'day': {'spin': 5}}); same(q.evaluate('K.daily.can()'), True)
@test
def a_reset_while_blackjack_settles_is_quiet():
    for _ in range(8): # draw until the hand is over, then reset during the short wait before it pays
        q = page({'chips': 20000}); bet_blackjack(q)
        for _ in range(9):
            if not q.locator('#j-hit:visible:not([disabled])').count(): break
            q.click('#j-hit'); q.wait_for_timeout(480)
        q.evaluate('K.games.blackjack.reset()'); q.wait_for_timeout(700); same(q.errs, [])
@test
def one_spin_a_day_even_if_the_clock_goes_back():
    q = page(init=CLOCK % 0); q.evaluate("K.S.day.spin=(d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`)(new Date())"); same(q.evaluate('K.daily.can()'), False)
    q.evaluate(f'window.__off=-{DAY}'); same(q.evaluate('K.daily.can()'), False); q.evaluate(f'window.__off={DAY}'); same(q.evaluate('K.daily.can()'), True)

@test
def a_host_can_not_put_markup_on_the_page():
    q = page(); same(q.evaluate("""JSON.stringify(MP.scrub({a:'<img src=x onerror=1>',n:[{p:'x&"`y'}],k:5}))"""), '{"a":"img src=x onerror=1","n":[{"p":"xy"}],"k":5}')
@test
def keyboard_focus_returns_from_the_tray():
    q = page(); q.evaluate("K.show('teen-patti');document.querySelector('dialog[open]')?.close()"); q.wait_for_timeout(1600); q.focus('#fab'); q.keyboard.press('Enter'); q.wait_for_timeout(150); q.evaluate("document.querySelector('#tray button').focus()"); q.keyboard.press('Escape'); q.wait_for_timeout(100); same(q.evaluate('document.activeElement.id'), 'fab')
@test
def small_phones_on_their_side_can_reach_everything():
    for g in ('blackjack', 'poker', 'three-card', 'sudoku'):
        for w, h in ((620, 360), (740, 360)):
            q = page({'chips': 20000}, w=w, h=h); q.evaluate(f"K.show('{g}');document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); q.wait_for_timeout(300)
            r = q.evaluate("(()=>{const f=document.querySelector('.view:not([hidden])>footer'),b=f.getBoundingClientRect();f.scrollTop=0;return[f.scrollWidth-f.clientWidth,[...f.querySelectorAll('*')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().top<b.top-1).length]})()"); same(r, [0, 0], f'{g} {w}x{h} [too wide, cut at the top]')
    for w, h in ((620, 360), (740, 360), (844, 390), (915, 412)):
        q = page(w=w, h=h); q.evaluate("K.show('teen-patti')"); q.wait_for_timeout(300); r = q.evaluate("(()=>{const b=document.querySelector('#l-go').getBoundingClientRect();return b.height>20&&document.querySelector('#l-go').checkVisibility()})()"); assert r; q.click('#l-go'); q.wait_for_timeout(4000)
        q.wait_for_timeout(700); assert q.evaluate("(()=>{const f=document.querySelector('#fab').getBoundingClientRect(),e=document.elementFromPoint(f.x+25,f.y+25);return !!e?.closest('#fab')&&f.top>60})()"), 'the tomato covers the header'
        out = q.evaluate("[...document.querySelectorAll('#acts button')].filter(b=>b.checkVisibility()).map(b=>b.getBoundingClientRect()).filter(r=>r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0).length"); same(out, 0, f'{w}x{h} buttons off screen:'); same(q.errs, [])
@test
def long_play_has_no_errors():
    q = page({'chips': 500000, 'speed': 'quick'}, fast=15)
    for g, a in (('teen-patti', '#acts button,#b-next,#l-go'), ('poker', 'button'), ('blackjack', 'button'), ('rummy', 'button'), ('callbreak', 'button'), ('hi-lo', 'button')):
        q.evaluate(f"K.show('{g}')")
        for _ in range(60): q.evaluate("a=>{const b=[...document.querySelectorAll(a)].filter(b=>b.checkVisibility()&&!b.disabled&&!/home|menu|stats|leave|rules|back|lobby/i.test((b.id||'')+b.textContent+(b.ariaLabel||'')));b[Math.random()*b.length|0]?.click()}", f"#v-{g} :is({a}),dialog[open] button.cta"); q.wait_for_timeout(25)
    same(q.errs, []); assert q.evaluate('Number.isFinite(K.S.chips)&&K.S.chips>=0')

# Night Plus regression cases
@test
def bonus():
    q=page(init=CLOCK%0)
    same(q.evaluate("""()=>{let d=K.daily.day(),c=K.S.chips;d.got=[true,true,true];d.all=false;window.__off=86400000;K.daily.day();K.daily.day();return K.S.chips-c}"""),5000)
@test
def midnight():
    q=page(init=CLOCK%0)
    same(q.evaluate("""()=>{let d=K.daily.day();d.t[2]='bubble';d.base[2]=0;K.show('bubble');window.__off=86400000;let a=K.games.bubble.a;a.add(2000);a.over('test');K.daily.day();return d.got[2]}"""),False)
@test
def rollback():
    q=page(init=CLOCK%0)
    q.evaluate("""K.show('pairs');K.games.pairs.setup();document.querySelector('[data-mode=daily]').click();document.querySelector('#np-grid button').click();K.show('home');window.__off=-86400000;K.show('pairs')""")
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).open"),[0])
    q.evaluate('window.__off=86400000')
    q.wait_for_timeout(1350)
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).open"),[])
@test
def focus():
    q=page()
    q.evaluate("K.show('home')")
    q.fill('#np-bar input','memory')
    q.keyboard.press('Tab')
    q.focus('#np-links [aria-pressed]')
    q.keyboard.press('Space')
    same(q.evaluate("document.activeElement.getAttribute('aria-pressed')"),'true')
    q.click('#np-fav')
    q.click('#np-links [aria-pressed]')
    same(q.evaluate('document.activeElement.id'),'np-fav')
@test
def ownership():
    q=page()
    q.evaluate("""()=>{K.show('pairs');let b=document.querySelectorAll('#np-grid button'),c=JSON.parse(localStorage['night.plus.round']).cards;b[0].click();b[c.findIndex(x=>x!==c[0])].click();dispatchEvent(new StorageEvent('storage',{key:'teenpatti-v1-tab',newValue:'new'}));localStorage['night.plus.round']='newer'}""")
    q.wait_for_timeout(1000)
    same(q.evaluate("localStorage['night.plus.round']"),'newer')
@test
def bad_round():
    q=page()
    q.evaluate("""()=>{K.show('pairs');let r=JSON.parse(localStorage['night.plus.round']);r.open=[0,1,2];localStorage['night.plus.round']=JSON.stringify(r);localStorage['night.plus.records']=JSON.stringify({classic:{toString:null},quick:12})}""")
    q.reload()
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).open"),[])
    same(q.errs,[])
@test
def records():
    q=page(init="localStorage['night.plus.records']='[]'")
    q.evaluate("""()=>{K.show('pairs');let b=document.querySelectorAll('#np-grid button'),c=JSON.parse(localStorage['night.plus.round']).cards;for(let i of new Set(c)){b[c.indexOf(i)].click();b[c.lastIndexOf(i)].click()}}""")
    same(q.evaluate("JSON.parse(localStorage['night.plus.records']).classic"),8)
@test
def reset():
    q=page()
    q.evaluate("K.show('pairs');K.show('home');for(let g of Object.values(K.games))g.reset?.()")
    same(q.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('night.plus.'))"),[])
@test
def searches():
    q=page()
    q.evaluate("K.show('home')")
    for term in ['आज','🎲','...']:
        q.fill('#np-bar input',term)
        q.press('#np-bar input','Enter')
        same(q.evaluate('K.view'),'home')
    q.fill('#np-bar input','Ｍｅｍｏｒｙ')
    same(q.locator('#np-links span').count(),1)
@test
def history():
    q=page(init="sessionStorage.demoOpened=1;localStorage['night.plus.history']=JSON.stringify(Array(10000).fill('pairs'))")
    q.evaluate("K.show('home')")
    same(q.locator('#np-links span').count(),1)
@test
def malformed_moves():
    q=page()
    q.evaluate("""()=>{K.show('pairs');let r=JSON.parse(localStorage['night.plus.round']);r.moves={toString:null};localStorage['night.plus.round']=JSON.stringify(r)}""")
    q.reload()
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).moves"),0)
    same(q.errs,[])
@test
def ownership_gap():
    q=page()
    same(q.evaluate("""()=>{K.show('pairs');localStorage['teenpatti-v1-tab']='other';localStorage['night.plus.round']='safe';document.querySelector('#np-grid button').click();K.games.pairs.reset();return localStorage['night.plus.round']}"""),'safe')
@test
def future_clock():
    q=page(init=CLOCK%0)
    q.evaluate("""window.__off=86400000*1500;K.show('pairs');K.games.pairs.setup();document.querySelector('[data-mode=daily]').click();document.querySelector('#np-grid button').click();window.__off=0;K.show('home');K.show('pairs')""")
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).open"),[0])
    q.evaluate("window.__off=86400000;K.show('home');K.show('pairs')")
    same(q.evaluate("JSON.parse(localStorage['night.plus.round']).open"),[])


@test
def save_manager():
    q=page(still=True)
    q.set_default_timeout(6000)
    q.evaluate("K.show('home')")
    q.evaluate("K.show('home')"); q.click('#m-more'); q.click('#more button:has-text("Saved games")'); q.click('#vnew')
    q.fill('#vform [name=name]','First <save>')
    q.fill('#vform [name=chips]','123456')
    q.fill('#vform [name=won]','5')
    q.click('#vform button')
    assert 'Wins' in q.inner_text('#verror')
    q.fill('#vform [name=hands]','12')
    q.click('#vform button')
    same(q.inner_text('.vslot strong'),'First <save>')
    same(q.evaluate('K.S.chips'),20000)
    q.click('button:text-is("Edit")');q.fill('#vform [name=chips]','45678');q.click('#vform button')
    with q.expect_download() as info: q.click('button:text-is("Export")')
    path=info.value.path()
    q.set_input_files('#vfile',{'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
    q.wait_for_selector('#vnotice:has-text("Nothing changed")')
    same(q.locator('.vslot').count(),1)
    q.set_input_files('#vfile',str(path));q.wait_for_selector('#vnotice:has-text("Imported")')
    same(q.locator('.vslot').count(),2)
    q.locator('.vslot').last.get_by_text('Delete',exact=True).click();q.click('#gdb button')
    q.click('button:text-is("Load")')
    with q.expect_navigation(): q.click('#gdb button')
    same(q.evaluate('[K.S.chips,K.S.hands,K.S.won]'),[45678,12,5])
    q.locator('.vslot').first.get_by_text('Load',exact=True).click()
    with q.expect_navigation(): q.click('#gdb button')
    same(q.evaluate('K.S.chips'),20000)
    q.click('#vedit');q.fill('#vform [name=chips]','105')
    with q.expect_navigation(): q.click('#vform button')
    same(q.evaluate('K.S.chips'),105)
    same(q.errs,[])


@test
def phone_hand_rules():
    q=page(w=320,h=568,still=True)
    q.set_default_timeout(5000)
    q.evaluate("K.show('teen-patti');document.querySelector('[name=variant][value=mix]').checked=true;document.querySelector('#l-go').click()")
    bar=q.locator('#hand-rule')
    assert bar.is_visible()
    assert bar.locator('b').inner_text() and 'Surprise' not in bar.inner_text()
    bar.click()
    same(q.inner_text('#gdh'),bar.locator('b').inner_text())
    q.click('#gd-x')
    for w,h in [(320,568),(390,844),(568,320),(740,360),(915,412)]:
        q.set_viewport_size({'width':w,'height':h})
        # Exercise all labels with the live table font and phone layout.
        checks=q.evaluate("""()=>{
            const b=document.querySelector('#hand-rule'), title=b.firstChild, brief=b.lastChild
            const old=[title.textContent,brief.textContent], errors=[]
            const labels=[...document.querySelectorAll('#lform [name=variant]')].filter(x=>x.value!=='mix')
            for(const x of labels){
                const t=x.closest('label').querySelector('b')
                title.textContent=t.textContent
                brief.textContent=t.nextSibling?.textContent||''
                if(!brief.textContent||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
                   document.documentElement.scrollWidth>innerWidth||b.getBoundingClientRect().bottom>
                   document.querySelector('#ftoasts').getBoundingClientRect().top) errors.push(x.value)
            }
            title.textContent=old[0];brief.textContent=old[1]
            return [labels.length,errors]
        }""")
        assert checks==[14,[]],(w,h,checks)
    q.click('#m-home')
    assert not bar.is_visible()
    same(q.errs,[])

@test
def solo_levels():
    for g,key in [('teen-patti',''),('poker','pk'),('rummy','rm'),('callbreak','cb')]:
        q=page(w=360,h=740,still=True)
        q.set_default_timeout(7000)
        q.evaluate("g=>K.show(g)",g)
        q.click('dialog[open] .qs button')
        q.locator('dialog[open] input[name=level][value=hard]').click()
        if key=='pk':
            q.locator('dialog[open] input[name=style][value=sticky]').click()
        q.locator('dialog[open] form .cta').click()
        q.wait_for_timeout(400)
        same(q.evaluate("k=>(k?K.S[k]:K.S).level",key),'hard',g)
        q.reload(); q.wait_for_timeout(300)
        q.evaluate("g=>K.show(g)",g)
        same(q.locator('dialog[open] input[name=level]:checked').input_value(),'hard',g)
        if key=='pk': same(q.locator('dialog[open] input[name=style]:checked').input_value(),'sticky')
        same(q.errs,[],g)
        q.context.close()

@test
def room_levels():
    # Replace only the lobby connection in this temporary browser response.
    for game,seats in [('poker',5),('teen-patti',5),('rummy',4),('callbreak',4)]:
        q=page(w=360,h=740,still=True)
        q.set_default_timeout(7000)
        def fake(route):
            source=route.fetch().text()
            hook="""window.testHost=(count)=>{
                link={kind:'web',code:'ABC123',send(){},stop(){}}
                Object.assign(MP,{on:true,host:true,me:'p1',people:Array.from({length:count},(_,i)=>person('p'+(i+1),'Player '+(i+1),i)),waiting:[],game:null})
                screen='room';draw(1);paint()
            };"""
            route.fulfill(body=source.replace('function hostRoom(){',hook+'function hostRoom(){'),content_type='application/javascript')
        q.route('**/mp.js*',fake)
        q.reload(); q.wait_for_timeout(300)
        q.evaluate("K.show('friends');testHost(2)")
        q.locator('#mp-gm input[value="'+game+'"]').click()
        if game!='callbreak':
            assert not q.locator('[name=mpo-level]').first.is_visible()
            q.click('#mp-b1')
            same(q.inner_text('#mp-bn'),'1')
            q.click('#mp-clear')
            same(q.inner_text('#mp-bn'),'0')
            q.click('#mp-fill')
        same(q.inner_text('#mp-bn'),str(seats-2))
        assert q.is_disabled('#mp-b1')
        q.locator('[name=mpo-level][value=easy]').click()
        if game=='poker':
            q.locator('[name=mpo-style][value=sticky]').click()
            q.evaluate('testHost(3)')
            same(q.inner_text('#mp-bn'),'2')
            q.evaluate('testHost(2)')
        assert q.evaluate("document.querySelector('#mp-gf').scrollWidth<=document.querySelector('#mp-gf').clientWidth+1")
        q.click('#mp-go')
        q.wait_for_timeout(750)
        same(q.evaluate('[MP.game,MP.opts.bots,MP.opts.level]'),[game,seats-2,'easy'])
        if game=='poker':same(q.evaluate('MP.opts.style'),'sticky')
        same(q.locator('#v-'+game+' .seat').count(),seats-1,game)
        same(q.errs,[],game)
        q.context.close()

@test
def solitaire_levels():
    q=page(w=360,h=740,still=True)
    q.set_default_timeout(5000)
    q.evaluate("K.show('solitaire')")
    for option,draw in [(2,1),(1,1),(3,3)]:
        q.click('#v-solitaire [data-a=new]')
        q.click('#gd input[name=draw][value="'+str(option)+'"]')
        q.click('#gd .cta')
        same(q.evaluate('[K.S.so.assisted,K.S.so.now.n,K.S.so.now.st.p[0].length]'),[int(option==2),draw,24])
        q.keyboard.press('d')
        same(q.evaluate('K.S.so.now.st.p[1].length'),draw)
        q.click('#v-solitaire [data-a=undo]')
        same(q.evaluate('K.S.so.now.st.p[0].length'),24)
        q.reload()
        q.evaluate("K.show('solitaire')")
        same(q.evaluate('[K.S.so.assisted,K.S.so.now.n]'),[int(option==2),draw])
    same(q.errs,[])

@test
def arcade_levels():
    q=page(w=360,h=740,still=True)
    q.set_default_timeout(4500)
    for game,limits in [('bubble',[7,5,3]),('jewels',[32,25,18]),('gem-drop',[5,3,1]),('blocks',[2,4,6]),('mahjong',[5,3,1])]:
        q.evaluate("g=>K.show(g)",game)
        for mode,limit in enumerate(limits,1):
            q.click('#v-'+game+' [data-a=new]')
            q.click('#gd input[name=difficulty][value="'+str(mode)+'"]')
            q.click('#gd .cta')
            same(q.evaluate('K.games[K.view].a.limit'),limit,game)
            if game!='blocks':
                same(q.evaluate("K.games[K.view].g.hud().find(x=>['Moves','Shakes','Shuffles','Shots to new row'].includes(x[0]))[1]"),limit,game)
            else: assert q.evaluate("K.games.blocks.g.list().every(b=>b.y<K.games.blocks.a.limit)")
    q.reload()
    same(q.evaluate("['bubble','jewels','gem-drop','blocks','mahjong'].map(id=>K.S.ar[id].difficulty)"),[3]*5)
    same(q.errs,[])


@test
def more_solitaire_modes():
    q=page(w=360,h=740,still=True)
    q.set_default_timeout(6000)
    for game,values in [('freecell',[5,6,7,8]),('spider',[1,2,4]),('pyramid',[1,2,3]),('tripeaks',[1,2,3])]:
        q.evaluate("g=>K.show(g)",game)
        for value in values:
            q.click('#v-'+game+' [data-a=new]')
            q.click('#gd input[value="'+str(value)+'"]')
            q.click('#gd .cta')
            if game in ('freecell','spider'):
                same(q.evaluate("K.S.so[K.view].now.n"),value,game)
                if game=='freecell': same(q.evaluate("K.S.so.freecell.now.n"),value,game)
            else: same(q.is_disabled('#v-'+game+' [data-a=hint]'),value==3,game)
        q.reload()
        q.evaluate("g=>K.show(g)",game)
        if game=='freecell': same(q.evaluate('K.S.so.freecell.now.n'),8)
        if game in ('tripeaks','pyramid'): assert q.is_disabled('#v-'+game+' [data-a=hint]')
    same(q.errs,[])

@test
def hilo_remaining_cards():
    q=page(w=360,h=740,still=True)
    q.set_default_timeout(6500)
    q.evaluate("K.show('hi-lo'); K.shuffle=()=>K.DECK.slice()")
    q.click('#v-hi-lo [data-a=go]')
    q.wait_for_selector('#v-hi-lo button[data-k=eq]')
    assert '16.49' in q.inner_text('#v-hi-lo button[data-k=eq]')
    q.click('#v-hi-lo button[data-k=lo]')
    q.wait_for_selector('#v-hi-lo button[data-k=cash]')
    assert '12.0%' in q.inner_text('#v-hi-lo button[data-k=hi]')
    q.click('#v-hi-lo button[data-k=cash]')
    same(q.errs,[])


@test
def hint_moves_are_not_paid():
    q=page({'chips':20000},fast=12,still=True); q.evaluate("K.show('solitaire')"); q.wait_for_timeout(200)
    for _ in range(900):
        q.evaluate("(()=>{const v=document.querySelector('#v-solitaire'),p=v.querySelector('.play-step');if(p&&p.checkVisibility())p.click();else v.querySelector('[data-a=hint]').click()})()"); q.wait_for_timeout(40)
        if 'Cleared' in q.inner_text('#v-solitaire') or q.evaluate('K.S.chips')>20000: break
    assert 'Cleared with help' in q.inner_text('#v-solitaire'); assert q.evaluate('K.S.chips')<=20100; assert not q.evaluate('K.S.so.w'); same(q.evaluate('K.S.fun.w'),0); same(q.errs,[])

@test
def new_games_count_towards_levels():
    q=page(still=True); q.evaluate("K.show('lines')"); q.wait_for_timeout(200)
    q.evaluate("K.S.mg={lines:{two:1}}")
    for _ in range(3): q.evaluate("[...document.querySelectorAll('#v-lines .ce button')].forEach(b=>b.click())")
    assert q.evaluate('K.S.fun.xp')>0; assert 'lines' in q.evaluate('K.S.fun.games')

@test
def a_dead_end_does_not_follow_a_reset():
    q=page(still=True); q.evaluate("K.show('pyramid')"); q.wait_for_timeout(300)
    for _ in range(900):
        q.evaluate("(()=>{const v=document.querySelector('#v-pyramid');const c=[...v.querySelectorAll('.card')];c[Math.random()*c.length|0]?.click();if(Math.random()<.3)v.querySelector('[data-stock]')?.click()})()")
        if 'No moves' in q.inner_text('#v-pyramid'): break
    assert 'No moves' in q.inner_text('#v-pyramid')
    q.evaluate("K.show('teen-patti');document.querySelector('#lobby').close();document.querySelector('#m-stats').click();document.querySelector('#s-reset').click();document.querySelector('#s-reset').click()"); q.wait_for_timeout(200)
    q.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());K.show('pyramid')"); q.wait_for_timeout(200); same(q.evaluate('K.S.fun.l'),0)

@test
def the_first_room_is_a_theme():
    q=page(still=True); q.evaluate("K.S.fun.th='first';K.fun.dress();K.show('poker')"); q.wait_for_timeout(200); same(q.evaluate("[document.querySelector('#app').classList.contains('neon4'),getComputedStyle(document.querySelector('#room')).display]"),[False,'block'])

@test
def the_theme_button_changes_the_home_page():
    q=page(still=True); wall="getComputedStyle(document.documentElement).getPropertyValue('--wall')"; a=q.evaluate(wall); same(q.locator('#looks').count(),0); q.click('#h-look'); q.click('[data-look=holi]'); assert q.evaluate(wall)!=a; q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.fun.th'),'holi'); same(q.errs,[])

@test
def four_in_a_row_plays_to_the_end_and_pays_once():
    q=page({'chips':20000,'mg':{'four':{'lv':0}}},still=True); q.evaluate("K.show('four')"); won=0
    for _ in range(12):
        for _ in range(30):
            if q.inner_text('#v-four [data-a=new]')=='Play again': break
            q.evaluate("(()=>{const h=document.querySelector('#v-four [data-a=hint]');if(h.disabled)return;h.click();const c=+/Column (\\d)/.exec(document.querySelector('#v-four .status').textContent)[1];document.querySelectorAll('#v-four .cols button')[c-1].click()})()"); q.wait_for_timeout(330)
        s=q.evaluate('K.S.mg.four'); 
        if s.get('w'): won=1; break
        q.click('#v-four [data-a=new]'); q.wait_for_timeout(200)
    assert won; same(q.evaluate('K.S.chips'),20540,'five hints or more leave a fifth, plus 500 for the first win trophy'); assert q.evaluate('K.S.fun.w')==1; same(q.errs,[])
@test
def leaving_while_the_opponent_thinks_is_safe():
    q=page(); 
    for g,s in (('four','.cols button'),('lines','.ce button')):
        q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); q.evaluate(f"document.querySelectorAll('#v-{g} {s}')[4].click();K.show('home')"); q.wait_for_timeout(2300); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); assert 'Your turn' in q.inner_text(f'#v-{g} .status'), g
        q.evaluate(f"document.querySelectorAll('#v-{g} {s}')[2].click();K.games['{g}'].reset();K.show('{g}')"); q.wait_for_timeout(1500); n=q.evaluate("g=>g==='four'?document.querySelectorAll('#v-four .ds').length:document.querySelectorAll('#v-lines [data-c]').length",g); same(n,0,g+' cleared')
    same(q.errs,[])
@test
def two_friends_can_share_a_phone():
    q=page({'chips':20000,'mg':{'four':{'two':1},'lines':{'two':1,'cl':1}}},still=True); q.evaluate("K.show('four')"); q.wait_for_timeout(100)
    for c in (0,1,0,1,0,1,0): q.evaluate("c=>document.querySelectorAll('#v-four .cols button')[c].click()",c); q.wait_for_timeout(110)
    assert 'Player 1 wins' in q.inner_text('#v-four .status'); same(q.evaluate('K.S.chips'),20000); same(q.evaluate('[K.S.fun.w,K.S.fun.l]'),[0,0])
    q.evaluate("K.show('lines')")
    for i in (0,3,1,4,2): q.evaluate("i=>document.querySelectorAll('#v-lines .ce button')[i].click()",i)
    assert 'Player 1 wins' in q.inner_text('#v-lines .status'); same(q.errs,[])
@test
def sliding_tiles_solve_and_save_the_best_time():
    q=page({'chips':20000,'mg':{'slide':{'lv':0,'pic':'peacock'}}},still=True); q.evaluate("Math.random=()=>0.4;K.show('slide')"); q.wait_for_timeout(100)
    ok=q.evaluate("""async()=>{const els=[...document.querySelectorAll('#v-slide .in button')],pos=()=>{const t=Array(9).fill(0);els.forEach((e,i)=>{const m=/row (\\d), column (\\d)/.exec(e.ariaLabel);t[(m[1]-1)*3+(m[2]-1)]=i+1});return t},goal='123456780';let s=pos().join(''),seen=new Map([[s,null]]),Q=[s];while(Q.length&&!seen.has(goal)){const c=Q.shift(),g=c.indexOf('0');for(const j of[g%3?g-1:-1,g%3<2?g+1:-1,g-3,g+3])if(j>=0&&j<9){const a=[...c];a[g]=a[j];a[j]='0';const k=a.join('');if(!seen.has(k)){seen.set(k,[c,c[j]]);Q.push(k)}}}const path=[];let k=goal;while(seen.get(k)){path.unshift(seen.get(k)[1]);k=seen.get(k)[0]}for(const t of path)els[t-1].click();return path.length}""")
    q.wait_for_timeout(200); assert ok; assert 'Solved' in q.inner_text('#v-slide .status'); same(q.evaluate('K.S.chips'),20800); assert q.evaluate('K.S.mg.slide.b3')>=1; same(q.errs,[])
    assert q.evaluate("new Promise(r=>{const i=new Image;i.onload=()=>r(true);i.onerror=()=>r(false);i.src=document.querySelector('#v-slide .in span').style.backgroundImage.slice(5,-2)})"),'the picture loads'
@test
def minefield_can_be_cleared_with_flags_and_numbers():
    q=page({'chips':20000,'mg':{'mines':{'lv':0}}},still=True); q.evaluate("K.show('mines')"); b='#v-mines .bd button'; q.evaluate("b=>document.querySelectorAll(b)[27].click()",b)
    q.click('#v-mines [data-a=flag]'); i=q.evaluate("b=>[...document.querySelectorAll(b)].findIndex(e=>!e.classList.contains('op'))",b); q.locator(b).nth(i).click(); same(q.locator('#v-mines .fl').count(),1); q.locator(b).nth(i).click(); same(q.locator('#v-mines .fl').count(),0); q.click('#v-mines [data-a=flag]')
    for _ in range(70):
        if 'cleared' in q.inner_text('#v-mines .status'): break
        q.click('#v-mines [data-a=hint]'); q.evaluate("document.querySelector('#v-mines .tip:not(.op)').click()")
    assert 'cleared' in q.inner_text('#v-mines .status'); assert 20560<=q.evaluate('K.S.chips')<=20800; q.click('#v-mines [data-a=new]'); same(q.locator('#v-mines .op').count(),0); same(q.errs,[])
@test
def holding_a_square_flags_it_and_does_not_open_it():
    q=page(still=True); q.evaluate("K.show('mines')"); q.wait_for_timeout(100); r=q.locator('#v-mines .bd button').nth(5).bounding_box(); q.mouse.move(r['x']+9,r['y']+9); q.mouse.down(); q.wait_for_timeout(450); q.mouse.up(); same([q.locator('#v-mines .fl').count(),q.locator('#v-mines .op').count()],[1,0])
@test
def diya_levels_unlock_and_stars_pay_once():
    q=page({'chips':20000},still=True); q.evaluate("K.show('lights')")
    def solve():
        for _ in range(20):
            if 'All lit' in q.inner_text('#v-lights .status'): return
            q.evaluate("(()=>{document.querySelector('#v-lights [data-a=hint]').click();document.querySelector('#v-lights .tip').click()})()")
    solve(); same(q.evaluate('K.S.chips'),20600,'one star with hints'); q.wait_for_timeout(500); q.click('#gd .sub'); solve(); same(q.evaluate('K.S.chips'),20600,'no second pay'); q.wait_for_timeout(500); q.click('#gd .cta'); assert 'Level 2' in q.inner_text('#v-lights .status'); q.evaluate("K.games.lights.setup()"); same(q.locator('#gd .lvg input').count(),120); q.check('#gd .lvg input[value="37"]',force=True); q.click('#gd .cta'); assert 'Level 37' in q.inner_text('#v-lights .status'); same(q.errs,[])
@test
def damaged_records_do_not_break_the_new_games():
    for bad in ([1],5,{'four':3,'lines':{'lv':99},'slide':{'pic':'constructor','lv':'x','b3':-4},'mines':{'b0':'z'},'lights':{'top':1e9,'s3':7}}):
        q=page({'mg':bad})
        for g in ('four','lines','slide','mines','lights'): q.evaluate(f"K.show('{g}');document.querySelector('#m-stats').click();document.querySelector('#gd').close();K.games['{g}'].setup();document.querySelector('#gd').close()"); q.wait_for_timeout(60)
        same(q.errs,[])
@test
def pairs_pay_by_moves_but_not_for_a_replay():
    q=page({'chips':20000},still=True); q.evaluate("K.show('pairs');K.games.pairs.setup();document.querySelector('[data-mode=quick]').click()")
    play="(()=>{const b=document.querySelectorAll('#np-grid button'),c=JSON.parse(localStorage['night.plus.round']).cards;for(const f of new Set(c)){b[c.indexOf(f)].click();b[c.lastIndexOf(f)].click()}})()"
    q.evaluate(play); q.wait_for_timeout(100); same(q.evaluate('K.S.chips'),20600); q.click('#np-replay'); q.evaluate(play); same(q.evaluate('K.S.chips'),20600); same(q.errs,[])
@test
def new_games_fit_every_screen():
    for w,h in ((360,620),(390,780),(740,360),(1366,768)):
        q=page({'mg':{'mines':{'lv':2},'slide':{'lv':2},'lights':{'top':40}}},w=w,h=h,still=True)
        for g in ('four','lines','ultimate','slide','mines','lights','pairs'):
            q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(120); r=q.evaluate("g=>{const v=document.querySelector('#v-'+g),b=v.querySelector('.bd,#np-grid').getBoundingClientRect(),f=v.querySelector('footer')?.getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect().bottom;return[b.left>=-1&&b.right<=innerWidth+1&&b.top>=h-1,!f||b.right<=f.left+1||b.bottom<=f.top+13,b.width>=150]}",g); same(r,[True,True,True],f'{g} {w}x{h}')
        same(q.errs,[])

@test
def saves_travel_as_text_in_the_app():
    q=page({'chips':4321},still=True,init="window.__TAURI_INTERNALS__={invoke:()=>Promise.reject()}"); q.evaluate("K.show('saves');document.querySelector('#vnew').click();document.querySelector('#vform').requestSubmit()"); q.wait_for_timeout(150)
    q.evaluate("[...document.querySelectorAll('#vlist .vslot button')].find(b=>b.textContent==='Export').click()"); s=q.input_value('#gd textarea'); same(json.loads(s)['profile']['chips'],4321)
    q.evaluate("document.querySelector('#gd').close();document.querySelector('#vimport').click()"); q.fill('#gd textarea','nonsense'); q.click('#gd .cta'); assert 'not a Card Night save' in q.inner_text('#gd'); q.fill('#gd textarea',s); q.click('#gd .cta'); same(q.locator('#vlist .vslot').count(),2); same(q.errs,[])

@test
def the_dealer_can_be_renamed_and_redrawn():
    q=page({'chips':20000}); a=q.evaluate("document.querySelector('#k-stage .bust').innerHTML"); q.click('#h-dealer'); q.fill('#gd input','<b>Pinky "didi"'); q.click('#gd [data-x=gl]'); q.click('#gd [data-k=cu][data-v="2"]'); q.click('#gd .cta')
    d=q.evaluate('K.S.dealer'); same([d['n'],d['gl'],d['cu']],['bPinky didi',1,2]); q.reload(); q.wait_for_timeout(400); same(q.evaluate("[...document.querySelectorAll('.dkb b')].map(e=>e.textContent)"),['bPinky didi']*4); assert q.evaluate("document.querySelector('#k-stage .bust').innerHTML")!=a; assert 'bPinky didi' in q.evaluate("document.querySelector('#j-d .av').ariaLabel")
    q.evaluate("K.show('saves');document.querySelector('#vnew').click();document.querySelector('#vform').requestSubmit()"); q.wait_for_timeout(150); same(q.locator('#vlist .vslot').count()>=1,True); same(q.errs,[])
    for bad in (5,[],{'n':{},'sk':99,'cu':-1,'vi':'x'}):
        q=page({'dealer':bad}); same(q.evaluate('K.dealer.who().n'),'Raju'); same(q.errs,[])
@test
def the_dealer_never_covers_a_player():
    for w,h in ((360,620),(390,780),(740,360),(1366,768)):
        for g,n in (('teen-patti',1),('teen-patti',2),('teen-patti',3),('teen-patti',4),('poker',1),('poker',3),('poker',4),('callbreak',3),('rummy',2)):
            q=page({'chips':200000,'opp':n,'pk':{'stake':1,'opp':n},'rm':{'opp':n}},w=w,h=h); q.evaluate(f"K.show('{g}');document.querySelector('dialog[open] .cta')?.click()"); q.wait_for_timeout(900)
            r=q.evaluate("g=>{const t=K.dealer.tables[g],b=t.b.getBoundingClientRect(),k=t.k.querySelector('b').getBoundingClientRect(),o=(a,c)=>Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left))*Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)),s=t.st.getBoundingClientRect();return[Math.max(0,...[...t.st.querySelectorAll('.seat .av,.seat .plate')].map(e=>e.getBoundingClientRect()).flatMap(e=>[o(e,b)/b.width/b.height,o(e,k)/k.width/k.height])),b.top>=s.top-1&&b.left>=s.left-1&&b.right<=s.right+1]}",g)
            assert r[0]<.2 and r[1],f'{g} with {n} at {w}x{h}: {r}'
        same(q.errs,[])
@test
def cards_leave_the_dealers_hands_and_the_rangoli_fills_with_the_pot():
    q=page({'chips':200000}); q.evaluate("K.show('teen-patti')"); q.evaluate("window.__f=0;const d=K.dealt;K.dealt=(...a)=>{window.__f++;d(...a)};document.querySelector('#l-go').click()"); q.wait_for_function('__f>=15',timeout=12000); q.wait_for_timeout(600); same(q.evaluate('__f'),15); a=q.evaluate("document.querySelectorAll('#stage .pt.on').length"); assert 1<=a<=8,a
    for _ in range(14):
        if q.locator('#b-raise:not([disabled]):visible').count(): q.click('#b-raise')
        elif q.locator('#b-next:visible').count(): break
        q.wait_for_timeout(450)
        if q.evaluate("document.querySelectorAll('#stage .pt.on').length")>a+3: break
    assert q.evaluate("document.querySelectorAll('#stage .pt.on').length")>a, 'more petals for a bigger pot'; same(q.errs,[])

@test
def super_tic_tac_toe_sends_you_to_the_right_board_and_pays():
    q=page({'chips':20000,'mg':{'ultimate':{'lv':0}}},still=True); q.evaluate("K.show('ultimate')"); q.wait_for_timeout(100)
    q.click('#v-ultimate [data-m="38"]'); q.wait_for_timeout(1500); assert q.evaluate("document.querySelector('#v-ultimate .sb.go')!==null")
    for _ in range(60):
        if q.inner_text('#v-ultimate [data-a=new]')=='Play again': break
        q.evaluate("(()=>{const h=document.querySelector('#v-ultimate [data-a=hint]');if(h.disabled)return;h.click();document.querySelector('#v-ultimate .tip').click()})()"); q.wait_for_timeout(900)
    assert 'win' in q.inner_text('#v-ultimate .status').lower() or 'draw' in q.inner_text('#v-ultimate .status').lower()
    s=q.evaluate('K.S.mg.ultimate'); assert s.get('n')==1; same(q.errs,[])
@test
def super_tic_tac_toe_with_a_friend():
    q=page({'chips':20000,'mg':{'ultimate':{'two':1}}},still=True); q.evaluate("K.show('ultimate')")
    for m in (40,36,4,37,13,38): q.click(f'#v-ultimate [data-m="{m}"]')
    same(q.evaluate("document.querySelectorAll('#v-ultimate .big svg').length"),1); same(q.evaluate('K.S.chips'),20000); q.click('#v-ultimate [data-a=undo]'); same(q.evaluate("document.querySelectorAll('#v-ultimate .big svg').length"),0); same(q.errs,[])

@test
def the_phone_menu_has_everything_and_favourites_work():
    q=page({'chips':200000}); q.evaluate("K.show('sudoku')"); q.click('#m-more'); t=q.inner_text('#more')
    for w in ('How to play','Settings','Stats','Add to favourites','Sound'): assert w in t,w
    q.click('#more button:has-text("Add to favourites")'); q.click('#m-more'); assert 'Remove from favourites' in q.inner_text('#more'); q.click('#more button:has-text("Stats")'); assert q.locator('#gd[open]').count(); q.evaluate("document.querySelector('#gd').close();K.show('home')"); q.click('#np-fav'); assert 'Sudoku' in q.inner_text('#np-links'); same(q.errs,[])
@test
def games_start_with_one_tap_and_settings_open_in_full():
    q=page({'chips':200000})
    for g in ('teen-patti','poker','rummy','callbreak'):
        q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); same(q.locator('dialog[open] fieldset:visible').count(),0,g); q.click('dialog[open] .qs button'); assert q.locator('dialog[open] fieldset:visible').count()>=3,g; q.evaluate("document.querySelector('dialog[open]').close()")
        q.evaluate("K.show('home')"); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); q.click('dialog[open] .cta'); q.wait_for_timeout(300); same(q.locator('dialog[open]').count(),0,g); q.click('#m-more'); q.click('#more button:has-text("Settings")'); q.wait_for_timeout(200); assert q.locator('dialog[open] fieldset:visible').count()>=3,g; q.evaluate("document.querySelector('dialog[open]').close()")
    same(q.errs,[])
@test
def tapping_the_table_hurries_without_losing_chips():
    for g,b,n in (('poker','#k-call','#k-next'),('teen-patti','#b-bet','#b-next')):
        q=page({'chips':200000}); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); q.click('dialog[open] .cta'); done=0
        for _ in range(900):
            q.mouse.click(195,360); q.wait_for_timeout(25)
            if q.evaluate(f"(()=>{{const n=document.querySelector('{n}'),b=document.querySelector('{b}');if(n.offsetParent&&!n.disabled){{n.click();return 1}}const x=document.querySelector('#b-no');if(x.offsetParent)x.click();else if(b.offsetParent&&!b.disabled)b.click();return 0}})()"): done+=1
            if done>=4: break
        assert done>=4,f'{g} got stuck after {done} hands'; assert q.evaluate("[K.S.chips,K.S.pk.stack||0,K.S.play].every(x=>Number.isInteger(x)&&x>=0)"); same(q.errs,[],g)

@test
def dealt_cards_land_in_place_and_nothing_is_left_flying():
    for g,m,n in (('poker','#k-mine',2),('teen-patti','#mine',3)):
        q=page({'chips':200000}); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(200); q.click('dialog[open] .cta'); q.wait_for_timeout(3200)
        v="[...document.querySelectorAll('%s .card')].filter(e=>getComputedStyle(e).visibility==='visible').length"
        same(q.evaluate(v%m),n,g); same(q.evaluate(v%f'#v-{g} .minis'),4*n,g); same(q.locator('.stage .dealt').count(),0,g)
        q.evaluate("K.show('home')"); q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(300); same(q.evaluate(v%m),n,g); same(q.errs,[],g)
@test
def the_winning_five_stand_out_in_poker():
    q=page({'chips':200000}); q.evaluate("K.show('poker')"); q.wait_for_timeout(200); q.click('dialog[open] .cta'); hit=0
    for _ in range(1600):
        q.mouse.click(195,360); q.wait_for_timeout(25)
        r=q.evaluate("""(()=>{const b=document.querySelectorAll('#k-board .card.best').length;if(b){const w=[...document.querySelectorAll('#v-poker .seat.win .minis,#k-mine')].map(e=>e.querySelectorAll('.best').length).filter(Boolean);return b===5||w.some(x=>x+b>=5)?2:-1}const n=document.querySelector('#k-next'),c=document.querySelector('#k-call');if(n.offsetParent)n.click();else if(c.offsetParent&&!c.disabled)c.click();return 0})()""")
        assert r!=-1,'not five cards'
        if r==2: hit=1; break
    assert hit,'no showdown seen'; q.wait_for_function("!document.querySelector('#k-next').hidden",timeout=15000); q.evaluate("document.querySelector('#k-next').click()"); q.wait_for_timeout(300); same(q.locator('.card.best').count(),0); same(q.errs,[])

import glob
for part in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pages','*.py'))): exec(compile(open(part).read(),part,'exec')) # one file of page tests per area

bad = 0
for f in tests:
    if ONLY not in f.__name__: continue
    try: f(); print('ok  ', f.__name__, flush=True)
    except Exception as e: bad += 1; print('FAIL', f.__name__, '-', str(e).split('\n')[0][:260], flush=True)
    for c in list(chrome.contexts): c.close()
print(f'{bad} failed'); chrome.close(); pw.stop(); sys.exit(bad > 0)

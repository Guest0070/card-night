"""Browser checks. Needs: pip install playwright, and Chrome.  Run: python3 tests/page_test.py [site folder]"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=SITE)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/'
FAST = """(()=>{const F=%d,d0=Date.now(),n0=performance.now(),D=Date.now.bind(Date),P=performance.now.bind(performance),st=setTimeout,si=setInterval;Date.now=()=>d0+(D()-d0)*F;performance.now=()=>n0+(P()-n0)*F;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/F,...a);window.setInterval=(f,ms,...a)=>si(f,Math.max(4,(ms||0)/F),...a)})();"""
tests, pw = [], sync_playwright().start()
exe = os.environ.get('CHROME', '/usr/bin/google-chrome'); chrome = pw.chromium.launch(executable_path=exe if os.path.exists(exe) else None, args=['--no-sandbox'])
def test(f): tests.append(f); return f
def page(save=None, fast=0, w=390, h=780, still=False, init='', ctx=None):
    c = ctx or chrome.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if still else 'no-preference'); q = c.new_page(); q.errs = []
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

bad = 0
for f in tests:
    if ONLY not in f.__name__: continue
    try: f(); print('ok  ', f.__name__, flush=True)
    except Exception as e: bad += 1; print('FAIL', f.__name__, '-', str(e).split('\n')[0][:260], flush=True)
    for c in list(chrome.contexts): c.close()
print(f'{bad} failed'); chrome.close(); pw.stop(); sys.exit(bad > 0)

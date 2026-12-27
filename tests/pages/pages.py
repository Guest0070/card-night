# Saves, looks, the daily pages, effects and rooms with friends. Two players talk over a stand-in for the relay
import re
def relay_for(q, T):
    def route(ws):
        T['tries'] = T.get('tries', 0) + 1; code = ws.url.split('/v1/')[1].split('?')[0]
        if 'as=host' in ws.url:
            if T.get('down'): return ws.send('!4400')
            T['host'], T['code'] = ws, code
            def up(m):
                T['sent'] = T.get('sent', []) + [m]
                if m == 'ping': return ws.send('pong')
                g = T['g'].get(m[:8])
                if g and m[8:9] == '|': g.send(m[9:])
                elif g and m[8:9] == '!': T['g'].pop(m[:8]); g.send('!4410')
            ws.on_message(up); ws.send('ok'); return
        if T.get('away'): T['asked'] = T.get('asked', 0) + 1; ws.send('!4409'); return
        if code != T.get('code'): ws.send('!4404'); return
        T['n'] = T.get('n', 0) + 1; i = '%08d' % T['n']; T['g'][i] = ws; T['host'].send(i + '+')
        def down(m):
            if m == 'ping': return ws.send('pong')
            T['said'] = T.get('said', []) + [m]; T['host'].send(i + '|' + m)
        ws.on_message(down); ws.send('ok')
    q.route_web_socket(re.compile('card-night-relay'), route)
def friend(T, name, **k):
    q = page({'chips': 20000, 'sound': False, 'fun': {'hint': 9}}, still=True, **k); q.set_default_timeout(15000); relay_for(q, T); q.reload(); q.wait_for_timeout(300)
    q.evaluate("K.show('friends')"); q.fill('#mp-name', name); q.dispatch_event('#mp-name', 'change'); return q
def a_table(*names):
    T = {'g': {}}; A = friend(T, 'Asha'); A.click('#mp-host'); A.wait_for_selector('#mp-room'); out = [A]
    for n in names:
        B = friend(T, n); B.click('#mp-join'); B.fill('#mp-code', T['code']); B.click('#mp-go'); B.wait_for_function('MP.on&&MP.people.length>1'); out.append(B)
    return (T, *out)
def begin(A, game='poker'):
    A.locator(f'#mp-gm input[value="{game}"]').click(); A.click('#mp-go'); A.wait_for_function(f"MP.game==='{game}'")

@test
def rooms_play_again_after_somebody_left_for_good():
    T, A, B, C = a_table('Ravi', 'Zoya'); begin(A); C.wait_for_function('!!MP.game'); C.evaluate('MP.leave(true)'); A.wait_for_function('MP.people.some(p=>p.gone)')
    A.evaluate('window.was=MP.people;MP.over()'); A.click('#mp-re2'); A.wait_for_function('MP.people!==window.was'); same(A.evaluate('[MP.game,MP.people.length]'), ['poker', 2])
    B.wait_for_function('MP.people.length===2'); B.evaluate('MP.leave(true)'); A.wait_for_function('MP.people.some(p=>p.gone)'); A.evaluate('MP.over()'); A.click('#mp-re2'); A.wait_for_function('!MP.game')
    same(A.inner_text('#mp-go'), 'Waiting for one more person'); same(A.errs + B.errs + C.errs, [])
@test
def rooms_say_refresh_when_versions_differ():
    T, A, B = a_table('Ravi'); A.evaluate("MP.def('poker').v=2"); begin(A); B.wait_for_selector('#mp-fresh'); assert 'Refresh' in B.inner_text('#mp-root'); same(B.evaluate('MP.game'), None)
    A.wait_for_function('MP.people[1].old===true'); B.evaluate('MP.send(null,1)')
    B.click('#mp-fresh'); B.wait_for_selector('#mp-fresh'); same(A.evaluate('MP.people.length'), 2, 'the same seat'); same(A.errs + B.errs, [])
@test
def rooms_skip_one_bad_message_but_not_many():
    T, A, B = a_table('Ravi'); begin(A); B.wait_for_function('!!MP.game'); g = list(T['g'].values())[-1]; n = B.evaluate("(()=>{MP.def('poker').view=()=>{throw Error('no')};return 1})()")
    m = json.dumps({'t': 'm', 'd': {'k': 'msg', 'd': 1}}); g.send(m); B.wait_for_timeout(100); same(B.evaluate('MP.game'), 'poker'); [g.send(m) for _ in range(3)]; B.wait_for_selector('#mp-fresh')
@test
def rooms_survive_hostile_messages():
    T, A, B = a_table('Ravi'); bad = [None, 5, [], {}, {'a': 'x'}, {'a': 'bet', 'q': 1, 'v': 1e308}, {'a': 'm', 'q': -1, 'v': {'to': 1e99}}, {'a': '__proto__', 'v': []}, 'x' * 5000]
    for g in ('poker', 'teen-patti', 'rummy', 'callbreak'):
        begin(A, g); B.wait_for_function(f"MP.game==='{g}'")
        for q in range(0, 6):
            for d in bad:
                if isinstance(d, dict): d = {**d, 'q': q}
                B.evaluate("d=>MP.send(null,d)", d)
            B.wait_for_timeout(260)
        for raw in ('{', '[]', 'null', '{"t":"m"}', '{"t":"m","d":{"k":"fun","d":{"t":"throw","w":1,"to":["p1"]}}}', '{"t":"join","name":{}}', '{"t":"m","d":{"k":"hi","face":1e9}}'): T['host'].send(list(T['g'])[-1] + '|' + raw)
        A.wait_for_timeout(300); same(A.evaluate('MP.game'), g); same(A.evaluate('MP.people[1].here'), True, g); A.evaluate('MP.leave(true)'); A.wait_for_selector('#mp-room'); B.wait_for_function('!MP.game')
    h = list(T['g'].values())[-1]
    for d in ({'k': 'start', 'n': 9, 'game': 'constructor', 'people': 5}, {'k': 'room', 'people': [None, {'id': 'x'}], 'waiting': 4, 'pick': 'toString'}, {'k': 'view', 'n': 9, 'd': {}}, {'k': 'fun', 'from': {}, 'd': {'t': 'say', 'n': 99}}): h.send(json.dumps({'t': 'm', 'd': d})); B.wait_for_timeout(80)
    same(B.evaluate('MP.game'), None); same(A.errs + B.errs, [])
@test
def rooms_wait_for_a_host_who_dropped_out():
    T, A, B = a_table('Ravi'); begin(A); B.wait_for_function('!!MP.game'); T['away'] = 1; T['down'] = 1
    for w in [*T['g'].values(), T['host']]: w.send('!4410')
    T['g'].clear(); A.wait_for_function('!MP.people[1].here'); B.wait_for_timeout(2600); assert T.get('asked', 0) >= 2, 'keeps asking'; assert 'lost' in B.inner_text('#mp-bar'); assert A.evaluate('MP.game') == 'poker'
    T['away'] = T['down'] = 0; A.evaluate("dispatchEvent(new Event('online'))"); A.wait_for_function('MP.people[1].here', timeout=9000); same(A.evaluate('MP.people.length'), 2, 'the same seat'); B.wait_for_function("!document.querySelector('#mp-bar').classList.contains('warn')"); same(A.errs + B.errs, [])
@test
def rooms_removed_people_stay_out_and_names_never_clash():
    T, A, B, C = a_table('Nani', 'Asha'); same(A.evaluate('MP.people.map(p=>p.name)'), ['Asha', 'Nani 2', 'Asha 2'])
    A.click('[data-kick=p2]'); A.click('[data-kick=p2]'); B.wait_for_function('!MP.on'); assert 'removed' in B.inner_text('#mp-root'); A.wait_for_timeout(500); same(A.evaluate('MP.people.length'), 2); A.evaluate('MP.leave(true)'); C.wait_for_function('!MP.on'); assert 'closed' in C.inner_text('#mp-root')
@test
def a_code_with_letters_we_never_use_says_so():
    q = friend({'g': {}}, 'Ravi'); q.click('#mp-join'); q.fill('#mp-code', 'ABC0DO'); q.click('#mp-go'); assert '0, 1, I or O' in q.inner_text('#mp-root')

@test
def an_odd_profile_can_still_be_saved_and_a_damaged_save_removed():
    q = page({'chips': 900.5, 'hands': 3, 'won': 9, 'bought': 12.7, 'sound': False}, still=True); q.evaluate("localStorage.setItem('night.slots.v1.4','{broken');K.show('saves')"); assert 'damaged' in q.inner_text('#vlist')
    q.click('#vnew'); q.click('#vform button'); same(q.locator('.vslot').count(), 2); q.locator('.vslot', has_text='damaged').locator('button').click(); q.click('#gdb button'); same(q.locator('.vslot').count(), 1); same(q.errs, [])
@test
def looks_apply_and_locked_ones_only_show_a_preview():
    q = page({'chips': 20000, 'sound': False, 'fun': {'xp': 0, 'lv': 1, 'hint': 9}}); q.evaluate("K.show('fun')"); q.click('[data-th=goa]'); same(q.evaluate('K.S.fun.th'), 'goa'); same(q.locator('[data-th][aria-pressed=true]').count(), 1)
    q.click('[data-th=volcano]'); same(q.evaluate('K.S.fun.th'), 'goa', 'still locked'); assert 'level 11' in q.inner_text('.prv'); q.click('[data-tab=bk]'); q.click('[data-bk=neon]'); same(q.evaluate('K.S.fun.back'), 'neon'); q.click('[data-tab=cl]'); q.click('[data-cl=own]')
    q.click('[data-tab=ws]'); q.click('[data-on=some]'); same(q.evaluate('K.S.fun.on'), 'some'); q.click('[data-tab=tr]'); same(q.locator('.tro .t').count(), 23); q.reload(); q.wait_for_timeout(200); same(q.evaluate('[K.S.fun.th,K.S.fun.back,K.S.fun.on]'), ['goa', 'neon', 'some']); same(q.errs, [])
@test
def these_pages_fit_and_buttons_are_big_enough():
    for w, h in ((390, 780), (360, 620), (740, 360), (1366, 768)):
        q = page({'chips': 20000, 'sound': False, 'fun': {'hint': 9}}, w=w, h=h, still=True)
        for v in ('saves', 'daily', 'wheel', 'friends', 'fun'):
            q.evaluate(f"K.show('{v}')")
            for t in (['th', 'bk', 'cl', 'ws', 'tr'] if v == 'fun' else [0]):
                if t: q.click(f'[data-tab={t}]')
                r = q.evaluate("""v=>{const e=document.querySelector('#v-'+v),b=[...e.querySelectorAll('button')].filter(x=>x.offsetParent&&(x.offsetHeight<43.5||x.getBoundingClientRect().right>innerWidth+1||x.scrollWidth>x.clientWidth+2)).map(x=>x.id||x.textContent.slice(0,20));return[document.documentElement.scrollWidth<=innerWidth,e.scrollWidth<=e.clientWidth+1,b]}""", v); same(r, [True, True, []], f'{w} {v} {t}')
        same(q.errs, [])
@test
def the_wheel_pays_once_and_hides_the_prize_until_it_stops():
    q = page({'chips': 1000, 'sound': False}, fast=6); q.evaluate("K.show('wheel')"); q.evaluate("(()=>{const b=document.querySelector('#w-go');b.click();b.click()})()"); assert '1,000' in q.inner_text('#v-wheel .status'); q.wait_for_timeout(2200); n = q.evaluate('K.S.chips'); assert n - 1000 in (500, 1000, 2000, 3000, 5000, 10000), n; assert q.is_disabled('#w-go'); same(q.errs, [])
@test
def effects_stop_when_done_or_hidden():
    q = page({'sound': False}); q.evaluate("for(let i=0;i<9;i++)FX.win(9000,100,[195,400])"); q.wait_for_timeout(300); same(q.evaluate("document.querySelector('#fx').style.display"), '')
    q.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); q.wait_for_timeout(300); same(q.evaluate("document.querySelector('#fx').style.display"), 'none'); same(q.errs, [])

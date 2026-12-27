# Teen Patti, poker, rummy and call break. Runs inside tests/page_test.py
def sit(q, g):
    q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(250); q.evaluate("document.querySelector('dialog[open] .cta').click()")
def ready(q, s): q.wait_for_function("s=>{const e=document.querySelector(s);return e&&e.offsetParent&&!e.disabled}", arg=s, timeout=20000)

@test
def tables_use_a_wide_screen():
    for g, b in (('teen-patti', '#b-pack'), ('poker', '#k-call'), ('rummy', '#r-drop'), ('callbreak', '#c-bids button')):
        q = page({'chips': 90000, 'speed': 'quick'}, fast=4, w=1366, h=768); sit(q, g); ready(q, b)
        r = q.evaluate("g=>{const v=document.querySelector('#v-'+g),f=v.querySelector('footer').getBoundingClientRect(),m=v.querySelector('main').getBoundingClientRect();return[m.right<=f.left+1,m.height>640,document.documentElement.scrollWidth<=innerWidth]}", g)
        same(r, [True, True, True], g); same(q.errs, [], g); q.context.close()

@test
def call_break_bids_fit_a_thumb_and_the_sheet_shows_the_running_round():
    q = page({'chips': 90000, 'speed': 'quick', 'cb': {'level': 'hard'}}, fast=4, w=360, h=620); sit(q, 'callbreak'); ready(q, '#c-bids button')
    assert q.evaluate("[...document.querySelectorAll('#c-bids button')].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)"); same(q.locator('#c-bids .tip').count(), 1)
    q.click('#c-bids .tip')
    for _ in range(400):
        if q.evaluate("!!document.querySelector('#c-next').offsetParent"): break
        q.evaluate("document.querySelector('#c-hand .ok')?.click()"); q.wait_for_timeout(60)
        if _ == 3: q.evaluate("document.querySelector('#c-score').click()"); same(q.locator('.sheet .now').count(), 1); q.evaluate("document.querySelector('#gd').close()")
    q.evaluate("document.querySelector('#c-score').click()"); same(q.evaluate("[...document.querySelectorAll('.sheet tr:nth-child(2) small')].reduce((n,e)=>n+parseInt(e.textContent),0)"), 13, 'tricks')
    same(q.locator('.sheet .now').count(), 0); same(q.errs, [])

@test
def rummy_plays_a_round_on_hard():
    q = page({'chips': 90000, 'speed': 'quick', 'rm': {'level': 'hard'}}, fast=4, w=360, h=620); sit(q, 'rummy'); ready(q, '#r-stock')
    dot = "(()=>{const e=document.querySelector('#r-hand .jk');if(!e)return true;const a=e.getBoundingClientRect(),b=e.closest('.card').getBoundingClientRect();return a.left-b.left<b.width*.4})()"
    for _ in range(300):
        if q.evaluate("!!document.querySelector('#r-next').offsetParent"): break
        assert q.evaluate(dot), 'the joker mark is hidden behind the next card'
        q.evaluate("""(()=>{const v=s=>{const e=document.querySelector(s);return e.offsetParent&&!e.disabled?e:null};const d=v('#r-dec');if(d)return d.click();const s=v('#r-stock');if(s)return s.click();const t=v('#r-disc');if(t)return t.click();if(document.querySelector('#r-status').textContent.startsWith('Tap'))[...document.querySelectorAll('#r-hand .card')].at(-1).click()})()"""); q.wait_for_timeout(80)
    assert q.evaluate("!!document.querySelector('#r-next').offsetParent"), 'the round never ended'
    s = q.evaluate("[K.S.chips,K.S.rm.net]"); assert s[0] >= 90000 + min(0, s[1]), s; same(q.errs, [])

@test
def a_poker_hand_with_all_in_ends_with_chips_that_add_up():
    q = page({'chips': 90000, 'speed': 'quick'}, fast=4, w=740, h=360); sit(q, 'poker'); ready(q, '#k-call')
    for _ in range(300):
        if q.evaluate("!!document.querySelector('#k-next').offsetParent"): break
        q.evaluate("(()=>{const r=document.querySelector('#k-raise');if(!r.disabled){document.querySelector('[data-f=max]').click();r.click()}else{const c=document.querySelector('#k-call');if(!c.disabled)c.click()}})()"); q.wait_for_timeout(80)
    assert q.evaluate("!!document.querySelector('#k-next').offsetParent"); same(q.errs, [])
    m = q.evaluate("K.S.pk.net"); same(q.evaluate("K.snapshot().pk.stack"), 0); same(q.evaluate("document.querySelector('#k-side').hidden||/^Main pot/.test(document.querySelector('#k-side').textContent)"), True); assert m >= -1000

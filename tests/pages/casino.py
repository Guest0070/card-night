CASINO=('andar-bahar','dragon-tiger','baccarat','seven','roulette','three-card','video-poker','hi-lo')
CAS_GO="g=>document.querySelector(g==='blackjack'?'#j-deal':`#v-${g} [data-a=go]`).click()"
# makes every open choice (play, draw, cash out, stand) and says when the round is over
CAS_STEP="""g=>{const v=document.querySelector('#v-'+g),up=e=>e&&e.checkVisibility()&&!e.disabled;if(g==='blackjack'){for(const i of['j-no','j-stand']){const b=document.getElementById(i);if(up(b)){b.click();return false}}return up(document.getElementById('j-deal'))}
const p=[...v.querySelectorAll('.pick button')].filter(up);if(p.length){(p.find(b=>b.dataset.k==='cash')||p.find(b=>b.dataset.k==='play')||p[0]).click();return false}return up(v.querySelector('[data-c="10"]'))}"""
def cas_play(q,g,n=400):
    q.evaluate(CAS_GO,g)
    for _ in range(n):
        q.wait_for_timeout(20)
        if q.evaluate(CAS_STEP,g): return
    assert 0,f'{g} never ended'

def cas_page(save,**k): # trophies pay chips too, so they stay out of these sums
    q=page(save,**k); q.evaluate("K.fun.over=()=>{}"); return q

@test
def casino_chips_always_add_up():
    q=cas_page({'chips':90000,'speed':'quick'},fast=12,still=True)
    for g in CASINO+('blackjack',):
        q.evaluate(f"K.show('{g}')"); q.evaluate("g=>document.querySelectorAll(`#v-${g} button.spot`).forEach((e,i)=>i<12&&e.checkVisibility()&&e.click())",g)
        for _ in range(4):
            a=q.evaluate('K.S.chips'); s=q.evaluate("g=>(g==='blackjack'?K.S.bj.net:K.S.hg[g]?.net)||0",g); cas_play(q,g)
            z=q.evaluate("g=>[K.S.chips,(g==='blackjack'?K.S.bj.net:K.S.hg[g].net)||0]",g); same(z[0]-a,z[1]-s,g); same(q.evaluate('(K.save(),K.S.play)'),0,g); assert isinstance(z[0],int),z
    same(q.errs,[])
@test
def casino_reload_gives_back_the_play_and_double_bets_too():
    q=cas_page({'chips':20000,'speed':'quick'},still=True); q.evaluate("K.show('three-card')"); q.evaluate(CAS_GO,'three-card'); q.click('#v-three-card [data-k=play]'); q.wait_for_timeout(120)
    same(q.evaluate('K.S.chips'),19800); same(q.locator('#v-three-card .spot[data-s=play] .cch').count(),1,'the play chip is on the cloth'); q.reload(); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'),20000); same(q.errs,[])
@test
def casino_ante_leaves_enough_for_the_play_bet():
    q=page({'chips':150},still=True); q.evaluate("K.show('three-card')"); go='#v-three-card [data-a=go]'; same(q.is_disabled(go),True,'no ante that must be folded'); q.click('#v-three-card [data-s=ante]'); assert 'play bet' in q.inner_text('#v-three-card .status')
    q.click('#v-three-card [data-c="10"]'); q.click('#v-three-card [data-s=pair]'); same(q.is_disabled(go),True,'pair plus alone does not deal'); assert 'ante' in q.inner_text('#v-three-card .status')
    for _ in range(9): q.click('#v-three-card [data-s=ante]')
    same(q.evaluate("K.S.chips"),150); same(q.is_disabled(go),False); q.click(go); q.click('#v-three-card [data-k=play]:not([disabled])'); same(q.errs,[])
@test
def casino_bets_can_be_repeated_changed_and_doubled():
    q=cas_page({'chips':20000,'speed':'quick'},fast=12,still=True); q.evaluate("K.show('dragon-tiger')"); v='#v-dragon-tiger '; q.click(v+'[data-s=tie]'); cas_play(q,'dragon-tiger')
    same(q.inner_text(v+'[data-a=go]').split(),['Deal','again','200']); same(q.inner_text(v+'[data-a=clear]'),'Rebet'); q.click(v+'[data-a=clear]'); same([q.get_attribute(v+f'[data-s={k}] .cch','data-v') for k in('dragon','tie')],['100','100'])
    q.click(v+'[data-a=dbl]'); same(q.get_attribute(v+'[data-s=tie] .cch','data-v'),'200'); q.click(v+'[data-a=clear]'); same(q.locator(v+'.spot .cch').count(),0); same(q.is_disabled(v+'[data-a=go]'),True,'nothing is dealt after Clear'); q.click(v+'[data-a=clear]'); same(q.locator(v+'.spot .cch').count(),2)
    n=q.evaluate("K.S.hg['dragon-tiger'].n"); q.evaluate(f"(b=>{{b.click();b.click();b.click()}})(document.querySelector('{v}[data-a=go]'))"); same(q.evaluate('K.S.chips+K.S.play')>=19000,True); same(q.evaluate('K.S.play'),400,'a double tap bets once'); q.wait_for_timeout(900); same(q.evaluate("K.S.hg['dragon-tiger'].n"),n+1)
    same(q.evaluate("document.querySelectorAll('#v-dragon-tiger .trail span').length"),2); q.evaluate("K.games['dragon-tiger'].reset()"); same(q.locator(v+'.trail span').count(),0); same(q.errs,[])
@test
def casino_hi_lo_never_pays_a_chip_short():
    q=cas_page({'chips':20000,'speed':'quick'},fast=12,still=True); q.evaluate("K.show('hi-lo');K.shuffle=()=>{const d=K.DECK.slice(),at=(r,s)=>d.splice(d.findIndex(c=>c.r===r&&c.s===s),1)[0],a=at(4,0),b=at(9,1);return[...d,b,a]}")
    q.evaluate(CAS_GO,'hi-lo'); q.click('#v-hi-lo [data-k=hi]'); t=q.inner_text('#v-hi-lo [data-k=cash] span'); x=float(q.inner_text('#v-hi-lo .ladder b')[1:]); same(int(t),round(100*x)); q.click('#v-hi-lo [data-k=cash]'); q.wait_for_timeout(100); same(q.evaluate('K.S.chips'),19900+round(100*x)); same(q.errs,[])
@test
def casino_tables_fit_every_screen():
    for w,h in ((390,780),(360,620),(740,360),(1366,768)):
        q=cas_page({'chips':200000},w=w,h=h,still=True)
        for g in CASINO:
            q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(60)
            r=q.evaluate("""g=>{const v=document.querySelector('#v-'+g),m=v.querySelector('.hs'),f=v.querySelector('.felt').getBoundingClientRect(),bad=[];if(m.scrollHeight>m.clientHeight+1)bad.push('scrolls');if(v.querySelector('footer').scrollHeight>v.querySelector('footer').clientHeight+1)bad.push('footer');
              const R=[...v.querySelectorAll('.cpl,.spot,.hdl,.tx b,.ptab,.ladder')].filter(e=>e.checkVisibility()&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.className||e.tagName,e.getBoundingClientRect()]);for(const[n,r]of R)if(r.left<f.left||r.right>f.right||r.top<f.top||r.bottom>f.bottom)bad.push(n+' outside');
              for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i][1],b=R[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push(R[i][0]+' on '+R[j][0])}
              const s=[...v.querySelectorAll('button.spot')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect();return Math.min(r.width,r.height)});if(Math.min(...s)<(g==='roulette'?28:44))bad.push('small spot '+Math.min(...s));return[...new Set(bad)]}""",g)
            same(r,[],f'{g} {w}x{h}')
        same(q.errs,[])
@test
def casino_leaving_a_spin_halfway_is_safe():
    q=cas_page({'chips':20000,'speed':'quick'}); q.evaluate("K.show('roulette')"); q.evaluate(CAS_GO,'roulette'); q.wait_for_timeout(500); same(q.locator('#v-roulette .spinning').count(),1); q.evaluate("K.show('home')"); q.wait_for_timeout(300); same(q.evaluate('[K.S.chips,K.S.play]'),[19900,100]); q.wait_for_timeout(4200); same(q.evaluate('[K.S.chips,K.S.play]'),[19900,100],'waits for you')
    q.evaluate("K.show('roulette')"); q.wait_for_function("K.S.play===0",timeout=9000); assert q.evaluate('K.S.chips') in (19900,20100); same(q.locator('#v-roulette .spinning').count(),0)
    q.evaluate(CAS_GO,'roulette'); q.wait_for_timeout(300); c=q.evaluate('K.S.chips'); q.evaluate("K.games.roulette.reset()"); q.wait_for_timeout(5000); same(q.evaluate('K.S.chips'),c,'a reset round pays nothing'); same(q.locator('#v-roulette .spinning').count(),0); same(q.errs,[])
@test
def casino_blackjack_split_double_and_insurance():
    q=cas_page({'chips':20000,'speed':'quick'},still=True,fast=6)
    # the shoe is dealt from its end, so put the wanted cards there: player, dealer, player, dealer, then draws
    def deal(cards):
        q.evaluate("a=>{K.games.blackjack.reset();const d=K.DECK.slice(),w=a.map((r,i)=>({r,s:i%4}));let k=0;K.rnd=n=>n-1;K.shuffle=()=>++k===6?[...d.slice(0,52-w.length),...w.slice().reverse()]:d.slice()}",cards)
        q.evaluate("K.show('blackjack')"); q.evaluate(CAS_GO,'blackjack')
    deal([8,6,8,10,3,10,10,10]); q.click('#j-split:not([disabled])'); q.click('#j-dbl:not([disabled])'); q.wait_for_timeout(400); same(q.evaluate('[K.S.chips,(K.save(),K.S.play)]'),[19700,300],'split, then doubled'); q.click('#j-stand:not([disabled])'); q.wait_for_function("document.querySelector('#j-deal').checkVisibility()"); same(q.evaluate('K.S.chips'),20300,'dealer 16 draws 10 and is bust')
    b=q.evaluate('K.S.chips'); deal([10,14,9,13]); q.click('#j-ins'); q.wait_for_function("document.querySelector('#j-deal').checkVisibility()"); same(q.evaluate('K.S.chips'),b,'insurance covers the bet')
    deal([14,9,13,7]); q.wait_for_function("document.querySelector('#j-deal').checkVisibility()"); same(q.evaluate('K.S.chips'),b+150,'3 to 2'); same(q.errs,[])
@test
def casino_blackjack_fits_with_split_hands():
    for w,h in ((390,780),(360,620),(740,360),(1366,768)):
        q=cas_page({'chips':20000,'speed':'quick'},still=True,fast=6,w=w,h=h); q.evaluate("K.show('blackjack')"); q.wait_for_timeout(100)
        fit="""()=>{const f=document.querySelector('#v-blackjack footer'),s=document.querySelector('#j-stage').getBoundingClientRect(),B=['#j-d .row','#j-mid','#j-h'].map(i=>document.querySelector(i)).filter(e=>e.id!=='j-mid'||e.textContent).map(e=>e.getBoundingClientRect()),bad=[];if(f.scrollHeight>f.clientHeight+1)bad.push('footer cut');for(let i=1;i<B.length;i++)if(B[i-1].bottom>B[i].top+3)bad.push('overlap '+i);if(B[B.length-1].bottom>s.bottom||B[0].top<s.top)bad.push('off the table');for(const e of document.querySelectorAll('#j-h .hand')){const r=e.getBoundingClientRect();if(r.left<s.left||r.right>s.right)bad.push('hand cut')}return[...new Set(bad)]}"""
        same(q.evaluate(fit),[],f'bet {w}x{h}'); deal=[8,6,8,10,8,3,8,2,10,4]
        q.evaluate("a=>{const d=K.DECK.slice(),w=a.map((r,i)=>({r,s:i%4}));let k=0;K.rnd=n=>n-1;K.shuffle=()=>++k===6?[...d.slice(0,52-w.length),...w.slice().reverse()]:d.slice()}",deal); q.evaluate(CAS_GO,'blackjack')
        q.wait_for_selector('#j-split:not([disabled])'); same(q.evaluate(fit),[],f'play {w}x{h}')
        for _ in range(3): q.click('#j-split:not([disabled])'); q.wait_for_timeout(350)
        same(q.locator('#j-h .hand').count(),4); same(q.evaluate(fit),[],f'four hands {w}x{h}')
        for _ in range(9):
            if q.locator('#j-stand:not([disabled]):visible').count(): q.click('#j-stand')
            q.wait_for_timeout(250)
            if q.locator('#j-deal:visible').count(): break
        same(q.evaluate(fit),[],f'result {w}x{h}'); same(q.errs,[])

# arcade and puzzle games
def arcade_g(q,g,js): return q.evaluate("([g,js])=>new Function('g','a',js)(K.games[g].g,K.games[g].a)",[g,js])
@test
def arcade_plays_at_one_speed_and_rests_when_hidden():
    q=page({'chips':20000,'sound':False}); q.evaluate("K.show('gem-drop')"); q.wait_for_timeout(300)
    # the same half second of falling, however the frames come: the step is fixed, so the count of steps is what matters
    r=q.evaluate("""async()=>{const g=K.games['gem-drop'].g;let n=0,dts=new Set;const s=g.step;g.step=dt=>{n++;dts.add(dt.toFixed(6));return s.call(g,dt)};const t=performance.now();await new Promise(r=>setTimeout(r,1000));const per=n/(performance.now()-t)*1000;K.show('home');await new Promise(r=>setTimeout(r,150));const at=n;await new Promise(r=>setTimeout(r,500));return[per,dts.size,n-at]}""")
    assert 150<r[0]<210,r; same(r[1:],[1,0],'one step size, none while hidden'); same(q.errs,[])
@test
def arcade_waits_end_when_a_new_game_starts():
    q=page({'chips':20000}); q.evaluate("K.show('jewels')"); q.wait_for_timeout(1500)
    same(q.evaluate("""async()=>{const G=K.games.jewels,p=G.a.wait(5000);G.setup();document.querySelector('#gd .cta').click();return await p}"""),False); same(q.errs,[])
@test
def arcade_replaced_game_is_paid_and_counted():
    q=page({'chips':20000},still=True); q.evaluate("K.show('jewels')"); q.wait_for_timeout(200)
    q.evaluate("(()=>{const G=K.games.jewels;G.a.add(2000);G.setup();document.querySelector('#gd .cta').click()})()"); same(q.evaluate('[K.S.chips>=20100,K.S.ar.jewels.best,K.S.ar.jewels.n]'),[True,2000,1])
    q.evaluate("(()=>{const G=K.games.jewels;G.setup();document.querySelector('#gd .cta').click()})()"); same(q.evaluate('K.S.ar.jewels.n'),1,'an untouched game does not count'); same(q.errs,[])
@test
def arcade_end_card_shows_score_and_best_and_starts_again():
    q=page({'chips':20000,'ar':{'blocks':{'best':900}}},still=True); q.evaluate("K.show('blocks')"); q.wait_for_timeout(200); q.evaluate("(()=>{const a=K.games.blocks.a;a.add(500);a.over('Reached the top');a.over('twice')})()"); q.wait_for_timeout(800)
    t=q.inner_text('#v-blocks .aover'); assert '500' in t and 'Best 900' in t and '25 play chips' in t,t; same(q.evaluate('K.S.ar.blocks.n'),1); q.click('#v-blocks .aover button'); same(q.evaluate("[document.querySelector('#v-blocks .aover').hidden,K.games.blocks.a.score]"),[True,0]); same(q.errs,[])
@test
def arcade_jewels_uses_the_spare_moves_before_it_ends():
    q=page({'chips':20000},fast=6); q.evaluate("K.show('jewels')"); q.wait_for_timeout(700)
    r=q.evaluate("""async()=>{const g=K.games.jewels.g,mv=()=>g.hud().find(h=>h[0]==='Moves')[1],rest=t=>new Promise(r=>setTimeout(r,t));while(mv()>1){g.mix()}
      const find=()=>{const b=g.board(),t=(r,c)=>b[r]?.[c]?.t,line=(r,c)=>{const v=t(r,c);for(const[x,y]of[[0,1],[1,0]]){let n=1;for(let k=1;t(r+k*x,c+k*y)===v&&v!=null;k++)n++;for(let k=1;t(r-k*x,c-k*y)===v&&v!=null;k++)n++;if(n>2)return true}return false};
        for(let r=0;r<8;r++)for(let c=0;c<8;c++)for(const[u,v]of[[r,c+1],[r+1,c]]){if(u>7||v>7)continue;const sw=()=>{[b[r][c],b[u][v]]=[b[u][v],b[r][c]]};sw();const ok=line(r,c)||line(u,v);sw();if(ok)return[[r,c],[u,v]]}};
      await rest(6000);g.swap(...find());for(let i=0;i<60;i++){await rest(600);if(mv()>1)return[true,mv(),!!g.dead]}return[false,mv(),!!g.dead]}""")
    assert r[0],r; same(q.errs,[])
@test
def arcade_bubble_tap_on_the_launcher_swaps_and_a_drag_back_cancels():
    q=page({'chips':20000,'sound':False}); q.evaluate("K.show('bubble')"); q.wait_for_timeout(1500); shots="K.games.bubble.g.still()"
    b=q.locator('#v-bubble canvas').bounding_box(); z=b['width']/360; n="K.games.bubble.g.grid().flat().filter(x=>x!=null).length"; a=q.evaluate(n)
    q.mouse.click(b['x']+180*z,b['y']+486*z); q.wait_for_timeout(900); same(q.evaluate(n),a,'a tap on the launcher does not shoot')
    q.mouse.move(b['x']+100*z,b['y']+200*z); q.mouse.down(); q.mouse.move(b['x']+180*z,b['y']+512*z); q.mouse.up(); q.wait_for_timeout(900); same(q.evaluate(n),a,'dragging back cancels')
    q.mouse.click(b['x']+180*z,b['y']+200*z); q.wait_for_timeout(1300); assert q.evaluate(n)!=a,'a tap on the board shoots'; same(q.errs,[])
@test
def arcade_gem_drop_a_quick_second_tap_waits_its_turn():
    q=page({'chips':20000,'sound':False}); q.evaluate("K.show('gem-drop')"); q.wait_for_timeout(400)
    arcade_g(q,'gem-drop',"g.down(60);g.up(60);g.down(260);g.up(260)"); same(arcade_g(q,'gem-drop','return g.bodies().length'),1); q.wait_for_timeout(1100); same(arcade_g(q,'gem-drop','return g.bodies().length'),2); assert arcade_g(q,'gem-drop','return g.boost(0)') is not False,'lift works after a quick double tap'; same(q.errs,[])
@test
def arcade_sudoku_rows_stay_even_and_hints_explain():
    q=page({'chips':20000,'ar':{'sudoku':{'lv':'expert'}}},still=True); q.evaluate("K.show('sudoku')"); q.wait_for_timeout(200)
    for w,h in ((390,780),(360,620),(740,360),(1366,768)):
        q.set_viewport_size({'width':w,'height':h}); q.wait_for_timeout(80); r=q.evaluate("(()=>{const h=[...document.querySelectorAll('#d-g button')].map(b=>b.offsetHeight);return Math.max(...h)-Math.min(...h)})()"); assert r<=4,(w,h,r)
    q.click('#v-sudoku [data-a=hint]'); t=q.inner_text('#d-s'); assert 'fits' in t or 'rule out' in t,t; q.wait_for_timeout(1300); same(q.inner_text('#d-s'),t,'the reason stays long enough to read')
    for _ in range(80):
        if q.evaluate("K.S.ar.sudoku.now===null"): break
        q.click('#v-sudoku [data-a=hint]')
    q.wait_for_timeout(600); assert 'Solved!' in q.inner_text('#v-sudoku .aover'); same(q.evaluate('K.S.ar.sudoku.w'),1); q.click('#v-sudoku .aover button'); assert q.evaluate("K.S.ar.sudoku.now.v.includes(0)"); same(q.errs,[])
@test
def arcade_an_old_sudoku_save_still_opens():
    sol=[int(c) for c in '534678912672195348198342567859761423426853791713924856961537284287419635345286179']; p=[x if i%2 else 0 for i,x in enumerate(sol)]
    q=page({'ar':{'sudoku':{'lv':'hard','now':{'p':p,'sol':sol,'v':p,'n':[0]*81,'t':77,'err':1,'hints':0,'lv':'hard'}}}},still=True); q.evaluate("K.show('sudoku')"); assert 'Hard, 1:1' in q.inner_text('#d-s'),q.inner_text('#d-s'); same(q.evaluate("[...document.querySelectorAll('#d-g .giv')].length"),40); same(q.errs,[])
@test
def arcade_hard_opponents_think_without_freezing():
    q=page({'mg':{'four':{'lv':2},'ultimate':{'lv':2},'lines':{'lv':2}}}); c=q.context.new_cdp_session(q); c.send('Emulation.setCPUThrottlingRate',{'rate':4})
    for g,s,n in (('four','.cols button',3),('ultimate','.sb button',40),('lines','.ce button',4)):
        q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(900)
        r=q.evaluate("""async([g,s,n])=>{let worst=0;const o=new PerformanceObserver(l=>l.getEntries().forEach(e=>worst=Math.max(worst,e.duration)));document.querySelectorAll(`#v-${g} ${s}`)[n].click();await new Promise(r=>setTimeout(r,60));o.observe({type:'longtask'});const t=performance.now();while(performance.now()-t<4000&&!/Your turn/.test(document.querySelector(`#v-${g} .status`).textContent))await new Promise(r=>setTimeout(r,30));return[performance.now()-t,worst]}""",[g,s,n])
        assert r[0]<4000,(g,r); assert r[1]<160,(g,r); print(f'   {g}: answered in {r[0]:.0f} ms, longest pause {r[1]:.0f} ms at 4x slowdown')
    same(q.errs,[])
@test
def arcade_two_sided_games_end_with_a_card():
    q=page({'chips':20000,'mg':{'four':{'two':1}}},still=True); q.evaluate("K.show('four')"); q.wait_for_timeout(100)
    for c in (0,1,0,1,0,1,0): q.evaluate("c=>document.querySelectorAll('#v-four .cols button')[c].click()",c); q.wait_for_timeout(110)
    q.wait_for_timeout(500); t=q.inner_text('#v-four .aover'); assert 'Player 1 wins!' in t and '1 : 0' in t,t; q.click('#v-four .aover .quiet'); same(q.locator('#v-four .aover:visible').count(),0); same(q.locator('#v-four .lit').count(),4); q.click('#v-four [data-a=new]'); q.wait_for_timeout(500); same(q.locator('#v-four .aover:visible').count(),0); same(q.errs,[])
@test
def arcade_all_diya_levels_are_open_and_the_last_one_ends():
    q=page({'mg':{'lights':{'top':1}}},still=True); q.evaluate("K.show('lights');K.games.lights.setup()"); same(q.locator('#gd .lvg input:not(:disabled)').count(),120); q.check('#gd .lvg input[value="120"]',force=True); q.click('#gd .cta')
    for _ in range(20):
        if 'All lit' in q.inner_text('#v-lights .status'): break
        q.evaluate("(()=>{document.querySelector('#v-lights [data-a=hint]').click();document.querySelector('#v-lights .tip').click()})()")
    q.wait_for_timeout(600); same(q.inner_text('#gd .cta'),'Choose a level'); q.click('#gd .cta'); same(q.locator('#gd .lvg input').count(),120); same(q.errs,[])
@test
def arcade_boards_fill_the_height_on_a_laptop():
    q=page(w=1366,h=768,still=True)
    for g,s,least in (('bubble','canvas',.9),('jewels','canvas',.9),('gem-drop','canvas',.9),('blocks','canvas',.9),('mahjong','canvas',.9),('sudoku','#d-g',.9),('four','.duo',.88),('lines','.duo',.88),('ultimate','.duo',.88),('slide','.bd',.9),('mines','.bd',.8),('lights','.bd',.9),('pairs','#np-grid',.85)):
        q.evaluate(f"K.show('{g}')"); q.wait_for_timeout(180); r=q.evaluate("([g,s])=>{const v=document.querySelector('#v-'+g);return v.querySelector(s).getBoundingClientRect().height/v.querySelector('main').getBoundingClientRect().height}",[g,s]); assert least<=r<=1,(g,r)
    same(q.errs,[])

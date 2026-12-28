@test
def freecell_keeps_four_cells_at_every_level_and_old_boards_open_up():
    q=page({'chips':20000,'so':{'freecell':{'n':2}}}); q.evaluate("K.show('freecell')"); q.wait_for_timeout(300)
    same(q.evaluate("K.S.so.freecell.n"),8,'old Hard is now Expert'); same(q.locator('#v-freecell .sl:has(.slD)').count() or q.locator('#v-freecell .slD').count(),4); assert q.is_disabled('#v-freecell [data-a=hint]')
    d=list(range(52)); p=[[] for _ in range(16)]
    for i,c in enumerate(d): p[8+i%8].append(c)
    q=page({'chips':20000,'so':{'freecell':{'n':3,'now':{'order':d,'st':{'p':p,'cells':3,'up':[True]*52},'n':3,'mv':4,'secs':9,'ok':False}}}}); q.evaluate("K.show('freecell')"); q.wait_for_timeout(300)
    same(q.evaluate("[K.games.freecell&&document.querySelector('#v-freecell .status').textContent.includes('4 moves'),document.querySelectorAll('#v-freecell .card').length]"),[True,52]); same(q.errs,[])
def fc_board(cells,found,cols,n=6):
    st={'p':cells+found+cols,'up':[True]*52}; return {'chips':20000,'so':{'freecell':{'n':n,'now':{'order':list(range(52)),'st':st,'n':n,'mv':9,'secs':9,'ok':False}}}}
@test
def freecell_says_when_no_move_is_left_and_undo_helps():
    c=lambda r,s:s*13+r-1 # suits: spades hearts clubs diamonds
    tops=[c(13,0),c(13,1),c(13,2),c(13,3),c(11,0),c(11,2),c(9,0),c(9,2)]; cells=[[c(6,0)],[c(6,1)],[c(4,0)],[]]; last=c(4,1)
    rest=[x for x in range(52) if x not in tops+[6-1,13+5,3,last]]; cols=[[] for _ in range(8)]
    for i,x in enumerate(rest): cols[i%8].append(x)
    for i,x in enumerate(tops): cols[i].append(x)
    cols[7].append(last)
    q=page(fc_board(cells,[[],[],[],[]],cols),still=True); q.evaluate("K.show('freecell')"); q.wait_for_timeout(300)
    q.focus(f'#v-freecell .card[data-c="{last}"]'); q.keyboard.press('Enter'); q.wait_for_timeout(200); assert 'No moves left' in q.inner_text('#v-freecell .status'),q.inner_text('#v-freecell .status')
    q.click('#v-freecell [data-a=undo]'); assert 'No moves left' not in q.inner_text('#v-freecell .status'); same(q.errs,[])
@test
def a_freecell_win_pays_by_level():
    for n,pay in ((5,1000),(7,4000),(8,8000)):
        f=[list(range(s*13,s*13+13)) for s in range(4)]; f[0].pop()
        q=page(fc_board([[],[],[],[]],f,[[12]]+[[] for _ in range(7)],n),still=True); q.evaluate("K.show('freecell')"); q.wait_for_timeout(300); b=q.evaluate('K.S.chips')
        q.focus('#v-freecell .card[data-c="12"]'); q.keyboard.press('Enter'); q.wait_for_timeout(300); got=q.evaluate('K.S.chips')-b; assert got in (pay,pay+500),(n,got); same(q.evaluate("K.S.so.freecell.lv")[str(n)],1); same(q.errs,[])
@test
def home_shows_each_section_as_one_shelf():
    q=page({'chips':20000},w=1366,h=768); q.wait_for_timeout(300)
    rows=q.evaluate("[...document.querySelectorAll('.tiles')].map(t=>new Set([...t.children].map(e=>e.offsetTop)).size)"); same(set(rows),{1},rows)
    q=page({'chips':20000}); q.wait_for_timeout(300)
    rows=q.evaluate("[...document.querySelectorAll('.tiles')].map(t=>new Set([...t.children].map(e=>e.offsetTop)).size)"); same(set(rows),{1},rows)
    q.evaluate("document.querySelectorAll('.tiles').forEach(t=>t.scrollLeft=9999)"); q.wait_for_timeout(500); assert q.evaluate("[...document.querySelectorAll('.tiles')].every(t=>t.lastElementChild.getBoundingClientRect().right<=innerWidth+1)"), 'the last box on a shelf can be reached'; assert q.evaluate("document.querySelector('#v-home').scrollWidth<=innerWidth"); same(q.errs,[])

@test
def a_deal_pays_once():
    f=[list(range(s*13,s*13+13)) for s in range(4)]; f[0].pop(); sv=fc_board([[],[],[],[]],f,[[12]]+[[] for _ in range(7)],8); import functools as ft; sv['so']['freecell']['paid']=ft.reduce(lambda h,c:(h*31+c+1)%4294967291,range(52),7)
    q=page(sv,still=True); q.evaluate("K.show('freecell')"); q.wait_for_timeout(300); b=q.evaluate('K.S.chips'); q.focus('#v-freecell .card[data-c="12"]'); q.keyboard.press('Enter'); q.wait_for_timeout(300); same(q.evaluate('K.S.chips'),b); assert 'pays once' in q.inner_text('#v-freecell .status')
    q.keyboard.press('d'); same(q.errs,[])
@test
def a_spider_board_saved_at_its_last_run_still_wins():
    o=list(range(104)); up=[True]*104
    q=page({'chips':20000,'so':{'spider':{'n':1,'now':{'order':o,'st':{'p':[[],o]+[[] for _ in range(10)],'up':up},'n':1,'mv':90,'secs':60,'ok':False}}}},still=True); q.evaluate("K.show('spider')"); q.wait_for_timeout(500); assert q.evaluate('K.S.chips')>=21000; same(q.evaluate('K.S.so.spider.now'),None); same(q.errs,[])
@test
def the_hint_box_has_room_beside_the_board():
    q=page({'chips':20000},w=1024,h=768); q.evaluate("K.show('solitaire')"); q.wait_for_timeout(600); q.click('#v-solitaire [data-a=hint]'); q.wait_for_timeout(200); r=q.evaluate("(()=>{const d=document.querySelector('.coach:not([hidden]) div').getBoundingClientRect(),b=document.querySelector('.coach:not([hidden]) .play-step').getBoundingClientRect();return[d.width,b.top-d.bottom]})()"); assert r[0]>180 and r[1]>=0,r
@test
def refilling_with_a_bet_down_makes_no_extra_chips():
    q=page({'chips':900}); same(q.evaluate("(()=>{K.stake(()=>1100);K.save();K.refill();return K.S.chips})()"),18900)

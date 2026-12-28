// The redrawn look: the packet on the home page, cracker boxes on shelves, rosewood tables, printed labels
(()=>{
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],css=document.createElement('style');
const RAYS=(at,c='#ffffff1f',n=9)=>`repeating-conic-gradient(from 0deg at ${at},${c} 0 ${n}deg,#0000 ${n}deg ${n*2}deg)`;
css.textContent=`
/* header and its buttons */
#app header{background:var(--deep);padding:9px 14px;box-shadow:inset 0 -2px 0 var(--gold)}
#app header h1{font-size:25px;letter-spacing:.2px;padding-top:0}
#app header button{background:none;border-radius:10px;box-shadow:inset 0 0 0 2px #fff4de40;color:var(--ivory)}
#app header button:hover{filter:none;background:#fff4de1c;transform:none}#app header #m-home{background:var(--gold);color:var(--ink);box-shadow:none}
body[data-at=home] #app header{position:absolute;z-index:5;right:0;top:0;background:none;box-shadow:none;padding:14px}body[data-at=home] #app header #hd{display:none}
body[data-at=home] #app header button{background:var(--deep);box-shadow:inset 0 0 0 2px #fff4de55}
#app:has(#v-home:not([hidden])){grid-template-rows:minmax(0,1fr)}
#app header.with-rule #hand-rule{background:var(--ivory);border:0;border-radius:8px;color:var(--ink)}
/* the hanging leaves */
#app #room .gar{clip-path:none;top:-6px}
/* home */
body[data-at=home] #room .bg{opacity:.5}
#app #v-home{padding:0 0 34px;scroll-padding-top:12px}#app #v-home>*{max-width:1340px}
#hero{position:relative;margin:70px 16px 14px;border:7px solid var(--ivory);border-radius:8px;background:${RAYS('50% 100%','#b32513',7)},#d93a1e;box-shadow:0 0 0 2px var(--ink),6px 7px 0 2px #0a0b26;color:var(--ivory);display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;padding:20px 14px 16px;text-align:center}
#hero h2{all:unset;font:400 clamp(58px,17vw,104px)/.86 var(--show);color:var(--ivory);text-shadow:0 3px 0 var(--ink),0 0 0 var(--ink);display:block}
#hero h2 small{display:none}
#hero .fan{--w:84px;padding:20px 0 14px}#hero .fan .card{margin:0 -12px;transition:none}#hero .fan .card:first-child{transform:rotate(-15deg) translateY(8px)}#hero .fan .card:last-child{transform:rotate(15deg) translateY(8px)}
#hero .go{background:var(--gold);color:var(--ink);border-radius:9px;min-height:56px;padding:4px 22px;font:400 23px/1.1 var(--show);box-shadow:0 0 0 2px var(--ink),0 5px 0 2px var(--ink);transition:transform .1s,box-shadow .1s;max-width:100%}
#hero .go:active{transform:translateY(4px);box-shadow:0 0 0 2px var(--ink),0 1px 0 2px var(--ink)}
#hero .chp{position:absolute;left:-7px;top:-21px;background:var(--ivory);color:var(--ink);font:400 20px/1 var(--show);padding:9px 14px 8px;border-radius:8px 8px 0 0;box-shadow:0 0 0 2px var(--ink);clip-path:inset(-3px -3px 0 -3px)}
#tools{display:flex;gap:7px;margin:0 16px 4px;align-items:center}
#app #tools #np-bar{display:contents}#app #tools #np-bar input{flex:1;min-height:48px;border-radius:9px;background:var(--ivory);color:var(--ink);font-size:17px;padding:0 14px;border:0}
#app #tools #np-bar button,#app #tools #h-look,#app #tools #h-dealer,#app #tools #h-any{flex:none;width:46px;height:48px;min-height:0;padding:0;margin:0;border-radius:9px;background:var(--deep);box-shadow:inset 0 0 0 2px #fff4de55;display:grid;place-items:center;font-size:0;color:var(--ivory)}#app #tools #np-bar #np-random,#app #tools #np-bar #vopen{display:none}#app #tools #np-bar button[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#app #tools button svg{width:26px;height:26px}#app #tools #h-dealer svg{width:40px;height:40px;border-radius:7px}#app #np-fav::before{content:none}
#app #jump{display:none}#app #np-links{margin:12px 16px 0;justify-content:flex-start;gap:8px}#app #np-links button{background:var(--deep);border-radius:9px;box-shadow:inset 0 0 0 2px #fff4de40}
#app #v-home h3{font:400 25px/1 var(--show);margin:24px 16px 0;color:var(--ivory)}
#app .tiles{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;gap:13px;padding:14px 16px 0;scrollbar-width:none;perspective:none;border-bottom:11px solid var(--wood);box-shadow:0 5px 0 var(--wood2);scroll-snap-type:x proximity;scroll-padding:16px}.tiles::-webkit-scrollbar{display:none}
#app .tiles .tile,#app .tiles .tile.hero{flex:0 0 132px;min-height:0;height:172px;padding:0;border:5px solid var(--ivory);border-radius:5px 5px 2px 2px;box-shadow:0 0 0 1.500px var(--ink),4px 0 0 1.500px #0a0b26;display:grid;grid-template:minmax(0,1fr) 44px/minmax(0,1fr);gap:0;font-size:0;transform:none;transition:translate .16s;scroll-snap-align:start;content-visibility:visible}
#app .tiles .tile::before{content:"";position:absolute;inset:0 0 44px;background:${RAYS('50% 54%')}}#app .tiles .tile::after{display:none}
#app .tiles .tile:hover{translate:0 -6px}#app .tiles .tile:active{translate:0 2px}
#app .tiles .tile .art{grid-row:1;position:relative;width:100%;min-height:0;display:grid;place-items:center;animation:none}#app .tiles .tile .art>svg{height:84px;max-width:104px;width:auto}#app .tiles .tile .fan{--w:46px;padding:0}#app .tiles .tile .fan .card{margin:0 -9px}
#app .tiles .tile>b,#app .tiles .tile[data-g]>b,#app .tiles .tile>span:not(.art,.due){grid-row:2;align-self:stretch;justify-self:stretch;display:grid;place-items:center;background:var(--ivory);color:var(--ink);font:400 18px/1 var(--show)!important;padding:4px 2px 0;text-align:center}
#app .tiles .tile>span:not(.art,.due) b{font:inherit}#app .tiles .tile>span:not(.art,.due){font-size:0!important}#app .tiles .tile>span:not(.art,.due) b{font:400 18px/1 var(--show)}
#app .tiles .tile .due{right:-5px;left:auto;translate:none;top:8px;border-radius:3px 0 0 3px;background:var(--gold);color:var(--ink);font:800 14px/1.2 Mukta,sans-serif;padding:3px 8px;animation:none;box-shadow:0 0 0 1.500px var(--ink)}
@media(min-width:1000px){#hero{margin:64px auto 18px;width:calc(100% - 72px);grid-template-columns:auto minmax(0,1fr) auto;align-items:center;justify-items:center;padding:8px 34px;text-align:left;gap:26px}#hero h2{font-size:92px}#hero .fan{--w:86px;padding:14px 0}#hero .go{font-size:25px;min-height:62px}
#tools{margin:0 auto;width:calc(100% - 72px)}#app #np-links{margin:12px auto 0;width:calc(100% - 72px)}#app #v-home h3{margin:24px auto 0;width:calc(100% - 72px)}
#app .tiles{margin:0 auto;width:calc(100% - 40px);gap:14px;overflow:visible}#app .tiles .tile,#app .tiles .tile.hero{flex:1 1 0;max-width:300px;height:186px}}
/* the table: rosewood, brass studs, a zari edge, small lamps all round */
#app .tbl{background:linear-gradient(#7a3a22,var(--rail,#5a2a1a) 40%,var(--rail2,#34150c));box-shadow:inset 0 0 0 2px #e3a13c,0 0 0 2px var(--ink),0 16px 0 -2px var(--rail2,#2a0f08),0 34px 34px -8px #000a;padding:clamp(13px,3.1cqmin,24px)}
#app .cloth{background:radial-gradient(ellipse at 50% 42%,#cf3a26,#a8231b 46%,#6d120f);box-shadow:0 0 0 3px var(--ink),inset 0 0 0 3px #f9c04a,inset 0 0 0 9px var(--ring,#7d1711),inset 0 0 0 11px #f9c04a}
#app .cloth::after{inset:4.6%;border:0;box-shadow:0 0 0 2px #ffcf7a55;opacity:1}
#app[data-cl] .cloth{background:var(--cl)!important}
.diy{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}.diy .flm{transform-box:fill-box;transform-origin:50% 100%}.diy{animation:lampy 2.7s ease-in-out infinite}.diy:nth-of-type(2){animation-delay:-.9s}.diy:nth-of-type(3){animation-delay:-1.8s}@keyframes lampy{50%{opacity:.8}}
/* people */
#app .plate i,#app .plate em,#app .plate small{color:#5d5470!important}
#app .plate{background:var(--ivory);color:var(--ink);border-radius:6px;box-shadow:0 0 0 2px var(--ink)}#app .turn>.plate{background:var(--gold)}
#app .seat .av{border:4px solid var(--ivory);box-shadow:0 0 0 2px var(--ink),0 5px 0 1px #0007}
#app .seat .plate,#app .me .plate{background:var(--ivory);color:var(--ink);border-radius:6px;box-shadow:0 0 0 2px var(--ink);font-weight:800}#app .plate b{color:var(--rani2);font-weight:800}
#app .me .plate{border:0;padding:6px 16px 5px;font-size:17px}#app .me.turn .plate{background:var(--gold)}#app .me.win .plate{background:var(--gold)}
#app .tag{background:var(--wall);color:var(--ivory);border-radius:5px;box-shadow:0 0 0 1.500px var(--ivory)}#app .tag.seen{background:var(--gold);color:var(--ink)}#app .tag.out{background:#77799b}
#app .say,#app .hint,#app .hn{border-radius:6px;background:var(--ivory);color:var(--ink);box-shadow:0 0 0 2px var(--ink)}#app .hint{font-size:16px;padding:4px 13px}
#app .dl{background:var(--ivory);color:var(--rani);font-family:var(--show);font-weight:400;box-shadow:0 0 0 2px var(--ink)}
#app .potn{font-size:clamp(34px,8.6cqmin,62px);color:var(--ivory);text-shadow:0 2px 0 #4a0b08}#app .potl{color:#ffd9a0}#app .msg{color:var(--ivory)}
/* cards */
#app .card .fc{background:var(--fc,#fffaf0);color:var(--fk,#1c1233)}#app .card .fc.r{color:var(--fr,var(--red))}#app .card .fc b{font:400 calc(var(--w)*.4)/.9 var(--show);top:5%;letter-spacing:-.03em}
#app .pbd .card .fc b{font-size:calc(var(--w)*.35);top:4%}
/* buttons */
#app footer{background:var(--deep);box-shadow:inset 0 2px 0 var(--gold);padding-top:12px}
#app .view.rail>footer{box-shadow:inset 0 2px 0 var(--gold)}@media(min-width:1000px) and (min-height:541px),(max-height:500px) and (min-width:560px){#app .view.rail>footer{box-shadow:inset 2px 0 0 var(--gold)}}
#app .acts button{border-radius:9px;background:#fff4de12;color:var(--ivory);box-shadow:inset 0 0 0 2px #fff4de8c;font-size:17px;transition:transform .1s,background .15s}
#app .acts button span{font-size:14px;margin-top:2px;opacity:.9}
#app .acts button:not(:disabled):hover{transform:none;filter:none;background:#fff4de26}#app .acts button:not(:disabled):active{transform:translateY(3px);box-shadow:inset 0 0 0 2px var(--ivory)}
#app .acts button:disabled{background:none;color:#8f94c6;box-shadow:inset 0 0 0 2px #fff4de26}
#app .acts .gold:not(:disabled),#app .acts .white:not(:disabled),#app .acts .pink:not(:disabled){box-shadow:0 4px 0 #00000073;color:var(--ink);background:var(--gold)}#app .acts .white:not(:disabled){background:var(--ivory)}#app .acts .pink:not(:disabled){background:#e0452a;color:#fff}
#app .acts .gold:not(:disabled):active,#app .acts .white:not(:disabled):active,#app .acts .pink:not(:disabled):active{box-shadow:0 1px 0 #00000073}
#app .acts .gold::after{display:none!important}#app .status{color:#d9daf3;font-size:16px}
/* dialogs and the menu */
dialog{border-radius:8px;border:6px solid var(--ivory);background:var(--ivory);box-shadow:0 0 0 2px var(--ink),8px 9px 0 2px #0a0b26}
dialog .top{background:${RAYS('50% 160%','#b32513',6)},#d93a1e;padding:20px 18px 16px}dialog .top h2{font-size:clamp(32px,8vw,44px);line-height:.95;text-shadow:0 2px 0 var(--ink)}dialog .top button{background:var(--ink);color:var(--ivory);border-radius:8px}
dialog::backdrop{background:#0a0b26c9}
.opts label{border-radius:8px;background:#fffdf7;box-shadow:inset 0 0 0 2px #1c123338}.opts label:has(:checked){background:var(--wall);color:var(--ivory);box-shadow:none}
.cta{border-radius:9px;font:400 23px/1.1 var(--show)!important;box-shadow:0 0 0 2px var(--ink),0 5px 0 2px var(--ink)!important}.cta:active{translate:0 4px;box-shadow:0 0 0 2px var(--ink),0 1px 0 2px var(--ink)!important}
.qs{border-radius:8px;background:#fffdf7;box-shadow:inset 0 0 0 2px #1c123338}.qs b{font:400 21px/1.1 var(--show)}.qs button{background:var(--wall);color:var(--ivory);border-radius:7px;min-height:48px}.sub{border-radius:8px}
#more{border-width:4px;border-radius:8px}#more button{border-radius:5px}#more button:hover,#more button:focus-visible{background:#f9ab2540}.wal b{font-size:32px}
/* solitaire boards */
#app .pbd .sl{border:2px solid #fff4de59;border-radius:8px;color:#fff4de80;background:#0000002e}.slA{font:400 calc(var(--w)*.5)/1 var(--show)}#app .pbd .sl .slD{width:56%}
#app .pat>div:first-child{background:radial-gradient(circle,#fff4de17 1.300px,#0000 1.800px) 0 0/26px 26px}
/* casino tables: same rosewood and zari as the round ones, cloth in the colour of the box */
#app .felt{border:0;border-radius:18px;padding:15px;background:linear-gradient(#7a3a22,var(--rail,#5a2a1a) 40%,var(--rail2,#34150c));box-shadow:inset 0 0 0 2px #e3a13c,0 0 0 2px var(--ink),0 10px 0 -1px var(--rail2,#2a0f08)}
#app .felt::before{content:"";position:absolute;inset:15px;border-radius:8px;background:var(--fcl);box-shadow:0 0 0 3px var(--ink),inset 0 0 0 3px #f9c04a,inset 0 0 0 8px var(--ring),inset 0 0 0 10px #f9c04a}
#app .felt>.rgl{opacity:.2}#app .felt .tb{padding:16px 15px 15px;height:100%}
#app .cpl::before{border:2px solid #ffe3a6a6;background:#00000024}#app .cpl::after{content:"";position:absolute;inset:14%;border-radius:4px;border:1.500px dotted #ffe3a673}
#app .spot{border-radius:8px;background:#0000003b;box-shadow:inset 0 0 0 2px #ffe3a6b3}#app .spot.won,#app .side.on{background:var(--gold);box-shadow:inset 0 0 0 2px var(--ivory),0 0 0 2px var(--ink);border-radius:8px}
#app .lb small{border-radius:5px;background:var(--ivory)}#app .hdl{border-radius:9px;background:var(--ivory);box-shadow:0 0 0 2px var(--ink),0 0 0 4px var(--gold)}#app .hdl svg{border-radius:7px}
#app .tray button{box-shadow:0 0 0 2px var(--ink),0 4px 0 2px #0a0b26}#app .ptab span{border-radius:4px;background:#00000038}#app .ptab .on{background:var(--gold)}
#app .t-roulette .spot{border-radius:5px;box-shadow:inset 0 0 0 1.500px #ffe3a68c}
/* boards: the cream printed border of the packet */
#app .ar canvas,#app .mg .fr,#app #v-sudoku .sd>:first-child:not(.aover){border-radius:6px;box-shadow:0 0 0 7px var(--ivory),0 0 0 9px var(--ink),7px 9px 0 8px #00000066}
#app .hud b,#app .arf .hud b,#app #v-pairs .hud b{font:400 24px/1 var(--show)!important;color:var(--ivory)}#app .hud,#app .arf .hud,#app #v-pairs .hud{color:#c8caec}#app .arf .hud span:first-child b{color:var(--gold)}
@media(min-width:1000px) and (min-height:541px){#app .hud b,#app .arf .hud b,#app #v-pairs .hud b{font-size:31px!important}#app .arf .hud span:first-child b{font-size:58px!important}}
#app .powers button{border-radius:8px;background:#fff4de12;box-shadow:inset 0 0 0 2px #fff4de59}#app .powers button:first-child{background:#e0452a33}
#app .aover{background:#0a0b26b8}#app .aover>div{border-radius:6px;border:6px solid var(--ivory);box-shadow:0 0 0 2px var(--ink),7px 8px 0 2px #0a0b26;background:var(--ivory)}#app .aover b{font-size:32px}#app .aover big{color:var(--ink)}#app .aover button:not(.quiet){border-radius:8px;font:400 21px/1.1 var(--show);box-shadow:0 0 0 2px var(--ink),0 4px 0 2px var(--ink)}
#app .duo .pl{border-radius:7px;background:var(--ivory);color:var(--ink);border:0;box-shadow:0 0 0 2px var(--ink)}#app .duo .pl b{color:var(--rani2)}#app .duo .pl.on{background:var(--gold)}#app .duo .pl .pic{background:var(--wall);border-radius:6px;padding:4px}#app .duo .pl .pic:has(svg[viewBox='0 0 100 100']:only-child) svg{border-radius:0}
#app #v-four .back{background:#101a4a}#app #v-lines .bd{background:var(--ivory)}#app #v-lines .ce{padding:2.4%;gap:2.2%}#app #v-lines .ce button{border-radius:5px;background:#d93a1e;box-shadow:inset 0 0 0 2px #0000001f}#app #v-lines .ce button:hover:not([data-c]){background:#e4512f}#app #v-lines .ce [data-c]{background:#93200f;box-shadow:none}
#app #v-ultimate .bd{background:var(--ivory)}#app #v-ultimate .sb{border-radius:5px;background:#0b4a54}#app #v-ultimate .sb.go{background:var(--gold)}#app #v-ultimate .sb button{border-radius:3px;background:#0f7482}#app #v-ultimate .sb:not(.go) button{background:#0c5c68}
#app #v-slide .bd{border:0;border-radius:6px;outline:0;background:#4b1d08;box-shadow:0 0 0 8px var(--ivory),0 0 0 10px var(--ink),7px 10px 0 9px #0006}#app #v-slide .in span{border-radius:5px;background:var(--ivory);color:var(--rani2);box-shadow:inset 0 -5px 0 #e2c796}#app #v-slide .in .ok span{background:var(--gold);color:var(--ink);box-shadow:inset 0 -5px 0 #cf8210}#app #v-slide .bd{width:min(calc(100cqw - 26px),calc(100cqh - 34px),760px)}#app #v-slide .pic span{background-color:#0000;color:#fff}
#app #v-mines .bd{background:#0f4526}#app #v-mines .bd button{border-radius:calc(var(--c)*.1);background:#3aa35f;box-shadow:inset 0 calc(var(--c)*-.09) 0 #1c6b3a}#app #v-mines .bd button.k{background:#33965a}#app #v-mines .bd .op{background:var(--ivory);box-shadow:none}#app #v-mines .bd .op.k{background:#f3e2bd}
#app #v-lights .bd button{border-radius:12%;background:#1a1c4c;box-shadow:inset 0 0 0 2px #fff4de2e}#app #v-lights .bd button.on{background:${RAYS('50% 44%','#ffd98a55',15)},#e08c12;box-shadow:inset 0 0 0 4px var(--ivory)}
#app #v-pairs #np-grid .bk{background:var(--rani);border:4px solid var(--ivory);border-radius:7px}#app #v-pairs #np-grid .fc{border-radius:7px;border:4px solid var(--ivory);background:#fffdf7}#app #v-pairs #np-grid .np-found .fc{border-color:var(--gold)}#app #np-grid .fl>i{box-shadow:0 0 0 1.500px var(--ink),3px 4px 0 1px #0006}
/* pages: printed cream slips */
#app .dyh,#app .tk,#app .vlive,#app .vslot:not(.undo),#app .lvl{background:var(--ivory);color:var(--ink);border-radius:7px;box-shadow:0 0 0 2px var(--ink),5px 6px 0 1px #0a0b26}
#app .dyh p,#app .tk small,#app #vsummary,#app .vslot p,#app .lvl small{color:#544b69}#app .tk b,#app .vslot strong{font:400 20px/1.15 var(--show)}#app .tk .bar,#app .lvl .bar{background:#1c12331f}#app .tk .bar i,#app .lvl .bar i{background:var(--rani)}
#app .tk .pic{border-radius:5px;box-shadow:0 0 0 1.500px var(--ink)}#app .tk button,#app .vlive button,#app .vslot button{border-radius:7px;background:var(--wall);color:var(--ivory)}#app .tk button.gold,#app .vault .sun{background:var(--gold);color:var(--ink);box-shadow:0 0 0 2px var(--ink)}#app .tk .fin{color:#23804a}#app .tk.ok{background:#ffe7b3}
#app .dy .cal{border-radius:6px;box-shadow:0 0 0 2px var(--ink)}#app .vault #vnotice,#app .vhead button{border-radius:7px}
#app .ftabs{border-radius:9px}#app .ftabs button{border-radius:7px}#app .swt button,#app .shw button,#app .seg button,#app .tro .t{border-radius:7px;box-shadow:inset 0 0 0 2px #fff4de2b}#app .swt button[aria-pressed=true],#app .seg button[aria-pressed=true]{box-shadow:0 0 0 2px var(--ivory)}#app .prv{border:6px solid var(--ivory);border-radius:7px;box-shadow:0 0 0 2px var(--ink)}
#app .mp-c{border-radius:7px;background:var(--ivory);box-shadow:0 0 0 2px var(--ink),6px 7px 0 1px #0a0b26}#app .mp-b{border-radius:8px;box-shadow:0 0 0 2px var(--ink),0 4px 0 2px var(--ink)}#app .mp-b b{font:400 23px/1.1 var(--show)}
#app .ftoast,#app .yap,#tray{border-radius:7px;background:var(--ivory);box-shadow:0 0 0 2px var(--ink)}#tray .thr button{border-radius:6px;box-shadow:inset 0 0 0 2px #1c12332e}
#app #fab{border-radius:9px;box-shadow:0 0 0 2px var(--ink),0 4px 0 2px var(--ink)}
#app .coach{border-radius:7px;background:var(--ivory);color:var(--ink);box-shadow:0 0 0 2px var(--ink)}#app .coach b{color:var(--rani2)!important;font:400 18px/1.1 var(--show)!important}#app .coach .hide-step{color:var(--ink)}#app .coach .play-step{background:var(--gold);color:var(--ink)}
@media(max-width:380px){#app #tools #np-bar input{font-size:15px;padding:0 8px}}@media(max-height:500px) and (min-width:560px){#app .hud b,#app .arf .hud b,#app #v-pairs .hud b{font-size:18px!important}#app #v-pairs .hud{display:flex}#app #v-mahjong .arf{gap:4px}#app #v-mahjong .arf button{min-height:40px}#app .felt{padding:9px}#app .felt::before{inset:9px}#app .felt .tb{padding:12px 11px 11px}#hero{margin:58px auto 12px;width:calc(100% - 32px);grid-template-columns:auto 1fr auto;align-items:center;padding:6px 18px}#hero h2{font-size:54px}#hero .fan{--w:54px;padding:12px 0}#app .tiles .tile,#app .tiles .tile.hero{height:150px;flex-basis:120px}}
`;document.head.append(css);

// colours a packet printer had: vermilion, marigold, leaf, blue, magenta, plum, teal
const INK={v:'#d93a1e',m:'#e08c12',l:'#23804a',b:'#2a5fb0',g:'#b8265f',p:'#6a2f86',t:'#0f7482',n:'#343b86'};
const COL={friends:'g',daily:'n',wheel:'l',fun:'p','teen-patti':'v',rummy:'p',callbreak:'b','andar-bahar':'m','dragon-tiger':'g',seven:'t',poker:'l',blackjack:'b',roulette:'l',baccarat:'g','three-card':'p','video-poker':'t','hi-lo':'m',pyramid:'m',tripeaks:'l',solitaire:'t',spider:'p',freecell:'b',bubble:'g',jewels:'n',sudoku:'b',blocks:'l','gem-drop':'p',mahjong:'v',four:'b',slide:'m',mines:'l',lights:'n',ultimate:'t',lines:'v',pairs:'g'};
$$('.tile').forEach(t=>{const c=INK[COL[t.dataset.g]];if(c)t.style.background=c});

// inside a game you are inside its box: the packet's colour and rays behind the board, its colour on the cloth
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
for(const id in COL){const v=$('#v-'+id),c=INK[COL[id]];if(!v||/^(friends|daily|wheel|fun)$/.test(id))continue;
  const cloth=`radial-gradient(ellipse at 50% 40%,${mix(c,'#ffffff',.08)},${mix(c,'#0a0b26',.2)} 55%,${mix(c,'#0a0b26',.5)})`;v.style.setProperty('--ring',mix(c,'#0a0b26',.45));v.style.setProperty('--fcl',cloth);
  if(v.querySelector('.felt')||v.querySelector('.tbl')){const k=v.querySelector('.cloth');if(k&&!/^(teen-patti)$/.test(id))k.style.background=cloth;continue}
  const a=mix(c,'#0a0b26',.42),b=mix(c,'#0a0b26',.5);v.style.background=`repeating-conic-gradient(from 0deg at 50% 46%,${a} 0 7.5deg,${b} 7.5deg 15deg)`}
// memory pairs uses the same back as the cards
new MutationObserver(()=>$$('#np-grid .bk').forEach(e=>{if(!e.dataset.d){e.dataset.d=1;e.innerHTML='<svg viewBox="-25 -28 50 56" aria-hidden="true"><circle r="19" fill="#fff4de"/>'+Array.from({length:12},(_,i)=>`<circle cy="-18.500" r="4" fill="#fcc33a" transform="rotate(${i*30})"/>`).join('')+'<circle r="15" fill="#1d2150"/><path d="M0-12C6-5 5-1 0 2-5-1-6-5 0-12z" fill="#fcc33a"/><path d="M-11 3H11Q9 11 0 11T-11 3z" fill="#f58a1f"/></svg>'}})).observe($('#np-grid'),{childList:true,subtree:true});

// the packet
const H=$('#v-home'),hero=document.createElement('div');hero.id='hero';
const names=Object.fromEntries($$('.tile').map(t=>[t.dataset.g,(t.querySelector(':scope>b,:scope>span:not(.art) b')||{}).textContent]));
hero.innerHTML=`<span class="chp"></span><span class="fan" aria-hidden="true">${[[14,0],[14,1],[14,2]].map(([r,s])=>K.cardHTML({r,s})).join('')}</span><button class="go"></button>`;
hero.prepend(hero.firstChild,$('#v-home h2'));H.prepend(hero);
const tools=document.createElement('div');tools.id='tools';hero.after(tools);
const ic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
tools.append($('#np-bar'),$('#h-look'),$('#h-dealer'),$('#h-any'));tools.after($('#np-links'));
const face=(id,label,p)=>{const b=$(id);b.setAttribute('aria-label',label);b.title=label;b.innerHTML=ic(p)};
face('#np-fav','Favourites','<path d="M12 3l2.700 5.700 6.300.9-4.500 4.400 1 6.200-5.500-3-5.500 3 1-6.200L3 9.600l6.300-.9z"/>');
face('#h-look','Themes','<path d="M12 3a9 9 0 1 0 0 18c2 0 2.200-1.500 1.500-2.500-1-1.500 0-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><path d="M8 9h.01M12 7h.01M16 9h.01M7 13h.01"/>');
face('#h-any','Surprise me','<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 15.500h.01M12 12h.01"/>');$('#h-dealer').setAttribute('aria-label','Dealer');
const go=hero.querySelector('.go'),last=()=>{try{const a=JSON.parse(localStorage.getItem('night.plus.history'));return Array.isArray(a)&&a.find(id=>names[id]&&!['friends','fun','daily','wheel'].includes(id))}catch{}};
const paint=()=>{const g=last();go.textContent=g?'Carry on with '+names[g]:'Play Teen Patti';go.onclick=()=>K.show(g||'teen-patti');hero.querySelector('.chp').textContent=K.fmt(K.S.chips+(K.S.pk.stack||0))+' chips'};
const show=K.show;K.show=n=>{show(n);if(K.view==='home')paint()};
})();

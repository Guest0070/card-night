// The casino tables that only need bets, cards and a result. Each one is a house({...}) below; blackjack.js brings the chips
(()=>{
/*ENGINE*/
const bv=c=>c.r===14?1:c.r>9?0:c.r,bt=a=>a.reduce((t,c)=>t+bv(c),0)%10,lo=c=>c.r===14?1:c.r;
function shoe(n,sh){let d=[];for(let k=0;k<n;k++)d=d.concat(sh());for(let i=d.length-1;i>0;i--){const j=globalThis.K?.rnd?.(i+1)??Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
function baccarat(d){const p=[d.pop()],b=[d.pop()];p.push(d.pop());b.push(d.pop());
  if(bt(p)<8&&bt(b)<8){let x=null;if(bt(p)<6){x=d.pop();p.push(x)}const t=bt(b);
    if(x===null?t<6:(v=>t<3||t===3&&v!==8||t===4&&v>1&&v<8||t===5&&v>3&&v<8||t===6&&v>5&&v<8)(bv(x)))b.push(d.pop())}
  const a=bt(p),c=bt(b);return{p,b,w:a>c?'player':c>a?'banker':'tie',a,c,pp:p[0].r===p[1].r,bp:b[0].r===b[1].r}}
function payBac(B,g){const r={};if(B.player)r.player=g.w==='player'?B.player*2:g.w==='tie'?B.player:0;if(B.banker)r.banker=g.w==='banker'?(g.c===6?B.banker*1.5:B.banker*2):g.w==='tie'?B.banker:0;
  if(B.tie)r.tie=g.w==='tie'?B.tie*9:0;if(B.pp)r.pp=g.pp?B.pp*12:0;if(B.bp)r.bp=g.bp?B.bp*12:0;return r}
function payDT(B,a,b){const d=lo(a)-lo(b),r={};if(B.dragon)r.dragon=d>0?B.dragon*2:d===0?B.dragon/2:0;if(B.tiger)r.tiger=d<0?B.tiger*2:d===0?B.tiger/2:0;if(B.tie)r.tie=d===0?B.tie*12:0;if(B.suited)r.suited=d===0&&a.s===b.s?B.suited*51:0;return r}
const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
function payRou(k,n){if(k[0]==='n')return+k.slice(1)===n?36:0;if(!n)return 0;return{red:RED.has(n)?2:0,black:RED.has(n)?0:2,even:n%2?0:2,odd:n%2?2:0,low:n<19?2:0,high:n>18?2:0,d1:n<13?3:0,d2:n>12&&n<25?3:0,d3:n>24?3:0,c1:n%3===1?3:0,c2:n%3===2?3:0,c3:n%3?0:3}[k]}
function vp(c,ev){const x=ev(c),k=Math.floor(x/16**5),a=Math.floor(x/16**4)%16;return k===8?a===14?['Royal flush',800]:['Straight flush',50]:k===7?['Four of a kind',25]:k===6?['Full house',9]:k===5?['Flush',6]:k===4?['Straight',4]:k===3?['Three of a kind',3]:k===2?['Two pair',2]:k===1&&a>10?['Jacks or better',1]:['Nothing',0]}
const N3=['High card','Pair','Flush','Straight','Three of a kind','Straight flush'];
function ev3(c){const v=c.map(x=>x.r).sort((a,b)=>b-a),[a,b,d]=v,f=c[0].s===c[1].s&&c[1].s===c[2].s,q=(k,...z)=>k*4096+z[0]*256+(z[1]||0)*16+(z[2]||0);
  const s=a===14&&b===3&&d===2?3:a-b===1&&b-d===1?a:0;if(s)return q(f?5:3,s);if(a===b&&b===d)return q(4,a);if(f)return q(2,a,b,d);if(a===b)return q(1,a,d);if(b===d)return q(1,b,a);return q(0,a,b,d)}
const PP=[0,1,4,6,30,40],AB=[0,0,0,1,4,5];
function pay3(B,me,dl,play){const r={},x=ev3(me),y=ev3(dl),k=x>>12;if(B.pair)r.pair=PP[k]?B.pair*(PP[k]+1):0;
  if(!play){r.ante=0;return r}const q=y>=12*256,push=q&&x===y;r.ante=AB[k]*B.ante+(!q||x>y?B.ante*2:push?B.ante:0);r.play=q&&x>y?B.ante*2:!q||push?B.ante:0;return r} // the bonus lies with the ante and is paid even when the dealer wins
const hl=r=>r===2?[['hi','Higher',12],['eq','Same',1]]:r===14?[['lo','Lower',12],['eq','Same',1]]:[['hi','Higher or same',15-r],['lo','Lower or same',r-1]];
const hlx=(k,total=13)=>Math.max(1,Math.floor(97*total/k)/100),hlok=(g,a,b,r)=>g==='eq'?b===r:r===2||r===14?(g==='hi'?b>r:b<r):g==='hi'?b>=r:b<=r;
function odds(r,deck){return hl(r).map(([k,t])=>[k,t,deck.filter(c=>hlok(k,0,c.r,r)).length]).filter(x=>x[2])}
const whole=x=>Math.floor(x+1e-6); // 100 at x1.15 is 114.99999999999999 in floating point, and that must pay 115
/*END*/
const{$,fmt,sleep,snd,rnd,CHIPS,chip:chipHTML}=K,css=document.createElement('style');css.textContent=`
.hmsg{text-align:center;min-height:56px;font-weight:600}.hmsg b{display:block;font:400 clamp(24px,4.500vmin,36px)/1.1 var(--show)} /* the daily wheel uses this one */
.hs{overflow:hidden auto;padding:12px;display:grid}
.felt{position:relative;width:100%;max-width:1240px;margin:auto;height:100%;min-height:270px;border-radius:26px;border:8px solid var(--rail,#5b2413);box-shadow:inset 0 0 0 3px var(--gold),0 8px 0 -2px var(--rail2,#32110a);overflow:hidden;background:var(--felt);container-type:size}
.felt>.rgl{position:absolute;left:50%;top:50%;width:min(620px,96%);opacity:.13}
/* top line, recent results, cards, bets. --ph is the height left for the cards, --w a card's width */
.tb{position:relative;height:100%;padding:12px 11px 11px;display:grid;gap:8px;--th:52px;grid-template:var(--th) auto minmax(0,1fr) auto/minmax(0,1fr);grid-template-areas:'top' 'trail' 'play' 'spots';--sh:86px;--rows:var(--rp);--cols:var(--cp);--fix:calc(var(--th) + 73px);--ph:calc(100cqh - var(--fix) - var(--rows)*(var(--sh) + 8px))}
.tb.nt{--fix:calc(var(--th) + 39px);grid-template:var(--th) minmax(0,1fr) auto/minmax(0,1fr);grid-template-areas:'top' 'play' 'spots'}
.tb>.top{grid-area:top;display:flex;align-items:center;gap:11px}.tb>.top .tx{flex:1;font-weight:600;font-size:15px;line-height:1.25;text-wrap:balance}.top .tx b{display:block;font:400 25px/1.05 var(--show)}
.hdl{flex:none;width:50px;height:50px;padding:0;border-radius:50%;background:#fff2;overflow:hidden;box-shadow:inset 0 0 0 2px #ffffff80}.hdl svg{display:block;width:100%;height:100%}
.top .net{flex:none;font:400 29px/1 var(--show);white-space:nowrap}.top .net.up{color:#ffd566}.top .net:empty{display:none}
.trail{grid-area:trail;display:flex;gap:5px;height:26px;overflow:hidden}.trail span{flex:none;min-width:26px;height:26px;padding:0 6px;border-radius:13px;font:800 13px/26px Mukta,sans-serif;text-align:center}.trail span:first-child{box-shadow:inset 0 0 0 2px #fff}
.play{grid-area:play;display:flex;align-items:center;justify-content:center;gap:clamp(8px,4cqw,56px)}
.side{border-radius:16px;padding:6px 8px 9px;transition:background .25s,color .25s}.side.on{background:var(--gold);color:var(--ink)}
.lb{position:relative;width:fit-content;margin:0 auto 5px;font:400 20px/26px var(--show);white-space:nowrap}.lb small{position:absolute;left:100%;top:2px;margin-left:8px;font:800 15px/22px Mukta,sans-serif;background:#fff;color:var(--ink);border-radius:8px;padding:0 9px}.lb small:empty{display:none}
.cs{display:flex;gap:6px;justify-content:center}.cpl{flex:none;display:block;position:relative;width:var(--w);aspect-ratio:5/7;border-radius:calc(var(--w)*.1);background:#0002}.cpl::before{content:"";position:absolute;inset:0;border-radius:inherit;border:2px dashed #ffffff70}.cpl .card{position:absolute;inset:0}
.on .cpl::before{border-color:#3b0a2066}
.spots{grid-area:spots;display:grid;gap:8px;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-auto-rows:var(--sh)}
.spot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;grid-column:span var(--sp,1);min-height:0;border-radius:14px;padding:4px 5px;background:#0003;box-shadow:inset 0 0 0 2px #ffffff80;font:800 16px/1.15 Mukta,sans-serif;text-align:center;transition:background .2s,opacity .3s,transform .12s}button.spot:not(:disabled):hover{background:#fff3}button.spot:not(:disabled):active{transform:scale(.97)}
.spot small{display:block;font-weight:600;font-size:13px}.spot .at{flex:none;position:relative;width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 2px #ffffff4d}.spot .at .cch{position:absolute;inset:0}
.spot.won{background:var(--gold);color:var(--ink);box-shadow:inset 0 0 0 2px #fff;animation:lit .3s 4 alternate}@keyframes lit{from{opacity:.55}}.spot.lost{opacity:.45}.spot.won .at{box-shadow:none}
.tray{display:flex;gap:8px;justify-content:center;margin:0 auto 9px;transition:opacity .2s}.tray.off{opacity:.3}.tray button{flex:none;width:52px;height:52px;border-radius:50%;border:5px dashed #fff;font-size:15px;padding:0;box-shadow:0 3px 0 #042a31;transition:transform .18s cubic-bezier(.2,1.8,.4,1)}.tray [aria-pressed=true]{transform:translateY(-6px) scale(1.08);outline:3px solid var(--gold);outline-offset:2px}
.hsf .acts{min-height:0;flex-wrap:nowrap}.hsf .acts button{min-height:54px;flex-basis:0}
/* one bet only, or a short or wide cloth: every bet in one row */
.tb.one{--sh:58px}.one .spot{flex-direction:row;gap:12px}
@container (max-height:430px) or (min-width:760px){.tb{--sh:58px;--rows:var(--rl);--cols:var(--cl)}.spot{grid-column:span var(--sl,1);order:var(--o,0);flex-direction:row;gap:12px;padding:3px 6px;font-size:15px}}
@container (max-width:759px) and (max-height:430px){.tb,.tb.one{--sh:52px;--th:44px;padding:8px 9px;gap:6px}.tb{--fix:calc(var(--th) + 60px)}.tb.nt{--fix:calc(var(--th) + 28px)}.spot{line-height:1.05;align-items:flex-end;padding:3px 3px 7px;font-size:14.500px}.one .spot{align-items:center;padding:3px}.spot small{font-size:12px}.spot .at{position:absolute;right:-3px;top:-11px;width:30px;height:30px;--cs:30px;box-shadow:none}.hdl{width:44px;height:44px}.tb>.top .tx b{font-size:22px}.lb{font-size:18px;line-height:20px;margin-bottom:3px}.lb small{font-size:14px;line-height:20px;top:0}.side{padding:4px 6px 6px}}
@container (min-aspect-ratio:13/10){.tb{--fix:calc(var(--th) + 39px);grid-template:var(--th) minmax(0,1fr) auto/minmax(0,1fr) minmax(0,auto);grid-template-areas:'top trail' 'play play' 'spots spots'}.trail{align-self:center;max-width:42cqw}}
@container (min-width:760px) and (min-height:431px){.tb,.tb.one{--sh:72px;--fix:112px;padding:14px 18px 16px;gap:12px}.top .tx b{font-size:31px}.tb>.top .tx{font-size:17px}.top .net{font-size:38px}.lb{font-size:25px;line-height:30px}.lb small{font-size:17px;line-height:26px;top:2px}.spot{font-size:19px;gap:16px}.spot small{font-size:15px}.spot .at{width:44px;height:44px;--cs:44px}.trail span{min-width:32px;height:32px;line-height:32px;border-radius:16px;font-size:15px}.trail{height:32px}}
/* andar bahar */
.t-andar-bahar .play{display:grid;grid-template:auto auto/auto minmax(0,1fr);align-content:center;gap:8px 10px;--w:min(var(--ph)/2.8 - 11px,20cqw,108px)}.t-andar-bahar .side:not(.lane){grid-row:1/3;--w:min(var(--ph)/2 - 20px,23cqw,150px);padding-inline:4px}
.lane{display:flex;align-items:center;gap:10px;height:calc(var(--w)*1.4 + 14px);padding:7px 9px;background:#0002;box-shadow:inset 0 0 0 2px #ffffff47}.lane .lb{flex:none;width:56px;margin:0;line-height:1.1}.lane .lb small{position:static;display:block;width:fit-content;margin:5px 0 0}.lane .cs{flex:1;justify-content:flex-start;gap:0}.lane .card+.card{margin-left:calc(var(--st,0px) - var(--w))}.lane .cpl{margin-right:calc(var(--w)*-1)}
@container (min-width:760px){.lane .lb{width:104px}.t-andar-bahar .play{padding-inline:3cqw;gap:12px 40px}}
.t-dragon-tiger .play{--w:min((var(--ph) - 47px)/1.4,33cqw,190px);gap:clamp(12px,9cqw,150px)}
/* baccarat: the third card lies on its side, under the pair when the cloth is tall */
.t-baccarat .play{--w:min((var(--ph) - 55px)/2.4,21cqw,110px);gap:6px}.t-baccarat .side{padding-inline:5px}.t-baccarat .cs{flex-wrap:wrap;width:calc(var(--w)*2 + 6px)}.t-baccarat .cpl:nth-child(3){width:calc(var(--w)*1.4);height:var(--w);aspect-ratio:auto}.t-baccarat .cpl:nth-child(3) .card{inset:auto;left:calc(var(--w)*.2);top:calc(var(--w)*-.2);rotate:90deg}
@container (min-aspect-ratio:13/10){.t-baccarat .play{--w:min((var(--ph) - 47px)/1.4,12.2cqw,140px);gap:clamp(4px,5cqw,70px)}.t-baccarat .cs{width:auto;flex-wrap:nowrap;align-items:flex-end;gap:5px}}
/* three card poker */
.t-three-card .play{flex-direction:column;gap:4px;--w:min(var(--ph)/2.8 - 36px,25cqw,120px)}@container (min-aspect-ratio:13/10){.t-three-card .play{flex-direction:row;gap:clamp(6px,5cqw,70px);--w:min((var(--ph) - 47px)/1.4,13.5cqw,150px)}}
/* hi-lo */
.t-hi-lo .play{flex-wrap:wrap;align-content:center;--w:min((var(--ph) - 150px)/1.4,34cqw)}.ladder{flex:1 0 100%;text-align:center;font-weight:600}.ladder b{display:block;font:400 54px/1 var(--show);color:#ffd566}
@container (max-height:430px) or (min-width:760px){.t-hi-lo .play{flex-wrap:nowrap;--w:min((var(--ph) - 47px)/1.4,25cqw,190px)}.ladder{flex:0 0 clamp(92px,22cqw,240px);font-size:14px}.ladder b{font-size:clamp(34px,8cqw,76px)}}
/* video poker */
.t-video-poker .play{flex-direction:column;gap:14px;--w:min(17.4cqw,(var(--ph) - 278px)/1.4)}.ptab{width:100%;display:grid;gap:3px 8px;font-size:15px;line-height:22px;font-weight:600}.ptab span{display:flex;justify-content:space-between;background:#0003;border-radius:7px;padding:0 11px;transition:background .2s}.ptab .on{background:var(--gold);color:var(--ink)}
.vpc{display:flex;gap:6px;justify-content:center}.vpc button{background:none;padding:0;min-height:0;transition:transform .16s ease-out}.vpc button[aria-pressed=true]{transform:translateY(-6px)}.vpc em{display:block;height:24px;margin-top:5px;border-radius:8px;font:800 14px/24px Mukta,sans-serif}.vpc [aria-pressed=true] em{background:var(--gold);color:var(--ink)}
@container (max-width:310px){.spot{font-size:13px;padding-inline:2px}.spot small{font-size:11.500px}.t-video-poker .play{gap:6px;--w:min(16cqw,(var(--ph) - 232px)/1.4)}.ptab{font-size:12.500px;line-height:17px;gap:2px}.ptab span{padding:0 7px;white-space:nowrap}}
@container (max-height:430px){.t-video-poker .play{gap:6px;--w:min(17cqw,(var(--ph) - 134px)/1.4)}.ptab{grid-template-columns:repeat(2,minmax(0,1fr));font-size:13px;line-height:18px;gap:2px 6px}.ptab span{padding:0 8px}}
@container (min-aspect-ratio:13/10){.t-video-poker .play{--w:min(15cqw,(var(--ph) - 145px)/1.4,165px)}.ptab{grid-template-columns:repeat(3,minmax(0,1fr));font-size:16px;line-height:26px}.vpc{gap:10px}}
@container (min-aspect-ratio:13/10) and (max-height:430px){.t-video-poker .play{flex-direction:row;gap:10px;--w:min(11.5cqw,(var(--ph) - 32px)/1.4)}.vpc{gap:4px}.ptab{width:32cqw;flex:none;grid-template-columns:minmax(0,1fr);gap:1px;font-size:11.500px;line-height:14px}.ptab span{padding:0 6px}}
/* dice */
.dice{display:flex;gap:34px;align-items:center;justify-content:center;perspective:700px;width:min(100%,520px);height:min(100%,220px);border-radius:24px;background:#0002;box-shadow:inset 0 0 0 2px #ffffff47}.die{width:74px;height:74px;position:relative;transform-style:preserve-3d;transform:rotateX(-14deg) rotateY(16deg)}.die+.die{transform:rotateX(-14deg) rotateY(-16deg)}.die div{position:absolute;inset:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 12px #c9b6a6;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:10px;backface-visibility:hidden}.die u{width:13px;height:13px;border-radius:50%;background:var(--red);place-self:center}
@container (max-width:759px) and (max-height:430px){.die{scale:.84}.dice{gap:24px}}@container (min-width:760px) and (min-height:431px){.dice{gap:80px;height:min(100%,280px);width:640px}.die{scale:1.4}}
/* roulette: on a phone the wheel waits small in the corner and grows over the grid while it spins */
.t-roulette{grid-template:var(--th) 26px minmax(0,1fr)/minmax(0,1fr);grid-template-areas:'top' 'trail' 'spots'}.t-roulette .hdl{visibility:hidden}.t-roulette .play{position:absolute;inset:0;z-index:5;pointer-events:none}
.wh{position:absolute;--D:min(88cqw,86cqh);width:var(--D);aspect-ratio:1;left:calc(50% - var(--D)/2);top:calc(50% - var(--D)/2);transform:translate(calc(36px - 50cqw),calc(38px - 50cqh)) scale(.17);transition:transform .42s cubic-bezier(.3,.9,.3,1)}.spinning .wh{transform:none}.wh svg{display:block;width:100%;height:100%}.wh .ball{position:absolute;inset:0}.wh .ball i{position:absolute;left:50%;top:0;width:6.500%;aspect-ratio:1;margin-left:-3.250%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#cfd3da);box-shadow:0 2px 3px #0009}
.t-roulette .spots{grid-template-columns:repeat(18,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:4px;transition:opacity .3s}.spinning .spots{opacity:.25}
.t-roulette .spot{order:0;border-radius:9px;padding:0;align-items:center;grid-column:span 3;font-size:16px;background:var(--b,#0003);box-shadow:inset 0 0 0 1.500px #ffffff70}.t-roulette .spot.z{grid-column:1/-1}.t-roulette .spot.dz{grid-column:span 6}.t-roulette .spot.cl{display:none}.t-roulette .spot.won{background:var(--gold)}
.t-roulette .spot .at{position:absolute;inset:-7px -3px auto auto;z-index:2;width:25px;height:25px;--cs:25px;box-shadow:none}
@container (max-width:759px) and (max-height:430px){.t-roulette .spot{grid-column:span 2;font-size:15px}.t-roulette .spot.z{grid-column:span 3;order:1}.t-roulette .spot.dz{grid-column:span 5;order:1}.t-roulette .spot.ev{grid-column:span 3;order:2;font-size:14px}.wh{transform:translate(calc(31px - 50cqw),calc(30px - 50cqh)) scale(.15)}.spinning .wh{transform:none}}
@container (min-aspect-ratio:13/10){.t-roulette{grid-template:var(--th) minmax(0,1fr)/minmax(0,1fr) auto;grid-template-areas:'top trail' 'spots spots'}.t-roulette .spots{column-gap:3px}.wh{transform:translate(calc(36px - 50cqw),calc(32px - 50cqh)) scale(.19)}.spinning .wh{transform:none}
.t-roulette .spots{grid-template:repeat(3,minmax(0,1.150fr)) repeat(2,minmax(0,1fr))/minmax(0,1.200fr) repeat(12,minmax(0,1fr)) minmax(0,1.300fr)}.t-roulette .spot,.t-roulette .spot.ev,.t-roulette .spot.dz,.t-roulette .spot.z{grid-column:var(--gc);grid-row:var(--gr);order:0}.t-roulette .spot.cl{display:flex;font-size:13px}}
@container (min-width:860px) and (min-height:380px){.t-roulette{grid-template:56px minmax(0,1fr)/min(35cqw,78cqh) minmax(0,1fr) auto;grid-template-areas:'play top trail' 'play spots spots';column-gap:26px}.t-roulette .hdl{visibility:visible}.t-roulette .play{position:relative;inset:auto;grid-area:play}.wh,.spinning .wh{--D:min(35cqw,78cqh);transform:none}.spinning .spots{opacity:1}.t-roulette .trail{max-width:26cqw}.t-roulette .spots{gap:6px;max-height:430px;align-self:center;height:100%}.t-roulette .spot{font-size:21px}.t-roulette .spot.ev,.t-roulette .spot.dz{font-size:18px}.t-roulette .spot.cl{font-size:15px}.t-roulette .spot .at{width:32px;height:32px;--cs:32px}}
@media(max-width:560px) and (max-height:700px){.hs{padding:8px}.hsf .tray button{width:46px;height:46px}.hsf .acts button{min-height:48px}.hsf .status{margin-bottom:4px}}
@media(max-height:500px) and (min-width:560px){.hs{padding:6px}.hsf .tray{gap:6px;margin-bottom:7px}.hsf .tray button{width:46px;height:46px}.hsf .status{font-size:14px;margin-bottom:5px}}
@media(min-width:1000px) and (min-height:541px){.hsf{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.150fr);align-items:center;gap:26px;padding:13px 26px 16px}.hsf .status{text-align:left;font-size:17px;margin:0}.hsf .tray{margin:0;gap:11px}.hsf .tray button{width:58px;height:58px}.hsf .acts{grid-column:3;width:100%;max-width:none;margin:0}.hsf .acts button{min-height:58px}}`;document.head.append(css);
const dieHTML=`<div class="die">${[[[2,2]],[[1,1],[3,3]],[[1,1],[2,2],[3,3]],[[1,1],[1,3],[3,1],[3,3]],[[1,1],[1,3],[2,2],[3,1],[3,3]],[[1,1],[1,3],[2,1],[2,3],[3,1],[3,3]]].map((p,i)=>`<div style="transform:${['','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'][i]} translateZ(37px)">${p.map(([r,c])=>`<u style="grid-area:${r}/${c}"></u>`).join('')}</div>`).join('')}</div>`;
const FACE=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]];

function house(o){
  const id=o.id,spotHTML=([k,t,d,sp=1,sl=1,ord=0])=>o.passive===k?`<div class="spot" data-s="${k}"><span>${t}<small>${d}</small></span><span class="at"></span></div>`:`<button class="spot" data-s="${k}" style="--sp:${sp};--sl:${sl};--o:${ord}"><span>${t}<small>${d}</small></span><span class="at"></span></button>`;
  const V=K.mount(id,`<main class="hs"><div class="felt" style="--felt:radial-gradient(ellipse at 50% 35%,${o.bg[0]},${o.bg[1]})">${K.rgl()}<div class="tb t-${id}${o.trail?'':' nt'}${o.spots.length===1&&!o.trail?' one':''}" style="--cp:${o.cp||o.spots.length};--cl:${o.cl||o.spots.length};--rp:${o.rows||1};--rl:1"><div class="top"><button class="hdl"></button><div class="tx" role="status" aria-live="polite"><b></b><span></span></div><div class="net" role="status"></div></div>${o.trail?'<div class="trail" role="img" aria-label="No results yet"></div>':''}<div class="play">${o.html}</div><div class="spots">${o.spotHTML||o.spots.map(spotHTML).join('')}</div></div></div></main>
  <footer class="hsf"><p class="status"></p><div class="tray">${CHIPS.map(([v,c])=>`<button data-c="${v}" style="background:${c}" aria-label="Chip ${v}">${v>=1000?v/1000+'k':v}</button>`).join('')}</div><div class="acts base"><button data-a="clear">Clear</button><button data-a="dbl">Double</button><button data-a="go" class="gold"><b></b><span></span></button></div><div class="acts pick" hidden></div></footer>`);
  const q=s=>V.querySelector(s),spots=[...V.querySelectorAll('.spot')],name=k=>q(`.spot[data-s="${k}"]`),GONE={},S=()=>K.S;
  spots.forEach(e=>e.dataset.t=e.textContent.replace(/\s+/g,' ').trim());
  // B: bets for the next round. last: the bets of the round before. shown: what lies on the cloth while a result is up
  let B={},last={},shown=null,chip=100,phase='bet',st='',used=false,trail=[],rid=0,live=0;K.stake(()=>live);
  const total=b=>Object.values(b).reduce((x,y)=>x+y,0),need=b=>total(b)+(o.reserve?.(b)||0),fits=(b=B)=>need(b)<=S().chips,ready=b=>total(b)>0&&fits(b)&&(!o.need||b[o.need]>0),again=()=>used&&!total(B)&&ready(last);
  const msg=(a,b='')=>{const e=q('.tx b');if(e.textContent!==a)FX.pop(e);e.textContent=a;q('.tx span').textContent=b},net=n=>{const e=q('.net');e.textContent=n==null?'':n?(n>0?'+':'-')+fmt(Math.abs(n)):'Even';e.className='net'+(n>0?' up':'');if(n)FX.pop(e)};
  const ctx={q,msg,put:0,still:()=>K.still,get bets(){return B},left:()=>S().chips,
    async hold(ms){const r=rid;await sleep(ms);await K.active(id);if(r!==rid)throw GONE},wait:ms=>ctx.hold(K.still?ms*.5:ms*K.SP[S().speed]),
    async card(box,c,up=true){snd.card();const d=q('.hdl');if(!K.still)d.animate([{transform:'none'},{transform:'translateY(3px) rotate(-5deg)'},{transform:'none'}],{duration:220});const e=K.newCard(typeof box==='string'?q(box):box,c,up,d);await ctx.wait(330);return e},
    flip(e){snd.card();e.classList.add('up');FX.stars(e,5,30)},
    extra(k,x){if(S().chips<x)return false;S().chips-=x;ctx.put+=x;live=ctx.put;shown={...B,[k]:x};K.save();snd.chip();render();return true},
    choose(list,text=''){st=text;return new Promise(done=>{const p=q('.pick');p.innerHTML=list.map(([k,t,d,c,off])=>`<button data-k="${k}" class="${c||''}" ${off?'disabled':''}>${t}<span>${d||''}</span></button>`).join('');p.querySelectorAll('button').forEach(b=>b.onclick=()=>{p.innerHTML='';p.hidden=true;st='';render();done(b.dataset.k)});p.hidden=false;snd.turn();render()})}};
  function render(){
    const bet=phase==='bet',t=total(B),re=again(),pick=!q('.pick').hidden,on=shown||B,go=q('[data-a=go]');if(K.view===id)K.info(o.info||'');
    spots.forEach(e=>{const v=whole(on[e.dataset.s]||0),at=e.querySelector('.at'),i=at.firstChild;if(e.tagName==='BUTTON'){e.disabled=!bet;e.setAttribute('aria-label',e.dataset.t+(v?(shown&&bet?', paid ':', bet ')+v:''))}if(!v)i?.remove();else if(i?.dataset.v!==String(v)){at.innerHTML=chipHTML(v);FX.pop(at.firstChild)}});
    q('.base').hidden=pick;q('.tray').classList.toggle('off',!bet);V.querySelectorAll('[data-c]').forEach(b=>{b.disabled=!bet;b.setAttribute('aria-pressed',+b.dataset.c===chip)});
    const c=q('[data-a=clear]'),old=!t&&ready(last);c.textContent=old?'Rebet':'Clear';c.disabled=!bet||!t&&!old;const two=double(t?B:last);q('[data-a=dbl]').disabled=!bet||!total(two)||!fits(two)||!t&&!old;
    go.disabled=!bet||!(re||ready(B));go.firstChild.textContent=(o.go||'Deal')+(re?' again':'');go.lastChild.textContent=t||re?fmt(re?total(last):t):'';
    q('.status').textContent=`${fmt(S().chips)} chips. ${!bet?st:S().chips<10?'Open Setup for a free refill.':t>S().chips?'Your bets are more than you have. Clear some.':t&&!fits()?o.short:t&&o.need&&!B[o.need]?o.missing:t||re?'':'Pick a chip, then tap where to bet.'}`;
    o.paint?.(ctx,t?B:last);
  }
  const double=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v*2]));
  const tidy=()=>{if(!used)return;used=false;shown=null;spots.forEach(e=>e.classList.remove('won','lost'));net();o.clear(ctx);msg(o.start)};
  const no=t=>{q('.status').textContent=t;FX.shake(q('.tray'))};
  spots.forEach(e=>{if(e.tagName==='BUTTON')e.onclick=()=>{if(phase!=='bet')return;const k=e.dataset.s,b={...B,[k]:(B[k]||0)+chip};if(!fits(b))return no(total(b)>S().chips?'Not enough chips for that.':o.short);tidy();B=b;snd.chip();render()}});
  V.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{chip=+b.dataset.c;snd.chip();render()});
  q('[data-a=clear]').onclick=()=>{if(phase!=='bet')return;const back=!total(B);tidy();if(back){if(ready(last))B={...last};snd.chip()}else{last=B;B={};snd.pack()}render()};
  q('[data-a=dbl]').onclick=()=>{if(phase!=='bet')return;const b=double(total(B)?B:last);if(!fits(b))return;tidy();B=b;snd.chip();render()};
  q('[data-a=go]').onclick=async()=>{
    if(phase!=='bet')return;const b=again()?{...last}:B;if(!ready(b))return;tidy();B=b;used=true;phase='play';const my=rid;S().chips-=total(B);ctx.put=live=total(B);K.save();msg(o.busy||'No more bets');render();
    let g;try{g=await o.play(ctx)}catch(e){if(e===GONE)return;throw e}if(my!==rid)return;
    const ret={};let got=0;for(const k in g.ret)got+=ret[k]=whole(g.ret[k]);
    K.daily?.beforeScore();S().chips+=got;live=0;const won=got-ctx.put,s=S().hg[id]??={};s.n=(s.n||0)+1;if(won>0)s.w=(s.w||0)+1;s.net=(s.net||0)+won;s.big=Math.max(s.big||0,won);K.save();
    const laid=shown||B;last=B;B={};shown=ret;msg(g.msg,g.sub||'');net(won);
    spots.forEach(e=>{const k=e.dataset.s;if(g.hit?.includes(k)||ret[k]>(laid[k]||0))e.classList.add('won');else if(laid[k]&&!ret[k]){e.classList.add('lost');take(e)}});
    const from=Object.keys(ret).filter(k=>ret[k]>(laid[k]||0)).map(name).filter(Boolean);
    if(won>ctx.put*1.5){snd.win();FX.win(won,ctx.put/2,q('.play'))}else if(won>0){snd.win();from.forEach(e=>{FX.burst(e,16);FX.stars(e,4,40)})}else if(won<0)snd.lose();
    K.over(id,won?won>0:null);
    if(g.tag&&o.trail){trail.unshift(g.tag);trail.length=Math.min(trail.length,24);const e=q('.trail');e.innerHTML=trail.map(([t,c])=>`<span style="background:${c}">${t}</span>`).join('');e.setAttribute('aria-label','Last results, newest first: '+trail.map(t=>t[2]||t[0]).join(', '));FX.pop(e.firstChild)}
    phase='bet';if(!ready(last))last={};render();
  };
  const take=e=>{ // a losing chip slides over to the dealer
    const i=e.querySelector('.cch');if(!i||K.still)return;const a=i.getBoundingClientRect(),b=q('.hdl').getBoundingClientRect(),f=i.cloneNode(true),h=q('.felt').getBoundingClientRect();f.style.cssText+=`;position:absolute;z-index:6;left:${a.left-h.left-8}px;top:${a.top-h.top-8}px;width:${a.width}px`;q('.felt').append(f);f.animate([{transform:'none',opacity:1},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px) scale(.7)`,opacity:0}],{duration:430,easing:'cubic-bezier(.5,0,.8,.6)'}).finished.catch(()=>{}).then(()=>f.remove())};
  q('.hdl').onclick=()=>K.dealer?.edit();
  q('.felt').addEventListener('pointerdown',e=>{if(phase==='play'&&e.isPrimary&&!e.button&&!e.target.closest('button'))K.hurry()}); // a tap on the cloth skips ahead one beat
  addEventListener('keydown',e=>{ // while a choice is open, its first letter picks it, and numbers hold cards
    if(K.view!==id||q('.pick').hidden||e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('dialog[open],#tray'))return;const k=e.key.toLowerCase(),b=[...q('.pick').children].find(b=>b.textContent[0].toLowerCase()===k)||+k>0&&V.querySelectorAll('.vpc button')[k-1];if(b&&!b.disabled){e.preventDefault();b.click()}});
  o.clear(ctx);msg(o.start);
  K.games[id]={title:o.title,
    show(){if(phase==='bet'){if(!fits())B={};if(!ready(last))last={};if(!total(B)&&!used&&!total(last)){const b={[o.def||o.spots[0][0]]:100};if(fits(b))B=b}}render()},
    reset(){rid++;live=0;phase='bet';st='';B={};last={};trail=[];const t=q('.trail');if(t){t.innerHTML='';t.setAttribute('aria-label','No results yet')}const p=q('.pick');p.innerHTML='';p.hidden=true;used=true;tidy();render()},
    keys:{n:`#v-${id} [data-a=go]`,c:`#v-${id} [data-a=clear]`},
    setup(){const b=K.dlg(o.title,`${K.wallet()}<form>${K.speeds()}</form>`);K.wire(b,K.games[id].setup);b.querySelector('form').onchange=e=>{S().speed=e.target.value;K.save()}},
    stats(){const s=S().hg[id]||{};K.dlg(o.title+' stats',K.grid([['Rounds played',fmt(s.n||0)],['Rounds won',fmt(s.w||0)],['Win rate',(s.n?Math.round((s.w||0)/s.n*100):0)+'%'],['Best round',fmt(s.big||0)],['Net chips',(s.net<0?'-':'')+fmt(Math.abs(s.net||0))]]))},
    rules(){K.dlg(o.title,`<ul>${o.rules.map(x=>`<li>${x}</li>`).join('')}</ul><h3>The odds</h3><p>${o.edge}</p><h3>Bets</h3><p>Pick a chip, then tap a spot. After a round, ${(o.go||'Deal').toLowerCase()} again plays the same bets, and Rebet puts them back so you can change them.</p><h3>Keyboard</h3><p>N ${(o.go||'Deal').toLowerCase()}, C clear or rebet.${o.keys?' '+o.keys:''}</p>`)}};
}
const pl=n=>'<i class="cpl"></i>'.repeat(n),side=(k,t,n)=>`<div class="side" data-x="${k}"><div class="lb">${t}<small></small></div><div class="cs">${pl(n)}</div></div>`,box=k=>`[data-x=${k}] .cpl:empty`;
const wipe=c=>c.q('.play').querySelectorAll('.side').forEach(e=>{e.classList.remove('on');e.querySelectorAll('.card').forEach(x=>x.remove());e.querySelector('small').textContent=''}),sm=(c,k,t)=>c.q(`[data-x=${k}] small`).textContent=t,lit=(c,k)=>{const e=c.q(`[data-x=${k}]`);e.classList.add('on');FX.ring(e,160)};
const RD='#c4122f',BU='#2348a8',GN='#14863f',AM='#a86400',BK='#1d1a1a';

house({id:'andar-bahar',title:'Andar Bahar',bg:['#cf5418','#9c330a'],start:'Andar or Bahar?',info:'Andar pays 0.9 to 1',busy:'Dealing',trail:true,html:side('joker','Joker',1)+['Andar','Bahar'].map(t=>side(t.toLowerCase(),t,1).replace('"side"','"side lane"')).join(''),
  spots:[['andar','Andar','0.9 to 1'],['bahar','Bahar','1 to 1']],clear:wipe,
  rules:['One card, the joker, is turned up.','Cards are then dealt one at a time to Andar (inside) and Bahar (outside), starting with Andar.','The side that gets the first card of the same rank as the joker wins.'],
  edge:'Andar gets the first card, so it wins about 51.5% of the time. That is why it pays 0.9 to 1 and Bahar pays 1 to 1. Over time the house keeps about 2.2% of Andar bets and 3% of Bahar bets.',
  async play(c){const d=K.shuffle(),j=d.pop();await c.card(box('joker'),j);await c.wait(400);let n=0,x,k;
    do{k=n%2?'bahar':'andar';x=d.pop();const b=c.q(`[data-x=${k}] .cs`),m=b.children.length;snd.card();const e=K.newCard(b,x,true,c.q('.hdl')),w=e.offsetWidth;b.style.setProperty('--st',Math.min(w*.62,(b.clientWidth-w)/Math.max(1,m-1))+'px');n++;sm(c,k,m);await c.wait(n>14?130:260)}while(x.r!==j.r);
    lit(c,k);const A=c.bets;return{ret:{andar:k==='andar'&&A.andar?A.andar*19/10:0,bahar:k==='bahar'&&A.bahar?A.bahar*2:0},hit:[k],msg:`${k==='andar'?'Andar':'Bahar'} wins`,sub:`Matched on card ${n}.`,tag:k==='andar'?['A',RD,'Andar']:['B',BU,'Bahar']}}});

house({id:'dragon-tiger',title:'Dragon Tiger',bg:['#a81a36','#6d0a1f'],start:'Dragon or Tiger?',info:'One card each, aces low',trail:true,html:side('dragon','Dragon',1)+side('tiger','Tiger',1),cp:2,rows:2,
  spots:[['dragon','Dragon','1 to 1',1,1,1],['tiger','Tiger','1 to 1',1,1,4],['tie','Tie','11 to 1',1,1,2],['suited','Suited tie','50 to 1',1,1,3]],clear:wipe,
  rules:['One card goes to Dragon and one to Tiger. The higher card wins. Aces are low, kings are high and suits don\'t matter.','If both cards have the same rank, Dragon and Tiger bets lose half.','A tie pays 11 to 1. A tie in the same suit pays 50 to 1.','Cards come from eight decks, shuffled every round.'],
  edge:'Over time the house keeps about 3.7% of Dragon and Tiger bets, 10% of Tie bets and 14% of Suited tie bets.',
  async play(c){const d=shoe(8,K.shuffle),a=d.pop(),b=d.pop(),x=await c.card(box('dragon'),a,false),y=await c.card(box('tiger'),b,false);await c.wait(450);c.flip(x);await c.wait(700);c.flip(y);await c.wait(650);
    const w=lo(a)>lo(b)?'dragon':lo(b)>lo(a)?'tiger':'tie';if(w!=='tie')lit(c,w);return{ret:payDT(c.bets,a,b),hit:w==='tie'&&a.s===b.s?['tie','suited']:[w],msg:w==='tie'?'It\'s a tie':(w==='dragon'?'Dragon':'Tiger')+' wins',sub:w==='tie'&&(c.bets.dragon||c.bets.tiger)?'Dragon and Tiger lose half.':'',tag:w==='tie'?['Tie',GN]:w==='dragon'?['D',RD,'Dragon']:['T',AM,'Tiger']}}});

house({id:'baccarat',title:'Baccarat',bg:['#8d1448','#560726'],start:'Player, banker or tie?',info:'Banker winning on 6 pays half',trail:true,html:side('player','Player',3)+side('banker','Banker',3),cp:6,cl:5,rows:2,
  spots:[['player','Player','1 to 1',2,1,2],['tie','Tie','8 to 1',2,1,3],['banker','Banker','1 to 1',2,1,4],['pp','Player pair','11 to 1',3,1,1],['bp','Banker pair','11 to 1',3,1,5]],clear:wipe,
  rules:['Closest to 9 wins. Tens and face cards are worth 0, aces 1, and only the last digit of the total counts.','Both sides get two cards. An 8 or 9 ends the round at once.','Otherwise the player side draws a third card on 0 to 5, and the banker side draws by the fixed casino table.','Player and banker pay 1 to 1, but a banker win with a total of 6 pays half. On a tie those bets come back.','A pair bet wins if the first two cards on that side have the same rank. Cards come from eight decks, shuffled every round.'],
  edge:'Over time the house keeps about 1.2% of Player bets, 1.5% of Banker bets, 14% of Tie bets and 10% of pair bets.',
  async play(c){const g=baccarat(shoe(8,K.shuffle)),e=[];for(const[k,x]of[['player',g.p[0]],['banker',g.b[0]],['player',g.p[1]],['banker',g.b[1]]])e.push(await c.card(box(k),x,false));await c.wait(300);
    c.flip(e[0]);await c.wait(260);c.flip(e[2]);sm(c,'player',bt(g.p.slice(0,2)));await c.wait(650);c.flip(e[1]);await c.wait(260);c.flip(e[3]);sm(c,'banker',bt(g.b.slice(0,2)));await c.wait(700);
    if(g.p[2]){await c.card(box('player'),g.p[2]);sm(c,'player',g.a);await c.wait(500)}if(g.b[2]){await c.card(box('banker'),g.b[2]);sm(c,'banker',g.c);await c.wait(500)}
    if(g.w!=='tie')lit(c,g.w);const hit=[g.w];if(g.pp)hit.push('pp');if(g.bp)hit.push('bp');return{ret:payBac(c.bets,g),hit,msg:g.w==='tie'?`Tie at ${g.a}`:`${g.w==='player'?'Player':'Banker'} wins`,sub:g.w==='tie'?'Player and Banker bets come back.':`${Math.max(g.a,g.c)} to ${Math.min(g.a,g.c)}.${g.w==='banker'&&g.c===6&&c.bets.banker?' A win on 6 pays half.':''}`,tag:g.w==='tie'?['Tie',GN]:g.w==='player'?['P',BU,'Player']:['B',RD,'Banker']}}});

house({id:'seven',title:'7 up 7 down',bg:['#0d7a69','#075548'],start:'Under, over or exactly 7?',info:'Two dice',go:'Roll',busy:'Rolling',trail:true,html:`<div class="dice">${dieHTML}${dieHTML}</div>`,cp:3,cl:4,rows:2,
  spots:[['down','2 to 6','1 to 1'],['seven','Lucky 7','4 to 1'],['up','8 to 12','1 to 1'],['dbl','Any double','4 to 1',3]],clear(){},
  rules:['Two dice are rolled and their total decides the round.','2 to 6 is 7 down and 8 to 12 is 7 up. Both pay 1 to 1.','Lucky 7 wins on exactly 7 and pays 4 to 1.','Any double wins when both dice match and pays 4 to 1.'],
  edge:'The house keeps about 16.7% of every bet here, far more than at the other tables.',
  async play(c){const v=[rnd(6)+1,rnd(6)+1],an=[];[...c.q('.dice').children].forEach((e,i)=>{const[x,y]=FACE[v[i]-1],z=`rotateX(${x-14}deg) rotateY(${y+(i?-16:16)}deg)`;e.style.transform=z;if(!K.still)an.push(e.animate([{transform:`translate3d(${i?220:-220}px,-190px,0) rotateX(${x-900-i*180}deg) rotateY(${y+760}deg) rotateZ(300deg)`},{transform:`translate3d(0,0,0) rotateX(${x-300}deg) rotateY(${y+200}deg) rotateZ(60deg)`,offset:.5},{transform:`translate3d(0,-46px,0) rotateX(${x-110}deg) rotateY(${y+80}deg) rotateZ(18deg)`,offset:.7},{transform:z}],{duration:(1150+i*160)*Math.max(.55,K.SP[K.S.speed]),easing:'cubic-bezier(.2,.7,.4,1)'}))});
    [0,180,330,520,760].forEach(t=>setTimeout(()=>K.view==='seven'&&K.tone(180+Math.random()*120,.05,0,'square',.05),t*K.SP[K.S.speed]));await c.hold(K.still?200:1450*Math.max(.55,K.SP[K.S.speed]));an.forEach(a=>a.finish());FX.ring(c.q('.dice'),130);const t=v[0]+v[1],w=t<7?'down':t>7?'up':'seven',A=c.bets,d=v[0]===v[1],ret={};
    for(const k in A)ret[k]=k===w?A[k]*(k==='seven'?5:2):k==='dbl'&&d?A[k]*5:0;return{ret,hit:d?[w,'dbl']:[w],msg:t===7?'Lucky 7':`${t}, ${w==='down'?'under':'over'} 7`,sub:`${v[0]} and ${v[1]}${d?', a double':''}.`,tag:[t,t<7?BU:t>7?RD:AM]}}});

const seg=360/37,wheel=`<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="#5b2413"/><circle r="93" fill="#ffb52e"/><circle r="90" fill="#3a1509"/><g class="spin">${WHEEL.map((n,i)=>{const a=(seg/2)*Math.PI/180,x=Math.sin(a)*78,y=-Math.cos(a)*78;return`<g transform="rotate(${i*seg})"><path d="M0 0L${-x} ${y}A78 78 0 0 1 ${x} ${y}z" fill="${!n?'#14863f':RED.has(n)?'#c4122f':'#1d1a1a'}" stroke="#ffd98e" stroke-width=".7"/><text y="-66" text-anchor="middle" font-size="8.500" font-weight="800" fill="#fff" font-family="Mukta,sans-serif">${n}</text></g>`}).join('')}<circle r="44" fill="#6e2f18" stroke="#ffb52e" stroke-width="2"/><circle r="20" fill="#ffb52e"/><path d="M0-38V38M-38 0H38" stroke="#ffb52e" stroke-width="6" stroke-linecap="round"/><circle r="9" fill="#5b2413"/></g></svg><div class="ball"><i></i></div>`;
let wa=0,ba=0;
const cell=(k,t,cl,b,gc,gr)=>`<button class="spot ${cl}" data-s="${k}" style="${b?`--b:${b};`:''}--gc:${gc};--gr:${gr}"><span>${t}</span><span class="at"></span></button>`;
house({id:'roulette',title:'Roulette',bg:['#187044','#0a4526'],start:'Place your bets',info:'Single zero wheel',go:'Spin',trail:true,html:`<div class="wh">${wheel}</div>`,def:'red',
  spots:[['red','Red','']],spotHTML:cell('n0','0','z',GN,1,'1/4')+Array.from({length:36},(_,i)=>cell('n'+(i+1),i+1,'',RED.has(i+1)?RD:BK,2+(i/3|0),3-i%3)).join('')+['c3','c2','c1'].map((k,i)=>cell(k,'2 to 1','cl','',14,i+1)).join('')+[['d1','1 to 12'],['d2','13 to 24'],['d3','25 to 36']].map(([k,t],i)=>cell(k,t,'dz','',`${2+i*4}/span 4`,4)).join('')+[['low','1-18'],['even','Even'],['red','Red',RD],['black','Black',BK],['odd','Odd'],['high','19-36']].map(([k,t,b],i)=>cell(k,t,'ev',b,`${2+i*2}/span 2`,5)).join(''),
  clear(c){c.q('.tb').classList.remove('spinning')},rules:['Bet on a single number, or on a group of numbers, then spin.','A single number pays 35 to 1. Each dozen pays 2 to 1. Red, black, odd, even, 1 to 18 and 19 to 36 pay 1 to 1.','On a wide screen you can also bet on a whole row of the grid, which pays 2 to 1.','The wheel has one zero. When the ball lands there, every group bet loses.','You can cover as many spots as you like in one spin.'],
  edge:'The one zero gives the house about 2.7% of every bet over time, whichever spot you choose.',
  async play(c){const n=rnd(37),i=WHEEL.indexOf(n),g=c.q('.spin'),b=c.q('.ball'),dot=c.q('.ball i'),tb=c.q('.tb'),w0=wa,b0=ba,an=[];wa=w0+360*3+rnd(360);const want=((wa+i*seg)%360+360)%360;ba=b0-360*7;ba+=want-((ba%360)+360)%360;
    const T=K.still?0:4600*Math.max(.55,K.SP[K.S.speed]),e='cubic-bezier(.12,.55,.25,1)';tb.classList.add('spinning');g.style.transform=`rotate(${wa}deg)`;b.style.transform=`rotate(${ba}deg)`;dot.style.top='19%';
    try{if(T){an.push(g.animate([{transform:`rotate(${w0}deg)`},{transform:`rotate(${wa}deg)`}],{duration:T,easing:e}),b.animate([{transform:`rotate(${b0}deg)`},{transform:`rotate(${ba}deg)`}],{duration:T,easing:e}),dot.animate([{top:'4%'},{top:'4%',offset:.55},{top:'17%',offset:.7},{top:'10%',offset:.76},{top:'20%',offset:.85},{top:'15%',offset:.9},{top:'19%'}],{duration:T}));
      let t=0,k=0;while(t<T*.93){setTimeout(()=>K.view==='roulette'&&an[0].playState==='running'&&K.tone(900+Math.random()*300,.025,0,'square',.025),t);t+=45+k*k*.9;k++}}
    await c.hold(T+60);an.forEach(a=>a.finish());FX.ring(dot,90);c.msg(`${n}${n?RED.has(n)?' red':' black':''}`);await c.hold(K.still?250:800)}finally{tb.classList.remove('spinning')}
    const ret={};for(const k in c.bets)ret[k]=c.bets[k]*payRou(k,n);const hit=['n'+n,...['red','black','even','odd','low','high','d1','d2','d3','c1','c2','c3'].filter(k=>payRou(k,n))];return{ret,hit,msg:`${n}${n?RED.has(n)?' red':' black':''}`,sub:n?`${n%2?'Odd':'Even'}, ${n<19?'1 to 18':'19 to 36'}.`:'Only a bet on 0 wins.',tag:[n,!n?GN:RED.has(n)?RD:BK]}}});

house({id:'three-card',title:'Three card poker',bg:['#6040ab','#3c1f7a'],start:'Ante up',info:'Dealer needs queen high',busy:'Dealing',html:side('dealer','Dealer',3)+side('you','You',3),need:'ante',reserve:b=>b.ante||0,short:'Keep enough chips for the play bet. It costs one more ante.',missing:'Bet the ante to get cards.',passive:'play',
  spots:[['ante','Ante','1 to 1'],['play','Play','1 to 1'],['pair','Pair plus','up to 40 to 1']],clear:wipe,keys:'P play, F fold.',
  rules:['Bet the ante and get three cards. Then play, which costs one more ante, or fold and lose it.','The dealer needs queen high or better. If not, the ante pays 1 to 1 and your play bet comes back.','If the dealer qualifies, the better hand wins 1 to 1 on both bets. Equal hands get both back.','With three cards a straight beats a flush. Order: straight flush, three of a kind, straight, flush, pair, high card.','Ante bonus when you play: straight 1 to 1, three of a kind 4 to 1, straight flush 5 to 1. It is paid even if the dealer wins.','Pair plus looks only at your cards: pair 1, flush 4, straight 6, three of a kind 30, straight flush 40 to 1.'],
  edge:'If you play queen, six, four and better, the house keeps about 3.4% of the ante over time. It keeps about 2.3% of pair plus bets.',
  async play(c){const d=K.shuffle(),me=[],dl=[];for(let i=0;i<3;i++){me.push(d.pop());dl.push(d.pop())}const e=[];for(let i=0;i<3;i++){await c.card(box('you'),me[i]);e.push(await c.card(box('dealer'),dl[i],false))}sm(c,'you',N3[ev3(me)>>12]);const A=c.bets.ante,x=ev3(me);c.msg('Play or fold?');
    let k;do k=await c.choose([['fold','Fold','lose the ante'],['play','Play',fmt(A),'gold',c.left()<A]],c.left()<A?'Not enough chips to play on.':x>=12*256+6*16+4?'Good enough to play.':'Below Q, 6, 4. Better to fold.');while(k==='play'&&!c.extra('play',A)); // the chips may have gone elsewhere since the buttons were drawn
    await c.wait(200);for(const y of e){c.flip(y);await c.wait(280)}sm(c,'dealer',N3[ev3(dl)>>12]);await c.wait(500);const y=ev3(dl),q=y>=12*256;
    if(k==='play'&&(x!==y||!q))lit(c,!q||x>y?'you':'dealer');return{ret:pay3(c.bets,me,dl,k==='play'),msg:k==='fold'?'You folded':!q||x>y?'You win':x===y?'Equal hands':'Dealer wins',sub:k==='fold'?'':!q?'The dealer needs a queen.':x>>12>2&&AB[x>>12]?`${N3[x>>12]} pays a bonus on the ante.`:''}}});

const VT=[['Royal flush',800],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]];
house({id:'video-poker',title:'Video poker',bg:['#2359ad','#12377f'],start:'Jacks or better',info:'One draw, jacks or better',busy:'Dealing',html:`<div class="ptab">${VT.map(([n])=>`<span data-p="${n}">${n}<b></b></span>`).join('')}</div><div class="vpc">${`<button aria-pressed="false" disabled>${pl(1)}<em></em></button>`.repeat(5)}</div>`,
  spots:[['bet','Your bet','a royal flush pays 800 times this']],keys:'1 to 5 hold a card, D draw.',
  paint(c,b){c.q('.ptab').querySelectorAll('b').forEach((e,i)=>e.textContent=fmt(VT[i][1]*(b.bet||1)))},
  clear(c){c.q('.vpc').querySelectorAll('button').forEach(b=>{b.querySelector('.card')?.remove();b.querySelector('em').textContent='';b.setAttribute('aria-pressed',false)});c.q('.ptab').querySelectorAll('.on').forEach(e=>e.classList.remove('on'))},
  rules:['You get five cards. Tap the ones you want to keep, then draw to replace the rest once.','A pair of jacks or better gets your bet back. Better hands pay more, up to 800 times the bet for a royal flush.','The number beside each hand is what you get back for the bet on the table.'],
  edge:'Played perfectly, this pay table gives back about 99.5% of what is bet. Most people hold a few wrong cards and get a little less.',
  async play(c){const d=K.shuffle(),h=d.splice(-5),bs=[...c.q('.vpc').children],at=i=>bs[i].querySelector('.cpl'),bet=c.bets.bet;for(let i=0;i<5;i++)await c.card(at(i),h[i]);const mark=()=>{const[n]=vp(h,K.ev);c.q('.ptab').querySelectorAll('span').forEach(e=>e.classList.toggle('on',e.dataset.p===n));return n};const first=mark();c.msg(first==='Nothing'?'Hold any cards?':first,'Tap the cards you want to keep.');
    bs.forEach(b=>{b.disabled=false;b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.querySelector('em').textContent=on?'Hold':'';snd.chip()}});
    await c.choose([['draw','Draw','replaces every card you don’t hold','gold']]);bs.forEach(b=>b.disabled=true);
    for(let i=0;i<5;i++)if(bs[i].getAttribute('aria-pressed')!=='true'){h[i]=d.pop();at(i).querySelector('.card').remove();await c.card(at(i),h[i])}mark();await c.wait(350);const[n,p]=vp(h,K.ev);return{ret:{bet:bet*p},msg:n==='Nothing'?'No win':n,sub:p===1?'Your bet comes back.':p?`Pays ${p} times your bet.`:'You need jacks or better.'}}});

house({id:'hi-lo',title:'Hi-lo',bg:['#b81b5b','#7d0c3c'],start:'How high can you climb?',info:'Aces high, cash out any time',go:'Start',busy:'Dealing',html:side('was','Last card',1)+side('now','Now',1)+'<div class="ladder"><b>x1</b>your multiplier</div>',
  spots:[['bet','Your bet','grows with every right guess']],clear(c){wipe(c);c.q('.ladder b').textContent='x1'},keys:'H higher, L lower, S same, C cash out.',
  rules:['A card is turned up. Guess if the next one will be higher or lower.','Each right guess multiplies your bet. Riskier guesses multiply it more. A wrong guess loses everything.','An equal card counts as right, except on a 2 or an ace, where "same" is its own bet.','Aces are high. One shuffled deck per climb, and the odds count the cards that are left.','Cash out any time after your first right guess. The climb stops at 1,000 times your bet.'],
  edge:'Each guess pays its true odds less 3%, and never less than 1×. A long climb therefore gives the house a little more than a short one.',
  async play(c){const deck=K.shuffle(),bet=c.bets.bet;let x=1,n=0,cur=deck.pop();await c.card(box('now'),cur);const paid=(msg,sub)=>({ret:{bet:bet*x},msg,sub});for(;;){
      const left=deck.length,choices=odds(cur.r,deck),o=choices.map(([k,t,f],i)=>[k,t,`x${hlx(f,left)} (${(f/left*100).toFixed(1)}%)`,i?'pink':'white']);if(n)o.push(['cash','Cash out',fmt(whole(bet*x)),'gold']);
      c.msg('Higher or lower?',n?`${n} right so far.`:'');const k=await c.choose(o);if(k==='cash')return paid(`Cashed out at x${+x.toFixed(2)}`,`${n} right.`);
      const f=choices.find(y=>y[0]===k)[2],nx=deck.pop(),was=c.q('[data-x=was] .cpl'),old=c.q('[data-x=now] .card'),a=old.getBoundingClientRect();was.innerHTML='';was.append(old);if(!K.still){const b=old.getBoundingClientRect();old.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px)`},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'})}
      const e=await c.card(box('now'),nx,false);await c.wait(200);c.flip(e);await c.wait(520);
      if(!hlok(k,0,nx.r,cur.r)){FX.shake(c.q('[data-x=now]'),8);return{ret:{bet:0},msg:`${K.R(nx.r)} after ${K.R(cur.r)}`,sub:n?`Wrong after ${n} right.`:'Wrong on the first guess.'}}
      n++;x=Math.min(1000,x*hlx(f,left));const l=c.q('.ladder b');l.textContent='x'+(+x.toFixed(2));FX.pop(l);FX.stars(l,Math.min(12,n+3));K.tone(440*2**(Math.min(n,20)/12),.18);cur=nx;if(!deck.length)return paid('Deck cleared!');if(x>=1000)return paid('Top of the ladder!')}}});
})();

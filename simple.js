// Keeps things simple: one menu button, a short start screen, a tidy home page, small buzzes and tap to hurry
(()=>{
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],css=document.createElement('style');
css.textContent=`
#m-more{display:none}
#more{margin:calc(env(safe-area-inset-top,0px) + 62px) 10px auto auto;width:min(270px,calc(100vw - 20px));padding:7px;border-radius:18px}
#more button{display:flex;align-items:center;gap:13px;width:100%;min-height:50px;padding:0 13px;border-radius:12px;background:none;color:var(--ink);font-size:17px;font-weight:700;text-align:left}
#more button:hover,#more button:focus-visible{background:#fff}#more button:active{background:#f7d3e0}
#more svg{width:22px;height:22px;flex:none;color:var(--rani)}
#more[open]{animation:morein .16s cubic-bezier(.2,.9,.3,1)}@keyframes morein{from{opacity:0;transform:translateY(-10px) scale(.96)}}
#more{transform-origin:100% 0}#more::backdrop{background:#04262d66}
@media(max-width:760px){header #m-more:not([hidden]){display:flex}header #m-rules,header #m-stats,header #m-lobby,body:not([data-at=home]) header #m-sound{display:none!important}header h1{white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;font-size:21px!important;line-height:1.15!important}#hd{min-width:0}}
.quick fieldset,.quick .chk{display:none}
.qs{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:12px 8px 12px 14px;margin-bottom:16px;font-weight:700;font-size:16px;line-height:1.35}.qs span{flex:1}.qs small{display:block;font-weight:500;font-size:14px}
.qs button{flex:none;border-radius:10px;padding:0 15px;background:#fbe0ea;color:var(--rani2);font-weight:800}
form:not(.quick)>.qs{display:none}
#v-home{padding-top:clamp(34px,5vh,70px)}#v-home h2{margin-bottom:14px}
#app #v-home #h-motion[data-off="0"],#app #np-bar #np-random,#app #np-bar #vopen{display:none}body[data-at=home] header #m-more{display:flex}#v-home #h-any{display:inline-flex;align-items:center;justify-content:center;margin:0 4px;background:var(--deep);border-radius:22px;padding:0 15px;font-size:15px;min-height:44px}
#np-links span:not(.res) [aria-pressed]{display:none}#np-links span:not(.res) button{padding-inline:15px}
.tile:not(.hero):not(:hover) .art,.tile:not(.hero) .due{animation:none}
@media(max-width:640px){
#app #v-home #np-bar{display:grid;grid-template-columns:1fr 46px;gap:8px;margin:14px auto 10px}#app #np-bar input{grid-column:auto;min-height:46px}#app #np-bar #np-fav{font-size:0;padding:0;min-height:46px;border-radius:50%}#np-fav::before{content:"★";font-size:20px}
#np-links:has(span:not(.res)){display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;justify-content:flex-start;align-items:center;gap:8px;margin-bottom:8px;white-space:nowrap}#np-links span{flex:none}
#jump::-webkit-scrollbar,#np-links::-webkit-scrollbar{display:none}
#sec0+.tiles .tile[data-g=daily],#sec0+.tiles .tile[data-g=wheel]{grid-column:span 1;padding-top:34px}#sec0+.tiles .tile[data-g=daily]>b,#sec0+.tiles .tile[data-g=wheel]>b{font-size:22px}
#sec0+.tiles .tile.hero .due{right:auto;left:50%;translate:-50%;top:8px;white-space:nowrap}
#v-home h3{margin-block:20px 10px}
#app .tile[data-g=friends]{min-height:112px;display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-content:center;text-align:left;padding:10px 16px}.tile[data-g=friends] .art{grid-row:1/3;width:104px}#app .tile[data-g=friends] .art>svg{height:74px;width:104px}.tile[data-g=friends]>b{align-self:end;font-size:24px!important}
}
/* the hanging strings stop above the title on the home page */
body[data-at=home] #room .gar{clip-path:inset(0 -5% 49% -5%)}
/* a last game on its own fills the row instead of leaving a hole */
.tiles{display:flex;flex-wrap:wrap}.tile{flex:1 1 calc((100% - 48px)/4)}#app .tile.hero{flex-basis:calc((100% - 48px)/2 + 16px)}
#app .tile[data-g=daily],#app .tile[data-g=wheel]{flex-basis:calc((100% - 48px)/4)}#app .tile[data-g=daily]>b,#app .tile[data-g=wheel]>b{font-size:26px}
#app .tile[data-g=friends]{flex-basis:calc((100% - 48px)/2 + 16px)}#app .tile[data-g=fun]{flex-basis:100%}
@media(max-width:640px){.tiles{gap:12px}#app .tile{flex-basis:calc(50% - 6px)}#app .tile.hero,#app .tile[data-g=friends],#app .tile[data-g=fun]{flex-basis:100%}#app .tile[data-g=daily],#app .tile[data-g=wheel]{flex-basis:calc(50% - 6px)}}
@media(min-width:1100px){
#v-home{padding:30px clamp(20px,3vw,48px) 40px}#v-home>*{max-width:1340px}
#v-home h2{font-size:46px;margin-bottom:14px}#v-home h2 small{font-size:17px;margin-top:4px}
#jump{display:none}#v-home h3{font-size:24px;margin-block:20px 9px}
.tiles{gap:12px}.tile{flex-basis:calc((100% - 72px)/7);min-height:170px;padding:10px 8px 12px;gap:5px;font-size:14px}.tile .fan{--w:54px;padding:4px 0}.tile .art>svg{height:84px}.tile>b{font-size:22px}
#app .tile.hero:not([data-g=daily],[data-g=wheel],[data-g=friends],[data-g=fun]){flex-basis:calc((100% - 72px)/7*2 + 12px)}.tile.hero .fan{--w:68px}.tile.hero>b{font-size:36px}
#app .tile[data-g=friends]{flex-basis:calc(40% - 12px);min-height:150px}#app .tile[data-g=daily],#app .tile[data-g=wheel],#app .tile[data-g=fun]{flex-basis:calc(20% - 12px);min-height:150px}#app .tile[data-g=fun]>b{font-size:23px}
}`;document.head.append(css);

// ---- one menu instead of four buttons on a phone
const head=$('header'),more=document.createElement('button'),box=document.createElement('dialog');
more.id='m-more';more.setAttribute('aria-label','Menu');more.setAttribute('aria-haspopup','dialog');more.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="12" cy="19" r="2.3"/></svg>';head.append(more);
box.id='more';box.setAttribute('aria-label','Menu');$('#app').after(box);
const ic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
function item(icon,text,go){const b=document.createElement('button');b.innerHTML=icon+'<span></span>';b.lastChild.textContent=text;b.onclick=()=>{box.close();go()};box.append(b)}
function open(){
  box.replaceChildren();const v=K.view,own=(id,t)=>{const b=$(id);if(b&&!b.hidden)item(b.querySelector('svg').outerHTML,t,()=>b.click())};
  if(v!=='home'){own('#m-rules','How to play');own('#m-lobby','Settings');own('#m-stats','Stats');const on=K.fav?.(v);if(on!==undefined)item(ic(`<path ${on?'fill="currentColor"':''} d="M12 3l2.700 5.700 6.300.9-4.500 4.400 1 6.200-5.500-3-5.500 3 1-6.200L3 9.600l6.300-.9z"/>`),on?'Remove from favourites':'Add to favourites',()=>K.fav(v,true))}
  else{item(ic('<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>'),'Saved games',()=>K.show('saves'));item(ic('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500 18 18M18 6l-2.500 2.500M8.500 15.500 6 18"/>'),K.still?'Turn animations on':'Turn animations off',()=>$('#h-motion').click())}
  const s=$('#m-sound');item(s.querySelector('svg').outerHTML,K.S.sound?'Sound: on':'Sound: off',()=>s.click());
  box.showModal();
}
more.onclick=open;box.onclick=e=>{if(e.target===box)box.close()};

// ---- the start screen: last time's choices and one button, the rest behind Change
let calm=false;
function brief(form){
  if(!form||form.querySelector('.qs'))form?.querySelector('.qs')?.remove();
  const sets=[...form.querySelectorAll('fieldset')];if(sets.length<2)return;
  const val=f=>f.querySelector('input:checked')?.closest('label').querySelector('b').textContent.trim()||'',leg=f=>f.querySelector('legend').textContent.trim();
  const q=document.createElement('div');q.className='qs';q.innerHTML='<span><b></b><small></small></span><button type="button">Change</button>';
  const paint=()=>{const n=s=>sets.find(f=>s.test(leg(f)));const main=n(/^Variation|^Blinds|^Value|^Entry/)||sets[0],rest=sets.filter(f=>f!==main).map(f=>{const l=leg(f),v=val(f);return/^Opponents/.test(l)?v+(v==='One'?' opponent':' opponents'):/^Boot/.test(l)?'Boot '+v:/difficulty/.test(l)?v+' bots':/^Speed/.test(l)?v+' speed':/style/.test(l)?'':v}).filter(Boolean);
    q.querySelector('b').textContent=/^Blinds/.test(leg(main))?'Blinds '+val(main):/^Value/.test(leg(main))?val(main)+' a point':/^Entry/.test(leg(main))?'Entry '+val(main):val(main);q.querySelector('small').textContent=rest.map((t,i)=>i?t.toLowerCase():t).join(', ')};paint();
  q.querySelector('button').onclick=()=>{form.classList.remove('quick');form.querySelector('fieldset input:checked')?.focus({preventScroll:true})};
  sets[0].before(q);form.classList.add('quick');form.querySelector('.cta')?.focus({preventScroll:true});
}
const calmly=(d,f)=>new MutationObserver(()=>{if(d.open&&calm)brief(f())}).observe(d,{attributes:true,attributeFilter:['open']});
calmly($('#lobby'),()=>$('#lform'));calmly($('#gd'),()=>{const f=$('#gdb form');return f?.querySelector('.cta')?f:null});
$('#lobby').addEventListener('close',()=>$('#lform').classList.remove('quick'));

// ---- home page
const any=document.createElement('button');any.id='h-any';any.textContent='Surprise me';any.onclick=()=>$('#np-random').click();$('#h-dealer').after(any);
const show=K.show;let been=false;
K.show=n=>{calm=true;const rise=FX.rise;if(been)FX.rise=()=>{};try{show(n)}finally{FX.rise=rise}if(K.view==='home')been=true;document.body.dataset.at=K.view;queueMicrotask(()=>calm=false)};

// ---- a short buzz when it is your turn and when you win, only while the sound is on
const buzz=p=>{if(K.S?.sound)try{navigator.vibrate?.(p)}catch{}};
for(const[k,p]of[['turn',16],['win',[24,50,24,50,60]]]){const f=K.snd[k];K.snd[k]=(...a)=>{buzz(p);return f?.(...a)}}

// ---- tap an empty part of the table while others play, and the game skips ahead one beat
document.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button||window.MP?.on||!/^(teen-patti|poker|blackjack|callbreak|rummy)$/.test(K.view))return;if(!e.target.closest('.stage,.felt,#stage,main')||e.target.closest('button,a,input,.card,dialog,footer'))return;K.hurry?.()});
})();

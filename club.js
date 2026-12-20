// Hint coach, power-ups and the extras on the home page
(()=>{
  const style=document.createElement('style')
  style.textContent=`
  .pat .coach{max-width:860px;margin:0 auto 10px;display:flex;align-items:center;gap:10px;text-align:left;background:var(--wall2);border-radius:14px;padding:10px 12px;color:#fff}
  .pat .coach[hidden]{display:none}
  .pat .guide-target{outline:3px solid #7effd7!important;outline-offset:1px;border-radius:7px}
  .pat footer:has(.coach:not([hidden])) .status{display:none}
  #v-home .vlive,.vault .vlive,.vault .vslot{background:var(--deep)}
  #np-bar button,#np-links button,#v-pairs .np-row button{background:var(--deep);border:0;border-radius:22px}
  #np-bar input{border:0;border-radius:22px}
  #np-bar button[aria-pressed=true],#np-links .np-star,#v-pairs .np-row .np-gold{background:var(--gold);color:var(--ink)}
  #v-home #h-motion,#v-home #h-look{display:inline-flex;align-items:center;justify-content:center;margin:0 4px}#v-home:not([hidden]){text-align:center}#v-home #tiles,#v-home h3{text-align:left}#v-home .tile{text-align:center}
  #h-look{background:var(--deep);border-radius:22px;padding:0 17px;font-size:15px;min-height:44px}
  #looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px}
  #looks button{padding:5px 5px 8px;border-radius:14px;background:var(--deep);display:block;font:600 14px/1.2 Mukta,system-ui,sans-serif;color:#fff;border:3px solid transparent}
  #looks button[aria-pressed=true]{border-color:var(--gold)}#looks button:disabled{opacity:.6}
  #looks svg{display:block;width:100%;height:58px;border-radius:9px;margin-bottom:6px}#looks span,#looks small{display:block}#looks small{color:#ffd98e;font-size:12px}
  #v-pairs,#v-saves{padding-top:56px}@media(max-height:500px) and (min-width:560px){#v-pairs{padding-top:10px}#np-title{display:none}#v-pairs #np-grid,#v-pairs #np-grid.np-wide{grid-template-columns:repeat(8,1fr);width:min(96%,calc((100dvh - 200px)*3.4),620px);margin:8px auto}#v-pairs #np-grid.np-wide{width:min(96%,calc((100dvh - 190px)*2.3),620px)}#v-pairs .np-row{margin-block:6px}}#np-status,.vault .vhelp,.vault #vnotice{background:var(--deep);border-radius:14px;padding:8px 14px}#np-status{width:fit-content;margin:0 auto}
  @media(max-width:640px){
    #v-home>h2{margin-bottom:10px}
    #np-bar{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-block:8px}#np-bar input{grid-column:1/-1;width:100%}#np-bar button{padding:0 4px;font-size:14px;min-height:40px}
    #app #v-home #jump{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;scrollbar-width:none}#jump button{flex:none;min-height:40px}
    #v-home #sec0{margin-top:14px}
  }
  .coach div{flex:1;line-height:1.4;font-size:14px}.coach b{display:block;font-size:11px;color:#91e9c9;letter-spacing:1.6px;text-transform:uppercase;margin-bottom:3px}
  .coach button{min-height:40px;border-radius:10px;font-size:14px;padding:7px 14px}
  .coach .play-step{color:#18231d;background:#ffda96}.coach .hide-step{background:transparent;color:#eee;font-size:22px;padding:0 5px}
  #app .pat footer:has(.coach:not([hidden])) .status{display:none}
  .powers{display:flex;gap:10px;justify-content:center;margin:0 auto 12px;max-width:520px}
  .powers button{display:flex;gap:10px;align-items:center;text-align:left;background:linear-gradient(115deg,#3f3070,#28284b);border:1px solid #ab98ee66;color:#fff;font:700 15px/1.15 Mukta,system-ui,sans-serif;border-radius:14px;padding:9px 13px;flex:1}
  .powers button+button{background:linear-gradient(115deg,#11515d,#1c394f);border-color:#66d4e366}
  .powers i{font:22px Georgia;color:#e5ceff;text-shadow:0 0 12px #e0aaff}.powers button+button i{color:#83f5da}
  .powers small{display:block;font:500 12px/1.35 Mukta,system-ui,sans-serif;color:#f0ebffcc;margin-top:2px}
  .powers em{margin-left:auto;border-radius:50%;background:#ffffff22;padding:5px 8px;font:700 12px Mukta,system-ui,sans-serif}
  .powers button:disabled{opacity:.62}.powers button[aria-pressed=true]{border:2px solid #ffe18c;box-shadow:0 0 14px #eeae4e55}
  .arf .hud{margin-bottom:12px;gap:clamp(7px,4vw,30px);font:500 12px Mukta,system-ui,sans-serif;color:#bfd2e8}
  .arf .hud b{color:#ffda96;font:700 21px/1.1 Mukta,system-ui,sans-serif}
  @media(max-width:640px){
    .coach div,.coach button{font-size:12px}.coach button{padding:4px 8px}.coach .hide-step{padding:3px}
    .powers{gap:6px;margin-bottom:7px}.powers button{font-size:13px;gap:6px;padding:7px;min-width:0}.powers i{font-size:15px}.powers small{font-size:11px}.powers em{padding:3px 6px}
    #app .pat .acts,#app .arf .acts{min-height:0;gap:5px}
    #app .pat .acts button,#app .arf .acts button{min-height:43px;font-size:13px;padding:3px;flex:1 1 0}
    #app .pat .acts button{flex-basis:17%}
  }
  @media(max-height:500px) and (min-width:560px){
    #app .powers{display:grid;grid-template-columns:1fr 1fr;gap:4px}
    .powers small,.powers i{display:none}
    #app .coach{flex-wrap:wrap;gap:4px;padding:7px}
    .coach div{flex-basis:100%;font-size:12px}
    #app .arf .hud{font-size:11px;gap:7px}
  }
  `
  document.head.append(style)
})()
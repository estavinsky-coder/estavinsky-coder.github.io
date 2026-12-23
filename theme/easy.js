/* "Easy reading" and light / dark switches, shared with the home page through localStorage (site:easy, site:dark).
   The site is light until the reader picks dark; the setting of the phone is not used. Load it in <head>, so the page never jumps. */
(()=>{
const pwa=document.createElement("script");pwa.src="/theme/pwa.js";document.head.append(pwa);
const MOON='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>',SUN='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/></svg>';
const KEY="site:easy",root=document.documentElement;
try{if(localStorage.getItem(KEY)==="1")root.dataset.easy=""}catch{}
addEventListener("DOMContentLoaded",()=>{
  const place=document.querySelector(".hrow,.head");if(!place)return;
  const b=document.createElement("button"),mark=()=>b.setAttribute("aria-pressed","easy" in root.dataset);
  b.type="button";b.className="easy-btn";b.textContent="קריאה נוחה";mark();
  b.onclick=()=>{if("easy" in root.dataset)delete root.dataset.easy;else root.dataset.easy="";try{localStorage.setItem(KEY,"easy" in root.dataset?"1":"0")}catch{}mark()};
  /* Pages without dark colours have no data-theme, so they get no button. */
  if(root.dataset.theme){
    const d=document.createElement("button"),show=()=>{const dark=root.dataset.theme==="dark",name=dark?"מסך בהיר":"מסך כהה";d.innerHTML=dark?SUN:MOON;d.setAttribute("aria-label",name);d.title=name};
    d.type="button";d.className="easy-btn dark-btn";show();
    d.onclick=()=>{root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";try{localStorage.setItem("site:dark",root.dataset.theme==="dark"?"1":"0")}catch{}show()};
    queueMicrotask(()=>{if(getComputedStyle(b.parentElement).flexDirection==="column"){const row=document.createElement("div");row.className="easy-row";b.replaceWith(row);row.append(b)}b.after(d)});
  }
  const brand=place.querySelector(".brand,.back");brand?brand.after(b):place.prepend(b);
});
})();

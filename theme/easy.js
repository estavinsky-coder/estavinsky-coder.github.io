/* "Easy reading" switch, shared with the home page through localStorage. Load it in <head>, so the page never jumps. */
(()=>{
const pwa=document.createElement("script");pwa.src="/theme/pwa.js";document.head.append(pwa);
const KEY="site:easy",root=document.documentElement;
try{if(localStorage.getItem(KEY)==="1")root.dataset.easy=""}catch{}
addEventListener("DOMContentLoaded",()=>{
  const place=document.querySelector(".hrow,.head");if(!place)return;
  const b=document.createElement("button"),mark=()=>b.setAttribute("aria-pressed","easy" in root.dataset);
  b.type="button";b.className="easy-btn";b.textContent="קריאה נוחה";mark();
  b.onclick=()=>{if("easy" in root.dataset)delete root.dataset.easy;else root.dataset.easy="";try{localStorage.setItem(KEY,"easy" in root.dataset?"1":"0")}catch{}mark()};
  const brand=place.querySelector(".brand,.back");brand?brand.after(b):place.prepend(b);
});
})();

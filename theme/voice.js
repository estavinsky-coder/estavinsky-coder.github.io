/* English and Hebrew are read with recorded clips (/voice/), one clear voice on every phone. Load it in <head>.
   It sits behind speechSynthesis, so pages keep calling speak() as usual. Text that has no clip,
   and clips that cannot be loaded, are read by the voice of the device.
   Hebrew clips: /voice/he/<name>.mp3, name = hash of the sentence (he.json lists them; a letter after the hash = newer recording). */
(()=>{
if(!("speechSynthesis" in window))return;
const S=speechSynthesis,speak=S.speak.bind(S),cancel=S.cancel.bind(S),audio=new Audio();
let index=null,hebrew=null,queue=[],now=null,turn=0;
fetch("/voice/index.json").then(r=>r.ok?r.json():null).then(j=>{index=j}).catch(()=>{});
fetch("/voice/he.json").then(r=>r.ok?r.json():null).then(j=>{if(!j)return;hebrew=new Map(j.map(f=>[f.slice(0,8),f]));const say=()=>document.dispatchEvent(new Event("voice:ready"));document.readyState==="loading"?addEventListener("DOMContentLoaded",say):say()}).catch(()=>{});
const HE=/[\u05D0-\u05EA]/;
const hkey=t=>t.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/gu,"").replace(/\s+/g," ").replace(/^[\s.,;:!•·▪–—-]+(?=[^\d\s])|[\s.,;:!–—]+$/g,"").trim();
const sentences=t=>t.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200E\u200F]/gu,"").replace(/([.?!:])(\s+|(?=[\u05D0-\u05EA"״]))/g,"$1\n").split("\n").map(x=>x.trim()).filter(x=>/[\p{L}\d]/u.test(x));
const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return("0000000"+h.toString(16)).slice(-8)};
const hclip=(t,who)=>{const f=hebrew&&HE.test(t)&&hebrew.get(hash((who||"")+hkey(t)));return f?"he/"+f:null};
const key=t=>t.toLowerCase().replace(/[’`]/g,"'").replace(/[^a-z0-9']+/g," ").trim();
const pieces=t=>t.replace(/([.!?])\s+/g,"$1\n").split(/[\n→=–—|·/]+/).map(key).filter(k=>/[a-z]/.test(k));
const clips=u=>{
  if(!index||!/^en/i.test(u.lang||"")||/[\u0590-\u05FF]/.test(u.text))return null;
  if(index[key(u.text)])return[index[key(u.text)]];
  const p=pieces(u.text);return p.length&&p.every(k=>index[k])?p.map(k=>index[k]):null};
/* Hebrew: a list of clips, and plain text for the sentences that have none. */
const mixed=u=>{if(!hebrew||!HE.test(u.text))return null;const p=sentences(u.text).map(t=>({t,f:hclip(t,u.who)}));return p.some(x=>x.f)?p.map(x=>x.f||{t:x.t}):null};
/* For pages that split a text into languages: recorded sentences stay whole, the rest is split as before. */
window.voiceParts=(t,split)=>sentences(t).flatMap(x=>hclip(x)?[x]:split(x));
window.voiceTools={sentences,hkey,hash,hclip};
const tell=(u,type)=>{try{u.dispatchEvent(new Event(type))}catch{const f=u["on"+type];f&&f.call(u,{type})}};
const next=()=>{now=null;const u=queue.shift();if(u)run(u)};
const native=(u,t)=>{const done=()=>{if(t===turn&&now===u)next()};try{u.addEventListener("end",done);u.addEventListener("error",done)}catch{now=null}speak(u)};
const run=u=>{
  now=u;const t=turn,list=clips(u)||mixed(u);if(!list)return native(u,t);
  let i=0,started=false;
  const fail=()=>{if(t!==turn||now!==u)return;audio.onended=audio.onerror=null;started?(tell(u,"end"),next()):native(u,t)};
  const play=()=>{
    if(t!==turn)return;
    if(i>=list.length){tell(u,"end");if(t===turn&&now===u)next();return}
    const step=()=>{i++;play()};
    if(list[i].t){const x=new SpeechSynthesisUtterance(list[i].t);x.lang=u.lang;x.rate=u.rate;if(u.voice)x.voice=u.voice;let once=()=>{once=()=>{};if(t===turn&&now===u)step()};x.onend=x.onerror=()=>once();if(!started){started=true;tell(u,"start")}speak(x);return}
    if(list[i+1]&&!list[i+1].t)fetch("/voice/"+list[i+1]+".mp3").catch(()=>{});
    audio.onended=step;audio.onerror=fail;audio.src="/voice/"+list[i]+".mp3";audio.playbackRate=u.pace||1;
    const p=audio.play();if(p)p.then(()=>{if(t===turn&&!started){started=true;tell(u,"start")}},fail)};
  play()};
S.speak=u=>{now?queue.push(u):run(u)};
S.cancel=()=>{const old=now,playing=old&&!audio.paused;turn++;queue=[];now=null;audio.onended=audio.onerror=null;audio.pause();cancel();if(playing)tell(old,"error")};
const real=n=>{const d=window.SpeechSynthesis&&Object.getOwnPropertyDescriptor(SpeechSynthesis.prototype,n);try{return d&&d.get?d.get.call(S):false}catch{return false}};
try{Object.defineProperty(S,"speaking",{configurable:true,get:()=>(!!now&&!audio.paused)||real("speaking")});
Object.defineProperty(S,"pending",{configurable:true,get:()=>queue.length>0||real("pending")})}catch{}
})();

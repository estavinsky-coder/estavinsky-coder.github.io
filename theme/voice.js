/* English is read with recorded clips (/voice/), one clear voice on every phone. Load it in <head>.
   It sits behind speechSynthesis, so pages keep calling speak() as usual. Hebrew, text that has no clip,
   and clips that cannot be loaded are read by the voice of the device. */
(()=>{
if(!("speechSynthesis" in window))return;
const S=speechSynthesis,speak=S.speak.bind(S),cancel=S.cancel.bind(S),audio=new Audio();
let index=null,queue=[],now=null,turn=0;
fetch("/voice/index.json").then(r=>r.ok?r.json():null).then(j=>{index=j}).catch(()=>{});
const key=t=>t.toLowerCase().replace(/[’`]/g,"'").replace(/[^a-z0-9']+/g," ").trim();
const pieces=t=>t.replace(/([.!?])\s+/g,"$1\n").split(/[\n→=–—|·/]+/).map(key).filter(k=>/[a-z]/.test(k));
const clips=u=>{
  if(!index||!/^en/i.test(u.lang||"")||/[\u0590-\u05FF]/.test(u.text))return null;
  if(index[key(u.text)])return[index[key(u.text)]];
  const p=pieces(u.text);return p.length&&p.every(k=>index[k])?p.map(k=>index[k]):null};
const tell=(u,type)=>{try{u.dispatchEvent(new Event(type))}catch{const f=u["on"+type];f&&f.call(u,{type})}};
const next=()=>{now=null;const u=queue.shift();if(u)run(u)};
const native=(u,t)=>{const done=()=>{if(t===turn&&now===u)next()};try{u.addEventListener("end",done);u.addEventListener("error",done)}catch{now=null}speak(u)};
const run=u=>{
  now=u;const t=turn,list=clips(u);if(!list)return native(u,t);
  let i=0,started=false;
  const fail=()=>{if(t!==turn||now!==u)return;audio.onended=audio.onerror=null;started?(tell(u,"end"),next()):native(u,t)};
  const play=()=>{
    if(t!==turn)return;
    if(i>=list.length){tell(u,"end");if(t===turn&&now===u)next();return}
    audio.onended=()=>{i++;play()};audio.onerror=fail;audio.src="/voice/"+list[i]+".mp3";
    const p=audio.play();if(p)p.then(()=>{if(t===turn&&!started){started=true;tell(u,"start")}},fail)};
  play()};
S.speak=u=>{now?queue.push(u):run(u)};
S.cancel=()=>{const old=now,playing=old&&!audio.paused;turn++;queue=[];now=null;audio.onended=audio.onerror=null;audio.pause();cancel();if(playing)tell(old,"error")};
const real=n=>{const d=window.SpeechSynthesis&&Object.getOwnPropertyDescriptor(SpeechSynthesis.prototype,n);return d&&d.get?d.get.call(S):false};
try{Object.defineProperty(S,"speaking",{configurable:true,get:()=>(!!now&&!audio.paused)||real("speaking")});
Object.defineProperty(S,"pending",{configurable:true,get:()=>queue.length>0||real("pending")})}catch{}
})();

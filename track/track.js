/* Child side. Does nothing until a child code is entered at #connect. */
(()=>{
const D=window.TRACK_DATA,QUEUE="track:queue",LOG="track:log:"+D.page;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch{return[]}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let cloud=null,busy=false,timer=0;
const ready=Cloud.open("track:child").then(c=>{cloud=c;flush()}).catch(()=>{});
const saved=()=>{try{return JSON.parse(localStorage.getItem("track:child"))||{}}catch{return{}}};
const connected=()=>!!saved().kid;

function answer(item,ok,option){
  try{
    if(!connected()||!D.items[item])return;
    const it=D.items[item],cause=ok?null:(it.c&&it.c[option])||null;
    const id=Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join("");
    const ev={id,page:D.page,item,skill:it.s,ok:!!ok,cause,at:Date.now()};
    write(QUEUE,[...read(QUEUE),ev]);write(LOG,[...read(LOG),ev].slice(-1500));
    flush();
  }catch{}
}
async function flush(){
  if(!cloud||busy||!connected())return;
  busy=true;clearTimeout(timer);
  try{
    for(let q;(q=read(QUEUE)).length;){
      const ev=q[0];
      try{await cloud.add(ev)}catch(e){if(e.status!==400)throw e}
      write(QUEUE,read(QUEUE).filter(x=>x.id!==ev.id));
    }
  }catch{timer=setTimeout(flush,30000)}
  busy=false;
}
function report(view,goSkill){
  if(!connected())return;
  const top=analyze(read(LOG),Date.now()).repeats[0];
  const note=document.createElement("p");note.className="rnote";note.textContent="🔗 מחובר. ההורה שלך יכול לראות את התרגול.";
  view.append(note);
  if(!top)return;
  const c=document.createElement("div");c.className="card rsec weak";c.id="track-repeat";
  c.innerHTML=`<h3>🔎 טעות שחוזרת</h3><div class="rrow"><span><b>נראה ש${esc(D.causes[top.cause])}</b> <small>${top.n} פעמים. שווה לשים לב לזה בפעם הבאה</small></span><button class="btn small ghost">לתרגל את זה ←</button></div>`;
  c.querySelector("button").onclick=()=>goSkill(top.skill);
  view.append(c);
}
function dialog(){
  history.replaceState(null,"",location.pathname);
  const d=document.createElement("dialog");d.id="track-dialog";d.dir="rtl";
  d.style.cssText="border:0;border-radius:18px;padding:22px;max-width:340px;width:90%;font-size:18px;line-height:1.5;background:#fff;color:#1d1f24";
  const show=html=>{d.innerHTML=html+'<p style="margin:14px 0 0"><button data-x style="min-height:44px;padding:0 18px;border-radius:12px;border:1px solid #bbb;background:#fff;color:inherit;font:inherit">סגירה</button></p>';d.querySelector("[data-x]").onclick=()=>{d.close();d.remove()}};
  const btn="min-height:48px;padding:0 20px;border-radius:12px;border:0;background:#2f5bd3;color:#fff;font:inherit;width:100%;margin-top:10px";
  const done=()=>{show('<b>מחובר ✓</b><p>ההורה שלך יכול לראות את התרגול.</p><button data-off style="'+btn+';background:#5a5e69">ניתוק</button>');
    d.querySelector("[data-off]").onclick=()=>{cloud&&cloud.forget();try{["track:child",QUEUE,LOG].forEach(k=>localStorage.removeItem(k))}catch{}show("<b>החיבור נותק</b><p>התרגול כבר לא נשלח.</p>")}};
  document.body.append(d);d.showModal?d.showModal():d.setAttribute("open","");
  if(connected()){done();return}
  show(`<b>חיבור להורה</b><p>אחרי החיבור, ההורה שלך יוכל לראות מתי תרגלת, מה הצליח ומה עוד לא.</p><form><input aria-label="קוד" placeholder="קוד" dir="ltr" autocomplete="off" autocapitalize="characters" maxlength="12" style="width:100%;min-height:48px;font:22px monospace;text-align:center;border:1px solid #999;border-radius:12px;background:#fff;color:inherit"><p role="alert" style="color:#b3261e;margin:6px 0 0;min-height:1.5em"></p><button style="${btn}">חיבור</button></form>`);
  d.querySelector("form").onsubmit=async e=>{
    e.preventDefault();const msg=d.querySelector("[role=alert]"),b=d.querySelector("form button");msg.textContent="";b.disabled=true;
    await ready;
    try{if(!cloud)throw Error();await cloud.connect(d.querySelector("input").value,"child");done()}
    catch(x){msg.textContent=x.code==="bad-code"?"הקוד לא נכון":x.code==="other-role"?"זה קוד של הורה":"אין חיבור כרגע. כדאי לנסות שוב";b.disabled=false}
  };
}
addEventListener("online",flush);
addEventListener("hashchange",()=>{if(location.hash==="#connect")dialog()});
if(location.hash==="#connect")document.readyState==="loading"?addEventListener("DOMContentLoaded",dialog):dialog();
window.Track={answer,report};
})();

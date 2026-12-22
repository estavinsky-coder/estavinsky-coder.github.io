/* End-of-practice summary: what went well, what to focus on, and a message the child may send to a parent.
   Answers are kept only on this device. Nothing is sent unless the child chooses to. */
(()=>{
const D=window.TRACK_DATA,KEY="recap:"+D.page,GOOD=.75,ENOUGH=3;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch{return[]}};
const midnight=()=>new Date().setHours(0,0,0,0);
/* Keeps English in order inside a Hebrew line. */
const tidy=s=>s.replace(/[A-Za-z][A-Za-z' .\/-]*[A-Za-z]|[A-Za-z]/g,m=>"\u2066"+m+"\u2069");
const times=n=>n===2?"פעמיים":n+" פעמים";
/* Practice code calls Track.answer after every question. */
window.Track={answer(item,ok,option){
  const it=D.items[item];
  if(it)try{localStorage.setItem(KEY,JSON.stringify([...read().filter(e=>e.at>=midnight()),{item,ok:!!ok,cause:ok?null:(it.c&&it.c[option])||null,at:Date.now()}]))}catch{}
}};
/* The old parent codes are gone: clear what they left on this device. */
try{["track:child","track:parent","track:queue","track:log:"+D.page].forEach(k=>localStorage.removeItem(k))}catch{}
/* A question counts by its first try. A later right answer counts as "fixed". */
function build({since=midnight(),items}={}){
  const q={},causes={};
  for(const e of read()){
    if(e.at<since||!D.items[e.item]||items&&!items(e.item))continue;
    const x=q[e.item]=q[e.item]||{label:D.items[e.item].label,skill:D.items[e.item].s,ok:e.ok};
    x.last=e.ok;
    if(e.cause)causes[e.cause]=(causes[e.cause]||0)+1;
  }
  const all=Object.values(q),by={};
  for(const x of all){const s=by[x.skill]=by[x.skill]||{skill:x.skill,name:tidy(D.skills[x.skill]),n:0,ok:0};s.n++;s.ok+=x.ok?1:0}
  const rows=Object.values(by).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n),good=s=>s.ok/s.n>=GOOD;
  return{words:all.filter(x=>!x.ok&&x.label).map(x=>x.label),n:all.length,ok:all.filter(x=>x.ok).length,fixed:all.filter(x=>!x.ok&&x.last).length,
    strong:rows.filter(s=>good(s)&&s.n>=ENOUGH).reverse(),early:rows.filter(s=>good(s)&&s.n<ENOUGH),focus:rows.filter(s=>!good(s)),
    causes:Object.entries(causes).filter(c=>c[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([c,n])=>({text:D.causes[c],n}))};
}
const part=s=>`${s.name} (${s.ok} מתוך ${s.n})`;
function message(r,title){
  const d=new Date(),list=a=>a.map(s=>"• "+part(s)).join("\n");
  return[`סיכום תרגול: ${D.title}`,(title?title+", ":"")+`${d.getDate()}.${d.getMonth()+1}`,`${r.ok} מתוך ${r.n} נכון בניסיון הראשון`+(r.fixed?(r.fixed===1?", וטעות אחת תוקנה":`, ו-${r.fixed} טעויות תוקנו`):""),
    r.strong.length?"\n✅ הולך טוב:\n"+list(r.strong):"",r.focus.length?"\n🎯 כדאי להתמקד:\n"+list(r.focus):"",
    r.early.length?"\n🌱 התחלה טובה, צריך עוד שאלות:\n"+list(r.early):"",
    r.words.length?"\n📖 מילים לחזור עליהן:\n"+r.words.map(w=>"• "+tidy(w)).join("\n"):"",
    r.causes.length?"\n🔎 שווה לשים לב:\n"+r.causes.map(c=>`• נראה ש${c.text} (${times(c.n)})`).join("\n"):"",
    r.focus.length?`\nלתרגול: ${location.origin+location.pathname}#skill=${r.focus[0].skill}`:""].filter(Boolean).join("\n");
}
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const GROUPS=[["ok","הולך טוב","strong","#4fae86","✅"],["focus","כדאי להתמקד","focus","#f0a030","🎯"],["early","התחלה טובה, צריך עוד שאלות","early","#5b9be0","🌱"]];

/* The dashboard picture. Always light, so it reads well in any chat. */
function paint(canvas,r,title,height){
  const W=1080,R=W-110,L=70,g=canvas.getContext("2d");canvas.width=W;canvas.height=height||10;
  const font=(px,w=400)=>g.font=`${w} ${px}px Rubik,Arial,sans-serif`;
  const text=(s,x,y,color="#1d2f7a",align="right")=>{g.direction="rtl";g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)};
  const wrap=(s,y,step)=>{let line="";for(const w of s.split(" ")){if(line&&g.measureText(line+" "+w).width>R-L){text(line,R,y);y+=step;line=w}else line=line?line+" "+w:w}text(line,R,y);return y};
  g.fillStyle="#fdfdf9";g.fillRect(0,0,W,canvas.height);
  g.fillStyle="#e2564f";g.fillRect(W-60,0,4,canvas.height);
  font(64,700);text("איך הלך בתרגול?",R,120);
  const d=new Date();font(36);text(D.title,R,185,"#525d92");text((title?title+", ":"")+d.getDate()+"."+(d.getMonth()+1),R,235,"#525d92");
  /* ring */
  const cx=L+140,cy=400,part=r.ok/r.n;g.lineWidth=34;g.lineCap="butt";
  g.strokeStyle="#e3e9f7";g.beginPath();g.arc(cx,cy,112,0,7);g.stroke();
  if(part){g.strokeStyle="#4fae86";g.beginPath();g.arc(cx,cy,112,-Math.PI/2,-Math.PI/2+2*Math.PI*part);g.stroke()}
  font(84,700);text(String(r.ok),cx,cy+10,"#1d2f7a","center");font(32);text("מתוך "+r.n,cx,cy+56,"#525d92","center");
  font(44,700);text(r.ok===1?"תשובה אחת נכונה":r.ok+" תשובות נכונות",R,385);font(36);text("בניסיון הראשון",R,437,"#525d92");
  if(r.fixed)text(r.fixed===1?"וטעות אחת תוקנה":"ו-"+r.fixed+" טעויות תוקנו",R,487,"#0c6b4e");
  let y=620;
  for(const[,head,key,color,icon]of GROUPS){
    if(!r[key].length)continue;
    font(42,700);text(icon+" "+head,R,y);y+=62;
    for(const s of r[key]){
      font(36);text(s.name,R,y);text(s.ok+" מתוך "+s.n,L,y,"#1d2f7a","left");y+=20;
      g.fillStyle="#e3e9f7";g.fillRect(L,y,R-L,22);g.fillStyle=color;const w=(R-L)*s.ok/s.n;g.fillRect(R-w,y,w,22);y+=74;
    }
    y+=30;
  }
  if(r.words.length){font(42,700);text("📖 מילים לחזור עליהן",R,y);y+=58;font(36);for(const w of r.words){text(tidy(w),R,y);y+=52}y+=20}
  if(r.causes.length){font(42,700);text("🔎 שווה לשים לב",R,y);y+=58;font(36);for(const c of r.causes)y=wrap(`נראה ש${c.text} (${times(c.n)})`,y,50)+58;y+=20}
  g.fillStyle="#b9c6e6";g.fillRect(L,y-20,R-L,3);font(32);text("יאללה לומדים",R,y+36,"#525d92");g.direction="ltr";g.textAlign="left";g.fillText("yallalomdim.com",L,y+36);
  return y+80;
}
async function picture(r,title){
  try{await Promise.all([document.fonts.load("400 36px Rubik","א"),document.fonts.load("700 36px Rubik","א")])}catch{}
  const c=document.createElement("canvas");paint(c,r,title,paint(c,r,title));
  return new Promise(done=>c.toBlob(done,"image/png"));
}

/* Adds the summary to the page. Returns false when there is nothing to sum up. */
function show(view,{title="",goSkill,...pick}={}){
  const r=build(pick);
  if(!r.n)return false;
  const c=make("section","card recap");c.append(make("h2","","איך הלך?"),make("p","recap-sum",`${r.ok} מתוך ${r.n} נכון בניסיון הראשון`));
  if(r.fixed)c.append(make("p","",r.fixed===1?"תיקנת טעות אחת. ככה לומדים.":`תיקנת ${r.fixed} טעויות. ככה לומדים.`));
  for(const[cls,head,key,,icon]of GROUPS){
    if(!r[key].length)continue;
    const g=make("div","recap-g "+cls);g.append(make("h3","",icon+" "+head));
    for(const s of r[key]){const row=make("p","recap-row",part(s)),bar=make("i"),fill=make("u");fill.style.width=100*s.ok/s.n+"%";bar.append(fill);row.append(bar);g.append(row)}
    if(cls==="focus"&&goSkill){const b=make("button","btn recap-go","לתרגל: "+r.focus[0].name);b.onclick=()=>goSkill(r.focus[0].skill);g.append(b)}
    c.append(g);
  }
  if(r.words.length){const g=make("div","recap-g look");g.append(make("h3","","📖 מילים לחזור עליהן"),...r.words.map(w=>make("p","",tidy(w))));c.append(g)}
  if(r.causes.length){const g=make("div","recap-g look");g.append(make("h3","","🔎 שווה לשים לב"),...r.causes.map(x=>make("p","",`נראה ש${x.text} (${times(x.n)})`)));c.append(g)}
  const send=make("div","recap-send"),see=make("details"),img=make("img","recap-img"),text=message(r,title);
  const share=make("button","btn","לשלוח להורה"),wa=make("a","btn","לשלוח בוואטסאפ"),save=make("a","btn ghost","לשמור את התמונה");
  wa.href="https://wa.me/?text="+encodeURIComponent(text);wa.target="_blank";wa.rel="noopener";
  img.alt=text;share.hidden=save.hidden=true;
  see.append(make("summary","","מה ההורה יראה?"),img);
  send.append(make("h3","","רוצים לשתף את ההורה?"),make("p","","זו בחירה שלך. שום דבר לא נשלח לבד."),share,wa,save,see);
  c.append(send);view.append(c);
  /* Phones share the picture itself; other devices send the text and can save the picture. */
  picture(r,title).then(blob=>{
    if(!blob)return;
    const file=new File([blob],"yalla-lomdim.png",{type:"image/png"});
    img.src=save.href=URL.createObjectURL(blob);save.download=file.name;
    const can=!!(navigator.canShare&&navigator.canShare({files:[file]}));
    share.hidden=!can;wa.hidden=can;save.hidden=can;
    share.onclick=()=>navigator.share({files:[file]}).catch(e=>{if(e.name!=="AbortError"){wa.hidden=save.hidden=false}});
  }).catch(()=>{});
  return true;
}
document.head.append(make("style","",`
.recap{line-height:1.7}.recap h2{font-size:28px;margin:0}.recap h3{font-size:20px;margin:0 0 4px}.recap p{margin:4px 0}
.recap .recap-sum{font-size:22px;font-weight:700}
.recap-g{margin-top:14px;padding:12px 14px;border-inline-start:8px solid var(--n);background:color-mix(in srgb,var(--n) 25%,var(--card,var(--surface)))}
.recap [hidden]{display:none!important}.recap .recap-row{margin:8px 0}.recap-row i{display:block;height:12px;margin-top:4px;background:var(--card,var(--surface));border:1.5px solid var(--line)}.recap-row u{display:block;height:100%;background:var(--n)}
.recap-g.ok{--n:#8fdcb8}.recap-g.focus{--n:#ffc56e}.recap-g.early{--n:#9ccbff}.recap-g.look{--n:#cdb5ff}
.recap,.recap-end{font-family:Rubik,system-ui,sans-serif}.recap{padding:18px 16px;margin-top:16px;border:1.5px solid var(--line);background:var(--card,var(--surface));text-align:start}
.recap .btn:not(.ghost){background:#bcdcff;color:#1d2f7a}.recap .btn.ghost,.btn.recap-end{background:var(--card,var(--surface));color:var(--ink);border:1.5px solid var(--line)}.btn.recap-end{min-height:48px;padding:0 20px;font-size:17px;font-weight:500;cursor:pointer}
.recap .btn{padding:0 20px;font-size:18px;font-weight:700;border:1.5px solid transparent;cursor:pointer;min-height:48px;display:inline-flex;align-items:center;text-decoration:none;margin:8px 0 0 8px}
.recap-send{margin-top:20px;padding-top:16px;border-top:2px solid var(--line)}
.recap summary{min-height:48px;display:flex;align-items:center;cursor:pointer;text-decoration:underline}
.recap-img{display:block;width:100%;max-width:420px;border:1.5px solid var(--line)}
.recap-end{display:block;margin:14px auto 0}`));
window.Recap={show,build};
})();

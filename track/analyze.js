/* All rules of the pilot's calculation table. Used by the child page and the parent page. */
(()=>{
const DAY=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const key=t=>{const d=DAY(t);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
const MIN=4,STRONG=75,MIDDLE=50,STEP=10,REPEAT=3;
function analyze(events,now){
  const seen=new Set(),list=[];
  for(const e of [...events].sort((a,b)=>a.at-b.at))if(!seen.has(e.id)){seen.add(e.id);list.push(e)}
  const today=DAY(now),days=[];
  for(let i=6;i>=0;i--)days.push(new Date(today.getFullYear(),today.getMonth(),today.getDate()-i));
  const from=days[0].getTime(),week=list.filter(e=>e.at>=from),active=new Set(week.map(e=>key(e.at)));
  // One try per question per day: a repeat after seeing the solution does not count, practice on another day does.
  const tried=new Set(),skills={};
  for(const e of list){
    const k=e.item+"|"+key(e.at);
    if(tried.has(k))continue;
    tried.add(k);
    const s=skills[e.skill]=skills[e.skill]||{skill:e.skill,n:0,ok:0,rn:0,rok:0};
    s.n++;s.ok+=e.ok?1:0;
    if(e.at>=from){s.rn++;s.rok+=e.ok?1:0}
  }
  const rows=Object.values(skills).map(s=>{
    const pct=Math.round(100*s.ok/s.n),old=s.n-s.rn;
    let trend=null;
    if(s.rn>=MIN&&old>=MIN){const d=100*s.rok/s.rn-100*(s.ok-s.rok)/old;trend=d>=STEP?"up":d<=-STEP?"down":"same"}
    return{skill:s.skill,n:s.n,pct,trend,level:s.n<MIN?"few":pct>=STRONG?"strong":pct>=MIDDLE?"middle":"weak"};
  }).sort((a,b)=>a.pct-b.pct);
  const causes={};
  for(const e of list)if(!e.ok&&e.cause){const c=causes[e.cause]=causes[e.cause]||{cause:e.cause,n:0};c.n++;c.item=e.item;c.skill=e.skill}
  return{total:list.length,week:week.length,days:days.map(d=>({date:d,on:active.has(key(d))})),activeDays:active.size,
    skills:rows,repeats:Object.values(causes).filter(c=>c.n>=REPEAT).sort((a,b)=>b.n-a.n)};
}
if(typeof module!=="undefined")module.exports=analyze;else window.analyze=analyze;
})();

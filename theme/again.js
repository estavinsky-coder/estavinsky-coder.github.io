/* Questions that come back: a right answer returns after 1 day, then 3, then 7, and then it is finished.
   A mistake returns the next day and starts again. Kept only on this device (again:<page>), nothing is sent.
   items: {id: {step, due, h}}; days are whole numbers in local time; h = first answer of each day, [day, 1 or 0]. */
(()=>{
const GAPS=[1,3,7],KEY=()=>"again:"+window.TRACK_DATA.page;
const today=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const good=r=>!!r&&Array.isArray(r.h)&&Number.isInteger(r.step)&&(r.due===null||Number.isFinite(r.due));
const raw=()=>{try{return localStorage.getItem(KEY())}catch{return null}};
const read=()=>{let d;try{d=JSON.parse(raw())}catch{}
  const items=d&&typeof d==="object"&&d.items&&typeof d.items==="object"?d.items:{};
  return{skip:d?d.skip:undefined,items:Object.fromEntries(Object.entries(items).filter(e=>good(e[1])))}};
const write=d=>{try{localStorage.setItem(KEY(),JSON.stringify(d))}catch{}};
window.Again={
  note(id,ok){
    const d=read(),t=today(),r=d.items[id]||{step:0,due:t,h:[]},last=r.h.at(-1),first=!last||last[0]!==t;
    if(!ok){r.step=0;r.due=t+1}
    /* Only the first answer of a day moves a question forward, and only when its time has come. */
    else if(first&&r.due!==null&&r.due<=t){r.due=r.step<GAPS.length?t+GAPS[r.step]:null;r.step++}
    if(first)r.h.push([t,ok?1:0]);
    d.items[id]=r;write(d);
  },
  /* Mistakes first, then the ones that wait longest. */
  due(known){const t=today();return Object.entries(read().items).filter(([id,r])=>r.due!==null&&r.due<=t&&known(id)).sort((a,b)=>a[1].step-b[1].step||a[1].due-b[1].due).map(e=>e[0])},
  skip(){const d=read();d.skip=today();write(d)},
  skipped(){return read().skip===today()},
  /* Answers given before this file existed have no date: offer them once, now. */
  seed(right,wrong){
    if(raw()!==null||!right.length&&!wrong.length)return;
    const d={items:{}},t=today();for(const id of right)d.items[id]={step:1,due:t,h:[]};for(const id of wrong)d.items[id]={step:0,due:t,h:[]};write(d);
  }
};
})();

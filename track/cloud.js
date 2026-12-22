/* Firebase over REST: anonymous sign-in, access codes, save and read answers. */
(()=>{
const enc=o=>({fields:Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null).map(([k,v])=>[k,
  typeof v==="boolean"?{booleanValue:v}:typeof v==="number"?{integerValue:String(v)}:{stringValue:String(v)}]))});
const dec=d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,"integerValue"in v?+v.integerValue:Object.values(v)[0]]));
class CloudError extends Error{constructor(status,code){super(code||String(status));this.status=status;this.code=code}}

class Cloud{
  constructor(cfg,key){this.cfg=cfg;this.key=key;try{this.s=JSON.parse(localStorage.getItem(key))||{}}catch{this.s={}}}
  static async open(key){
    const r=await fetch("/track/config.json",{cache:"no-cache"});const cfg=r.ok?await r.json():{};
    return cfg.projectId&&cfg.apiKey?new Cloud(cfg,key):null;
  }
  static clean(code){return String(code).toUpperCase().replace(/[^A-Z0-9]/g,"")}
  keep(){try{localStorage.setItem(this.key,JSON.stringify(this.s))}catch{}}
  forget(){this.s={};try{localStorage.removeItem(this.key)}catch{}}
  async post(url,body){
    const r=await fetch(url+"?key="+this.cfg.apiKey,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!r.ok)throw new CloudError(r.status);
    return r.json();
  }
  async token(){
    if(this.s.token&&Date.now()<this.s.exp)return this.s.token;
    const set=(token,refresh,secs,uid)=>{Object.assign(this.s,{token,refresh,uid,exp:Date.now()+(secs-120)*1000});this.keep()};
    if(this.s.refresh){
      try{const j=await this.post("https://securetoken.googleapis.com/v1/token",{grant_type:"refresh_token",refresh_token:this.s.refresh});
        set(j.id_token,j.refresh_token,+j.expires_in,j.user_id);return this.s.token}
      catch(e){if(e.status!==400)throw e}
    }
    const j=await this.post("https://identitytoolkit.googleapis.com/v1/accounts:signUp",{returnSecureToken:true});
    set(j.idToken,j.refreshToken,+j.expiresIn,j.localId);
    if(this.s.code)await this.join();
    return this.s.token;
  }
  async call(method,path,body){
    const t=await this.token();
    const r=await fetch(`https://firestore.googleapis.com/v1/projects/${this.cfg.projectId}/databases/(default)/documents/${path}`,
      {method,headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"},body:body&&JSON.stringify(body)});
    if(!r.ok)throw new CloudError(r.status);
    return r.json();
  }
  join(){return this.call("PATCH","members/"+this.s.uid,enc({code:this.s.code}))}
  async connect(code,role){
    code=Cloud.clean(code);
    if(code.length!==8)throw new CloudError(0,"bad-code");
    let a;try{a=dec(await this.call("GET","access/"+code))}catch(e){if(e.status===404||e.status===403)throw new CloudError(e.status,"bad-code");throw e}
    if(a.role!==role)throw new CloudError(0,"other-role");
    this.s.code=code;
    try{await this.join()}catch(e){delete this.s.code;throw e}
    this.s.kid=a.kid;this.keep();
  }
  async add(ev){
    const{id,...data}=ev;
    try{await this.call("POST",`kids/${this.s.kid}/events?documentId=${id}`,enc(data))}
    catch(e){
      if(e.status===409)return;
      if(e.status===403)try{await this.call("GET",`kids/${this.s.kid}/events/${id}`);return}catch{}
      throw e;
    }
  }
  async events(){
    const out=[];let next="";
    for(let i=0;i<10;i++){
      const j=await this.call("GET",`kids/${this.s.kid}/events?pageSize=300&orderBy=at%20desc${next&&"&pageToken="+encodeURIComponent(next)}`);
      for(const d of j.documents||[])out.push({id:d.name.split("/").pop(),...dec(d)});
      if(!(next=j.nextPageToken))break;
    }
    return out;
  }
}
window.Cloud=Cloud;
})();

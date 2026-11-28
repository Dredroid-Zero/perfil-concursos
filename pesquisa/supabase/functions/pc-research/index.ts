// Perfil Concursos: API pública limitada, sem login para candidatos.
// Somente o servidor utiliza credencial privilegiada; não registrar payloads.
const ORIGIN='https://dredroid-zero.github.io';
const AREAS=new Set(['AEE','Arte-Educação','Biologia','Educação Física','Filosofia','Física','Geografia','História','Língua Espanhola','Língua Inglesa','Língua Portuguesa','Matemática','Química','Sociologia']);
const HEX=/^[a-f0-9]{64}$/;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Vary':'Origin','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const fail=(code:string,message:string,status=400)=>json({ok:false,code,message},status);
function credentials(){
  const newer=Deno.env.get('SUPABASE_SECRET_KEYS');
  let key='';
  if(newer){try{key=JSON.parse(newer).default||''}catch{key=''}}
  const legacy=!key;
  if(legacy)key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
  const url=Deno.env.get('SUPABASE_URL');
  if(!url||!key)throw Error('configuration');
  return {url,key,legacy};
}
async function rpc(name:string,args:Record<string,unknown>={}){
  const {url,key,legacy}=credentials();
  const headers:Record<string,string>={'apikey':key,'Content-Type':'application/json'};
  if(legacy)headers.Authorization='Bearer '+key;
  const res=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(args),signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error('rpc');
  return await res.json();
}
async function hmacKey(){
  const raw=await rpc('pc_research_server_key');
  if(typeof raw!=='string'||!HEX.test(raw))throw Error('key');
  const bytes=new Uint8Array(raw.match(/../g)!.map((x:string)=>parseInt(x,16)));
  return await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);
}
async function sign(key:CryptoKey,scope:string,value:string){
  const raw=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(scope+'|'+value));
  return Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join('');
}
async function readBody(req:Request){
  if(!req.body)throw Error('body');
  const length=req.headers.get('content-length');
  if(length&&Number(length)>4096)throw Error('body');
  const reader=req.body.getReader(); const chunks:Uint8Array[]=[]; let size=0;
  try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>4096){await reader.cancel();throw Error('body')}chunks.push(r.value)}}finally{reader.releaseLock()}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
function validate(p:Record<string,unknown>,cfg:{version:string,consent:string}){
  if(!AREAS.has(String(p.area))||typeof p.area!=='string'||typeof p.book!=='string'||!['1','2','3','4'].includes(p.book)||p.version!==cfg.version||p.consent!==cfg.consent)return null;
  if(typeof p.proof!=='string'||!HEX.test(p.proof)||typeof p.registration!=='string'||!/^(\d{1,20})?$/.test(p.registration))return null;
  if(!['public','private'].includes(String(p.visibility))||typeof p.nickname!=='string')return null;
  const nick=p.visibility==='public'?p.nickname.trim().normalize('NFC'):null;
  if(nick!==null&&(!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]{0,39}$/u.test(nick)||/^\d{5,}$/.test(nick)))return null;
  if(!Array.isArray(p.scores)||p.scores.length!==5||!p.scores.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=[8,8,8,6,50][i]))return null;
  return {nick,scores:p.scores};
}
Deno.serve(async(req)=>{
  const origin=req.headers.get('origin');
  if(origin&&origin!==ORIGIN)return fail('origin','Origem não permitida.',403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Access-Control-Max-Age':'600','Vary':'Origin'}});
  try{
    if(req.method==='GET'){
      const u=new URL(req.url), action=u.searchParams.get('action')||'status';
      if(!['status','stats'].includes(action))return fail('invalid','Consulta inválida.');
      if(!await rpc('pc_research_rate',{p_scope:'read',p_token:null}))return fail('rate','Serviço ocupado. Tente mais tarde.',429);
      const cfg=await rpc('pc_research_status');
      if(action==='status')return json({ok:true,enabled:cfg.enabled===true,version:cfg.version,consent:cfg.consent});
      const area=u.searchParams.get('area')||'',version=u.searchParams.get('version')||'';
      if(!cfg.enabled||version!==cfg.version||!AREAS.has(area))return fail('unavailable','Pesquisa indisponível.',503);
      return json(await rpc('pc_research_summary',{p_area:area,p_version:version}));
    }
    if(req.method!=='POST')return fail('method','Método não permitido.',405);
    if(origin!==ORIGIN)return fail('origin','Origem não permitida.',403);
    const type=(req.headers.get('content-type')||'').split(';')[0].trim();
    if(!['text/plain','application/json'].includes(type))return fail('content_type','Formato inválido.',415);
    let p;
    try{p=await readBody(req)}catch{return fail('invalid','Solicitação inválida.')}
    if(!p||typeof p!=='object'||Array.isArray(p)||!['join','remove'].includes(p.action)||typeof p.token!=='string'||!HEX.test(p.token))return fail('invalid','Solicitação inválida.');
    const cfg=await rpc('pc_research_status');
    if(p.action==='join'&&cfg.enabled!==true)return fail('unavailable','Pesquisa ainda desativada.',503);
    const fields=p.action==='join'?['action','area','book','version','proof','token','registration','nickname','visibility','scores','consent']:['action','token'];
    if(Object.keys(p).some(k=>!fields.includes(k)))return fail('invalid','Solicitação inválida.');
    const valid=p.action==='join'?validate(p,cfg):null;
    if(p.action==='join'&&!valid)return fail('invalid','Dados inválidos.');
    const key=await hmacKey();
    const token=await sign(key,'gestao',p.token);
    if(!await rpc('pc_research_rate',{p_scope:p.action,p_token:token}))return fail('rate','Muitos envios. Tente mais tarde.',429);
    if(p.action==='remove')return json(await rpc('pc_research_remove',{p_management:token}));
    const proof=await sign(key,'prova',p.area+'|'+p.book+'|'+p.proof);
    const reg=p.registration?await sign(key,'inscricao',p.area+'|'+p.registration):null;
    const result=await rpc('pc_research_join',{p_area:p.area,p_book:Number(p.book),p_version:p.version,p_proof:proof,p_registration:reg,p_management:token,p_visibility:p.visibility,p_nickname:valid!.nick,p_scores:valid!.scores,p_consent:p.consent});
    if(result.ok!==true)return fail(result.code||'invalid',result.code==='possible_duplicate'?'Possível duplicidade. Use seu código privado de gestão se já participou.':'Não foi possível registrar esta contribuição.',result.code==='possible_duplicate'?409:400);
    return json({ok:true,updated:result.updated===true});
  }catch{return fail('unavailable','Serviço temporariamente indisponível. A correção permanece disponível.',503)}
});

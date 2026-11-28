// Perfil Concursos — serviço de pesquisa, NÃO ativado por padrão.
// Cole este arquivo inteiro no Apps Script vinculado à planilha privada.
const PC_VERSION = 'preliminar-2026-11-26';
const PC_AREAS = ['AEE','Arte-Educação','Biologia','Educação Física','Filosofia','Física','Geografia','História','Língua Espanhola','Língua Inglesa','Língua Portuguesa','Matemática','Química','Sociologia'];
const PC_HEADERS = ['Criado em (UTC)','Atualizado em (UTC)','Área','Caderno','Versão do gabarito','Hash da prova (HMAC)','Hash inscrição (HMAC)','Hash gestão (HMAC)','Visibilidade','Apelido público','Pedagógicos','Administração','Português','Indicadores','P2','Total','Perfil atingido','Status','Consentimento','Expira em (UTC)'];
const PC_CONSENT = 'pesquisa-v1';
function setupResearch() {
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss) throw new Error('Abra o Apps Script vinculado à planilha.');
  const tab=ss.getSheetByName('Contribuicoes'), info=ss.getSheetByName('Leia primeiro');
  if(!tab||!info||JSON.stringify(tab.getRange(1,1,1,20).getValues()[0])!==JSON.stringify(PC_HEADERS)) throw new Error('Estrutura da planilha não corresponde.');
  const props=PropertiesService.getScriptProperties();
  if(props.getProperty('PC_SHEET') && props.getProperty('PC_SHEET')!==ss.getId()) throw new Error('Planilha divergente.');
  props.setProperty('PC_SHEET',ss.getId());
  if(!props.getProperty('PC_SECRET')) props.setProperty('PC_SECRET',Utilities.getUuid()+Utilities.getUuid()+Utilities.getUuid());
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='cleanupExpired')) ScriptApp.newTrigger('cleanupExpired').timeBased().everyDays(1).create();
  return 'Preparado. A coleta continua desativada.';
}
function pcDb_(){
  const p=PropertiesService.getScriptProperties(), id=p.getProperty('PC_SHEET'), secret=p.getProperty('PC_SECRET');
  if(!id||!secret)throw new Error('not_ready');
  const ss=SpreadsheetApp.openById(id),tab=ss.getSheetByName('Contribuicoes'),info=ss.getSheetByName('Leia primeiro');
  if(!tab||!info)throw new Error('not_ready');
  return {tab,info,secret,enabled:info.getRange('B3').getValue()==='ATIVO'};
}
function pcOut_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)}
function pcHash_(secret,scope,value){return Utilities.computeHmacSha256Signature(scope+'|'+value,secret,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('')}
function pcFail_(message){return {ok:false,message}}
function pcRows_(db){const n=db.tab.getLastRow()-1;return n>0?db.tab.getRange(2,1,n,20).getValues():[]}
function pcToken_(s){return typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)}
function pcValidate_(p){
  if(!p||!PC_AREAS.includes(p.area)||!['1','2','3','4'].includes(p.book)||p.version!==PC_VERSION||!pcToken_(p.proof)||!pcToken_(p.token)||p.consent!==PC_CONSENT||!['private','public'].includes(p.visibility))return null;
  if(typeof p.registration!=='string'||!/^(\d{1,20})?$/.test(p.registration))return null;
  if(typeof p.nickname!=='string')return null;
  let nick=p.visibility==='public'?p.nickname.trim().normalize('NFC'):'';
  if(p.visibility==='public'&&(!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]{0,39}$/u.test(nick)||/^\d{5,}$/.test(nick)))return null;
  const scores=p.scores;
  if(!Array.isArray(scores)||scores.length!==5||!scores.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=[8,8,8,6,50][i]))return null;
  const p1=scores.slice(0,4).reduce((a,b)=>a+b,0), total=p1+scores[4], profile=scores[0]>=3&&scores[1]>=3&&scores[2]>=3&&scores[3]>=2&&p1>=12&&scores[4]>=20&&total>=40;
  return {nick,scores,p1,total,profile};
}
function pcStats_(rows,area,version){
  const data=rows.filter(r=>r[2]===area&&r[4]===version&&r[17]==='aceito'&&new Date(r[19]).getTime()>Date.now());
  const n=data.length, passed=data.filter(r=>r[16]===true).length;
  const scores=data.map(r=>Number(r[15])).sort((a,b)=>a-b);
  let mean=null,median=null,sd=null;
  if(n>=10){mean=scores.reduce((a,b)=>a+b,0)/n;median=(scores[Math.floor((n-1)/2)]+scores[Math.floor(n/2)])/2;sd=Math.sqrt(scores.reduce((a,b)=>a+(b-mean)**2,0)/(n-1));}
  const pub=data.filter(r=>r[8]==='public'&&typeof r[9]==='string'&&r[9]).map(r=>({name:r[9],total:r[15],p1:r.slice(10,14).reduce((a,b)=>a+Number(b),0),p2:r[14],profile:r[16]===true})).sort((a,b)=>Number(b.profile)-Number(a.profile)||b.total-a.total);
  let rank=0,last=-1,index=0;
  for(const r of pub){if(r.profile){index++;if(r.total!==last){rank=index;last=r.total}r.rank=rank}else r.rank=null}
  return {ok:true,area,version,n,mean,median,sd,passed:n>=10&&passed>=5&&n-passed>=5?passed:null,ranking:pub.slice(0,200),rankingCount:pub.length,estimate:null,estimateReason:'Estimativa suspensa até revisão dos dados, parâmetros oficiais e validação do modelo.'};
}
function doGet(e){
  try{const db=pcDb_(),p=e&&e.parameter||{};
    if(p.action==='status'||!p.action)return pcOut_({ok:true,enabled:db.enabled,version:PC_VERSION});
    if(p.action!=='stats'||!db.enabled||!PC_AREAS.includes(p.area)||p.version!==PC_VERSION)return pcOut_(pcFail_('Consulta indisponível.'));
    return pcOut_(pcStats_(pcRows_(db),p.area,p.version));
  }catch(_){return pcOut_(pcFail_('Serviço indisponível.'))}
}
function doPost(e){
  let lock;
  try{
    const raw=e&&e.postData&&e.postData.contents;
    if(typeof raw!=='string'||raw.length>4096)return pcOut_(pcFail_('Solicitação inválida.'));
    const p=JSON.parse(raw);
    if(p&&p.action==='check')return pcOut_({ok:true,check:true,version:PC_VERSION});
    if(!p||!['join','remove'].includes(p.action)||!pcToken_(p.token))return pcOut_(pcFail_('Solicitação inválida.'));
    lock=LockService.getScriptLock();if(!lock.tryLock(5000))return pcOut_(pcFail_('Serviço ocupado; tente novamente.'));
    const db=pcDb_();
    // Retirada permanece disponível quando novos envios estão pausados.
    const cache=CacheService.getScriptCache(), key='pc-minute-'+Math.floor(Date.now()/60000), hits=Number(cache.get(key)||0);
    if(hits>=60)return pcOut_(pcFail_('Muitos envios; tente novamente mais tarde.'));
    cache.put(key,String(hits+1),120);
    const token=pcHash_(db.secret,'gestao',p.token),rows=pcRows_(db);
    const owned=rows.findIndex(r=>r[7]===token);
    if(p.action==='remove'){
      if(owned<0)return pcOut_(pcFail_('Código de gestão não localizado.'));
      db.tab.deleteRow(owned+2);SpreadsheetApp.flush();return pcOut_({ok:true,removed:true});
    }
    if(!db.enabled)return pcOut_(pcFail_('Pesquisa ainda desativada.'));
    const permitted=['action','token','area','book','version','proof','registration','nickname','visibility','scores','consent'];
    if(Object.keys(p).some(k=>!permitted.includes(k)))return pcOut_(pcFail_('Solicitação contém campos não permitidos.'));
    const v=pcValidate_(p);if(!v)return pcOut_(pcFail_('Dados inválidos.'));
    if(owned>=0&&(rows[owned][2]!==p.area||rows[owned][4]!==p.version))return pcOut_(pcFail_('Use um novo código para outra disciplina ou versão.'));
    const proof=pcHash_(db.secret,'prova',p.area+'|'+p.book+'|'+p.proof);
    const reg=p.registration?pcHash_(db.secret,'inscricao',p.area+'|'+p.registration):'';
    const clash=rows.some((r,i)=>i!==owned&&r[4]===p.version&&(r[5]===proof||(reg&&r[6]===reg)));
    if(clash)return pcOut_(pcFail_('Possível duplicidade. Se for sua contribuição, use seu código privado de gestão; caso contrário, contate o suporte.'));
    if(owned<0&&rows.length>=20000)return pcOut_(pcFail_('Limite operacional alcançado.'));
    // Textos do usuário são restritos e não começam com caracteres de fórmula.
    // Aceitação automática significa apenas consistência formal, não nota ou identidade verificadas.
    // Registros podem ser suspensos manualmente (status diferente de aceito).
    const now=new Date(), expires=new Date(now.getTime()+90*86400000);
    const status='aceito';
    const row=[owned>=0?rows[owned][0]:now,now,p.area,p.book,p.version,proof,reg,token,p.visibility,v.nick,...v.scores,v.total,v.profile,status,PC_CONSENT,expires];
    if(owned<0)db.tab.appendRow(row);else db.tab.getRange(owned+2,1,1,20).setValues([row]);
    SpreadsheetApp.flush();return pcOut_({ok:true,accepted:true,updated:owned>=0});
  }catch(_){return pcOut_(pcFail_('Não foi possível concluir. Verifique antes de repetir o envio.'))}
  finally{if(lock&&lock.hasLock())lock.releaseLock()}
}
function cleanupExpired(){
  const lock=LockService.getScriptLock();if(!lock.tryLock(10000))return;
  try{const db=pcDb_(),rows=pcRows_(db);for(let i=rows.length-1;i>=0;i--)if(new Date(rows[i][19]).getTime()<=Date.now())db.tab.deleteRow(i+2);SpreadsheetApp.flush()}finally{lock.releaseLock()}
}
function selfTestResearch(){
  const p={area:'Matemática',book:'2',version:PC_VERSION,proof:'a'.repeat(64),token:'b'.repeat(64),registration:'',nickname:'Newton',visibility:'public',scores:[3,3,3,3,28],consent:PC_CONSENT};
  const a=pcValidate_(p);if(!a||a.total!==40||!a.profile)throw new Error('Perfil 40 falhou');
  if(pcValidate_({...p,nickname:'=IMPORTXML(1)'}))throw new Error('Fórmula aceita');
  if(pcValidate_({...p,scores:[9,3,3,3,28]}))throw new Error('Nota inválida aceita');
  if(pcValidate_({...p,scores:[2,4,3,3,28]}).profile)throw new Error('Mínimo não observado');
  return 'Validação básica OK; nenhum dado escrito.';
}

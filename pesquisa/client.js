'use strict';
// Interface de preparação. Não carregar no corretor antes da revisão e ativação.
// Usa apenas dados de correção confirmada; nunca envia as 80 respostas.
(function(g){
const VERSION='preliminar-2026-11-26',CONSENT='pesquisa-v1';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const makeToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const field=(label,type,max)=>{const l=el('label',label),i=el('input');i.type=type;i.maxLength=max;i.autocomplete='off';l.append(i);return [l,i]};
function mount(container,data,endpoint){
  if(!container||!data||!data.sc||!data.sc[0]||!Array.isArray(data.answers))return;
  const valid=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint||'');
  container.replaceChildren();
  const heading=el('h3','Ajude a estimar a nota de corte');container.append(heading,el('p','Sua participação é opcional. A pesquisa utiliza contribuições voluntárias e não representa a classificação oficial. Consulte o ranking sem contribuir.'));
  const status=el('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const stats=el('div'),rank=el('div'),form=el('form');form.hidden=true;
  const view=el('button','Consultar pesquisa e ranking');view.type='button';container.append(view,status,stats,rank,form);
  if(!valid){view.disabled=true;status.textContent='Pesquisa em preparação. Nenhum dado será enviado.';return}
  const note=el('p','O envio inclui disciplina, caderno, pontuações por bloco, assinatura criptográfica das respostas e identificador de gestão. A inscrição é opcional, usada apenas para controlar duplicidades, e não é armazenada em texto puro. Nenhum documento ou sequência de respostas será transmitido.');
  const mode=el('fieldset'),legend=el('legend','Como deseja participar?');mode.append(legend);
  function radio(value,label){const l=el('label'),i=el('input');i.type='radio';i.name='pcVisibility';i.value=value;l.append(i,document.createTextNode(' '+label));mode.append(l);return i}
  const priv=radio('private','Apenas estatísticas, sem divulgação individual'),pub=radio('public','Estatísticas e ranking público');priv.checked=true;
  const [nicknameLabel,nickname]=field('Nome ou apelido público','text',40);
  nicknameLabel.hidden=true;
  const [regLabel,registration]=field('Número de inscrição (opcional)','text',20);registration.inputMode='numeric';registration.pattern='[0-9]{0,20}';
  pub.addEventListener('change',()=>{nicknameLabel.hidden=!pub.checked;nickname.required=pub.checked});
  priv.addEventListener('change',()=>{nicknameLabel.hidden=priv.checked;nickname.required=!priv.checked});
  const consentLabel=el('label'),consent=el('input');consent.type='checkbox';consent.required=true;consentLabel.append(consent,document.createTextNode(' Autorizo o tratamento dos dados descritos para a finalidade escolhida; posso retirar minha contribuição com meu código privado.'));
  const policy=el('a','Política de Privacidade');policy.href='privacidade.html#pesquisa';
  const [tokenLabel,token]=field('Código privado de gestão (guarde para atualizar ou excluir)','text',64);token.pattern='[a-f0-9]{64}';token.required=true;token.spellcheck=false;
  const gen=el('button','Gerar código para nova contribuição');gen.type='button';gen.onclick=()=>{if(!g.crypto||!crypto.getRandomValues){status.textContent='Este navegador não oferece geração segura.';return}token.value=makeToken();status.textContent='Guarde o código em local seguro antes de enviar.'};
  const save=el('button','Copiar código privado');save.type='button';save.onclick=async()=>{try{await navigator.clipboard.writeText(token.value);status.textContent='Código copiado.'}catch(_){token.focus();token.select();status.textContent='Copie o código selecionado manualmente.'}};
  const send=el('button','Contribuir voluntariamente');send.type='submit';
  const remove=el('button','Excluir minha contribuição');remove.type='button';
  form.append(note,mode,nicknameLabel,regLabel,tokenLabel,gen,save,consentLabel,policy,send,remove);
  async function api(action,payload){
    const url=new URL(endpoint);
    const options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'follow'};
    if(payload){options.method='POST';options.headers={'Content-Type':'text/plain;charset=UTF-8'};options.body=JSON.stringify({action,...payload})}
    else{url.searchParams.set('action',action);if(action==='stats'){url.searchParams.set('area',data.area);url.searchParams.set('version',VERSION)}}
    const r=await fetch(url,options);if(!r.ok)throw Error('Serviço indisponível.');const j=await r.json();if(!j.ok)throw Error(j.message||'Serviço indisponível.');return j;
  }
  function show(s){
    stats.replaceChildren(el('h4','Amostra de '+s.area),el('p',s.n+' contribuições aceitas por consistência formal (não verificadas pela banca).'),el('p',s.mean===null?'Média indisponível: amostra pequena.':'Média observada: '+s.mean.toLocaleString('pt-BR',{maximumFractionDigits:2})+'/80. Mediana: '+s.median+'. Desvio-padrão: '+s.sd.toLocaleString('pt-BR',{maximumFractionDigits:2})+'.'),el('p',s.passed===null?'Divisão do perfil suprimida para amostras pequenas.':s.passed+' atingiram todos os mínimos; '+(s.n-s.passed)+' não atingiram.'),el('p',s.estimateReason||'Estimativa indisponível.'));
    rank.replaceChildren(el('h4','Ranking extraoficial'),el('p','Somente participantes que autorizaram divulgação; posição não equivale à classificação oficial.'));
    if(!s.ranking.length){rank.append(el('p','Nenhuma participação pública.'));return}
    const wrap=el('div');wrap.className='scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Tabela de ranking');const t=el('table'),head=el('thead'),h=el('tr');
    ['Posição','Apelido','P1','P2','Total','Perfil'].forEach(x=>{const c=el('th',x);c.scope='col';h.append(c)});head.append(h);t.append(head);
    const body=el('tbody');
    s.ranking.forEach(r=>{const tr=el('tr');[r.rank===null?'—':r.rank,r.name,r.p1,r.p2,r.total,r.profile?'Atingiu':'Não atingiu'].forEach(x=>tr.append(el('td',String(x))));body.append(tr)});t.append(body);wrap.append(t);rank.append(wrap);
    if(s.rankingCount>s.ranking.length)rank.append(el('p','Exibidos '+s.ranking.length+' de '+s.rankingCount+' participantes públicos.'));
  }
  async function refresh(){
    const info=await api('status');
    if(!info.enabled||info.version!==VERSION){form.hidden=true;status.textContent='Pesquisa ainda não disponível para este gabarito.';return}
    show(await api('stats'));form.hidden=false;status.textContent='Estatísticas atualizadas. Você pode participar ou apenas consultar.';
  }
  view.onclick=async()=>{view.disabled=true;try{await refresh()}catch(_){status.textContent='Não foi possível consultar a pesquisa. A correção continua disponível.'}finally{view.disabled=false}};
  form.onsubmit=async ev=>{
    ev.preventDefault();if(!consent.checked||!form.reportValidity())return;
    send.disabled=true;remove.disabled=true;
    try{
      if(!g.crypto||!crypto.subtle||!g.TextEncoder)throw Error('Este navegador não suporta assinatura segura.');
      if(!/^[ABCDX]{80}$/.test(data.answers.join('')))throw Error('Confira as 80 respostas.');
      const proof=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('SEDUC-CE-2026|'+data.area+'|'+data.book+'|'+data.answers.join('')))));
      const now=data.sc[0],scores=[0,1,2,3,5].map(i=>now.rows[i].score);
      await api('join',{area:data.area,book:String(data.book),version:VERSION,proof,scores,token:token.value,registration:registration.value.trim(),nickname:pub.checked?nickname.value.trim():'',visibility:pub.checked?'public':'private',consent:CONSENT});
      registration.value='';consent.checked=false;await refresh();status.textContent='Contribuição recebida. Guarde seu código de gestão; consultar novamente não aumenta a amostra.';
    }catch(e){status.textContent=e.message+' Se o envio falhou, use o mesmo código para repetir.'}
    finally{send.disabled=false;remove.disabled=false}
  };
  remove.onclick=async()=>{if(!/^[a-f0-9]{64}$/.test(token.value)){status.textContent='Informe seu código privado de gestão.';return}if(!confirm('Excluir esta contribuição da pesquisa e do ranking?'))return;send.disabled=true;remove.disabled=true;try{await api('remove',{token:token.value});token.value='';consent.checked=false;await refresh();status.textContent='Contribuição removida da base ativa.'}catch(e){status.textContent=e.message}finally{send.disabled=false;remove.disabled=false}};
}
g.PCResearch={mount};
})(globalThis);

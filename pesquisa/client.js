'use strict';
(function(g){
const ENDPOINT='https://vbycxjrfmykclxwfreij.supabase.co/functions/v1/pc-research';
const VERSION='preliminar-2026-11-26', CONSENT='pesquisa-v2';
const AREAS={'AEE':[11477,174],'Arte-Educação':[2037,86],'Biologia':[6460,130],'Educação Física':[6929,190],'Filosofia':[1808,80],'Física':[2732,132],'Geografia':[4847,94],'História':[6999,98],'Língua Espanhola':[1064,96],'Língua Inglesa':[2756,100],'Língua Portuguesa':[10958,300],'Matemática':[8425,300],'Química':[4064,140],'Sociologia':[1728,80]};
const source='https://carreiraseducacao.com.br/noticias/concurso-seduc-ce-2026-inscricoes-deferidas-concorrencia-por-cargo-comunicado-305/';
const e=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};
const link=(text,href)=>{const a=e('a',text);a.href=href;return a};
const btn=(text,secondary=false)=>{const b=e('button',text,secondary?'secondary':undefined);b.type='button';return b};
const num=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:2});
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const tokenOK=x=>/^[a-f0-9]{64}$/.test(x);
function field(label,type,max){const l=e('label',label),i=e('input');i.type=type;i.maxLength=max;i.autocomplete='off';i.spellcheck=false;l.append(i);return [l,i]}
async function api(action,area,payload){
  const u=new URL(ENDPOINT),options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'};
  if(payload){options.method='POST';options.headers={'Content-Type':'text/plain;charset=UTF-8'};options.body=JSON.stringify({action,...payload})}
  else{u.searchParams.set('action',action);if(action==='stats'){u.searchParams.set('area',area);u.searchParams.set('version',VERSION)}}
  const controller=new AbortController();options.signal=controller.signal;const timeout=setTimeout(()=>controller.abort(),15000);
  try{const r=await fetch(u,options);const j=await r.json();if(!r.ok||!j.ok)throw Error(typeof j.message==='string'?j.message:'Serviço indisponível.');return j}
  finally{clearTimeout(timeout)}
}
function show(box,s){
  box.replaceChildren();
  box.append(e('h4','Estatísticas da amostra — '+s.area),e('p','Gabarito preliminar retificado em 26/11/2026. Participação voluntária; notas não verificadas pela banca.'));
  const metrics=e('div',undefined,'research-metrics');
  function metric(title,val){const m=e('div',undefined,'metric');m.append(e('span',title),e('strong',val));metrics.append(m)}
  metric('Provas distintas',num(s.n));metric('No ranking',num(s.rankingCount));
  if(AREAS[s.area]){metric('Inscrições deferidas (preliminar)',num(AREAS[s.area][0]));metric('Vagas imediatas',num(AREAS[s.area][1]));metric('Cobertura de inscritos',num(100*s.n/AREAS[s.area][0])+'%')}
  metric('Média da amostra',s.mean==null?'Indisponível':num(s.mean)+'/80');
  box.append(metrics);
  if(AREAS[s.area]){const note=e('p',undefined,'muted');note.append(document.createTextNode('Inscritos por área: levantamento do Comunicado 305/2026 (resultado preliminar), conforme '),link('Carreiras Educação',source),document.createTextNode('. Vagas: Edital 014/2026. Inscritos não equivalem a presentes.'));box.append(note)}
  if(s.mean==null)box.append(e('p','A média e demais medidas não são exibidas quando a amostra ou a proteção dos dados individuais é insuficiente.'));
  else box.append(e('p','Mediana: '+num(s.median)+' · Desvio-padrão: '+num(s.sd)+' pontos.'));
  box.append(e('p',s.passed==null?'Divisão por perfil indisponível para grupos pequenos.':num(s.passed)+' atingiram os sete mínimos; '+num(s.n-s.passed)+' não atingiram.'));
  const estimate=e('div',undefined,'research-preview-status');estimate.append(e('strong','Estimativa de nota de corte: indisponível'),e('p','Ainda não há base representativa e modelo validado para uma extrapolação responsável. A média observada não é nota de corte.'));box.append(estimate);
  box.append(e('h4','Ranking extraoficial'),e('p','Somente quem autorizou divulgação. Posição calculada entre participantes públicos habilitados; empates na nota compartilham posição. Não é classificação oficial.'));
  if(!Array.isArray(s.ranking)||!s.ranking.length){box.append(e('p','Nenhuma participação pública.'));return}
  const wrap=e('div',undefined,'scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Ranking extraoficial');const t=e('table'),head=e('thead'),hr=e('tr'),body=e('tbody');
  ['Posição','Nome ou apelido','P1','P2','Total','Perfil'].forEach(x=>{const c=e('th',x);c.scope='col';hr.append(c)});head.append(hr);t.append(head);
  s.ranking.forEach(r=>{const tr=e('tr');[r.rank==null?'—':r.rank,r.name,r.p1,r.p2,r.total,r.profile?'Atingiu':'Não atingiu'].forEach((v,i)=>{const td=e('td',String(v));if(i===5)td.className=r.profile?'good':'bad';tr.append(td)});body.append(tr)});
  t.append(body);wrap.append(t);box.append(wrap);
  if(s.rankingCount>s.ranking.length)box.append(e('p','Exibidas '+s.ranking.length+' de '+s.rankingCount+' participações públicas.','muted'));
}
function manage(parent,status,refresh){
  const details=e('details'),summary=e('summary','Retirar uma contribuição (mesmo com a coleta pausada)'),[l,i]=field('Código privado de gestão','password',64),remove=btn('Excluir minha contribuição',true);i.pattern='[a-f0-9]{64}';
  const note=e('p','Use o código que você guardou ao participar. Se não tiver o código, entre em contato pelo canal da Política de Privacidade. A exclusão retira o registro da base ativa.');
  details.append(summary,note,l,remove);parent.append(details);
  remove.onclick=async()=>{const tok=i.value.trim();if(!tokenOK(tok)){status.textContent='Informe o código privado de 64 caracteres.';return}if(!g.confirm('Retirar sua contribuição da pesquisa e do ranking?'))return;remove.disabled=true;try{await api('remove',null,{token:tok});i.value='';if(refresh)try{await refresh()}catch{}status.textContent='Solicitação concluída. Se havia uma contribuição com esse código, ela foi removida da base ativa.'}catch(err){status.textContent=err.message}finally{remove.disabled=false}};
}
function mount(container,data){
  if(!container||!data||!data.sc||!data.sc[0]||!Array.isArray(data.answers)||!AREAS[data.area])return;
  container.replaceChildren(e('p','PESQUISA VOLUNTÁRIA · SEDUC-CE 2026','eyebrow'),e('h3','Ajude a estimar a nota de corte'));
  container.append(e('p','Contribua para uma pesquisa de desempenho por disciplina. Você pode participar apenas das estatísticas, sem aparecer no ranking. Corrigir a prova e consultar a pesquisa continuam gratuitos, sem cadastro.'));
  const view=btn('Participar ou consultar estatísticas'),status=e('p','Nenhuma nota será enviada sem sua autorização.','research-preview-status'),stats=e('div'),form=e('form',undefined,'research-form');status.setAttribute('role','status');status.setAttribute('aria-live','polite');form.hidden=true;
  const nav=e('p');nav.append(link('Consultar ranking de outras disciplinas', 'ranking.html'),document.createTextNode(' · '),link('Privacidade da pesquisa','privacidade.html#pesquisa'));
  const skip=e('a','Continuar sem participar e ver recursos','flow-skip');skip.href='#recursos';container.append(view,status,nav,stats,form,skip);
  const intro=e('p','Você autoriza o envio da disciplina, caderno, pontuações por bloco, assinatura das respostas, código de gestão e, se informado, número de inscrição para controle de duplicidades. O número passa pelo servidor e recebe proteção HMAC; não fica armazenado em texto puro. Nenhum PDF, imagem ou sequência de respostas é enviado.');
  const fs=e('fieldset'),lg=e('legend','Escolha como participar');fs.append(lg);
  function radio(v,label){const l=e('label',undefined,'research-check'),i=e('input');i.type='radio';i.name='pcVisibility';i.value=v;l.append(i,document.createTextNode(label));fs.append(l);return i}
  const priv=radio('private','Somente estatísticas (recomendado para preservar sua privacidade)'),pub=radio('public','Estatísticas e ranking público');priv.checked=true;
  const [nl,nickname]=field('Nome ou apelido para divulgação pública','text',40);nl.hidden=true;
  function switchVisibility(){nl.hidden=!pub.checked;nickname.required=pub.checked;if(!pub.checked)nickname.value=''}
  pub.onchange=priv.onchange=switchVisibility;
  const [rl,reg]=field('Número de inscrição (opcional)','text',20);reg.inputMode='numeric';reg.pattern='[0-9]{0,20}';
  const regHelp=e('p','Ajuda a evitar duplicações. Você pode deixar em branco; o número nunca aparece no ranking.','muted');
  const [tl,token]=field('Código privado de gestão','text',64);token.required=true;token.pattern='[a-f0-9]{64}';token.setAttribute('autocapitalize','off');
  const tkHelp=e('p','Guarde este código antes de enviar. Ele permite atualizar ou retirar sua participação sem cadastro. Não divulgue o código. Se já participou, cole seu código anterior.','muted');
  const gen=btn('Gerar novo código',true),copy=btn('Copiar código',true);
  function newToken(){if(!g.crypto||!crypto.getRandomValues)throw Error('Este navegador não permite criar um código seguro.');token.value=hex(crypto.getRandomValues(new Uint8Array(32)))}
  gen.onclick=()=>{if(token.value&&!g.confirm('Gerar outro código? Use o anterior se já enviou esta prova.'))return;try{newToken();status.textContent='Novo código gerado. Guarde-o antes de contribuir.'}catch(err){status.textContent=err.message}};
  copy.onclick=async()=>{if(!tokenOK(token.value)){status.textContent='Gere ou informe um código válido.';return}try{await navigator.clipboard.writeText(token.value);status.textContent='Código copiado. Guarde-o em local seguro.'}catch{token.focus();token.select();status.textContent='Copie o código selecionado manualmente.'}};
  const l=e('label',undefined,'research-check'),consent=e('input');consent.type='checkbox';consent.required=true;l.append(consent,document.createTextNode(' Li a Política de Privacidade e autorizo voluntariamente o tratamento para a finalidade escolhida. Confirmo que tenho autorização para contribuir com esta prova e, se escolher o ranking, para divulgar o nome/apelido, notas e perfil.'));
  const policy=link('Ler Política de Privacidade antes de autorizar','privacidade.html#pesquisa');
  const send=e('button','Contribuir voluntariamente');send.type='submit';
  form.append(intro,fs,nl,rl,regHelp,tl,tkHelp,gen,copy,l,policy,send);
  async function refresh(){
    const info=await api('status');
    if(!info.enabled||info.version!==VERSION||info.consent!==CONSENT){form.hidden=true;stats.replaceChildren();status.textContent='Pesquisa temporariamente indisponível. Nenhuma nota foi enviada.';return false}
    show(stats,await api('stats',data.area));form.hidden=false;if(!token.value)try{newToken()}catch{}return true
  }
  view.onclick=async()=>{view.disabled=true;try{if(await refresh())status.textContent='Pesquisa atualizada. Escolha se deseja contribuir; consultar não altera a amostra.'}catch{form.hidden=true;status.textContent='Não foi possível consultar a pesquisa. Sua correção continua disponível.'}finally{view.disabled=false}};
  form.onsubmit=async ev=>{
    ev.preventDefault();if(!consent.checked||!form.reportValidity()||form.hidden)return;
    send.disabled=true;gen.disabled=true;view.disabled=true;
    try{
      if(!g.crypto||!crypto.subtle||!g.TextEncoder)throw Error('Este navegador não oferece assinatura segura.');
      if(!/^[ABCDX]{80}$/.test(data.answers.join('')))throw Error('Confira as 80 respostas.');
      const proof=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('SEDUC-CE-2026|'+data.area+'|'+data.book+'|'+data.answers.join('')))));
      const scores=[0,1,2,3,5].map(i=>data.sc[0].rows[i].score);
      const result=await api('join',null,{area:data.area,book:String(data.book),version:VERSION,proof,scores,token:token.value.trim(),registration:reg.value.trim(),nickname:pub.checked?nickname.value.trim():'',visibility:pub.checked?'public':'private',consent:CONSENT});
      reg.value='';consent.checked=false;
      try{await refresh()}catch{}
      status.textContent=(result.updated?'Contribuição atualizada sem duplicar.':'Contribuição registrada.')+' Guarde seu código privado; consultar novamente não aumenta a amostra.';
      if(container.isConnected)g.dispatchEvent(new CustomEvent('pc-research-contributed',{detail:{container,data}}));
    }catch(err){status.textContent=err.message+' Se necessário, tente novamente com o mesmo código de gestão.'}
    finally{send.disabled=false;gen.disabled=false;view.disabled=false}
  };
}
function standalone(container){
  if(!container)return;
  const label=e('label','Disciplina'),sel=e('select');for(const area of Object.keys(AREAS)){const opt=e('option',area);opt.value=area;sel.append(opt)}label.append(sel);
  const view=btn('Consultar ranking e estatísticas'),status=e('p','Selecione a disciplina. Não é necessário corrigir uma prova para consultar.','research-preview-status'),stats=e('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');container.append(label,view,status,stats);
  let request=0;
  async function refresh(){const seq=++request,area=sel.value;stats.replaceChildren();const cfg=await api('status');if(seq!==request)return;if(!cfg.enabled||cfg.version!==VERSION){status.textContent='Pesquisa temporariamente indisponível. Nenhuma nota é enviada ao consultar.';return}const s=await api('stats',area);if(seq!==request)return;show(stats,s);status.textContent='Estatísticas atualizadas; nenhuma contribuição foi enviada.'}
  view.onclick=async()=>{view.disabled=true;try{await refresh()}catch{status.textContent='Serviço indisponível. Tente novamente mais tarde.'}finally{view.disabled=false}};
  sel.onchange=()=>{request++;stats.replaceChildren();status.textContent='Disciplina selecionada. Clique para consultar.'};
  manage(container,status,refresh);
}
g.PCResearch={mount,standalone};
if(document.getElementById('researchStandalone'))standalone(document.getElementById('researchStandalone'));
})(globalThis);

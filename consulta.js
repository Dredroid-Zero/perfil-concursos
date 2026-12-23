'use strict';
(()=>{
const $=id=>document.getElementById(id);
const PDF='https://www.cev.uece.br/wp-content/uploads/2026/12/comunicado3612026cev.pdf';
const AREA_FILES={
'Arte-Educação':'arte-educacao','Atendimento Educacional Especializado':'atendimento-educacional-especializado',
'Biologia':'biologia','Educação Física':'educacao-fisica','Filosofia':'filosofia','Física':'fisica',
'Geografia':'geografia','História':'historia','Língua Espanhola':'lingua-espanhola',
'Língua Inglesa':'lingua-inglesa','Língua Portuguesa':'lingua-portuguesa','Matemática':'matematica',
'Química':'quimica','Sociologia':'sociologia'};
const cache=new Map();
const normalize=str=>str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');
const integer=n=>Number(n).toLocaleString('pt-BR');
const percent=(a,b)=>b?new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:1}).format(a/b):'—';
const dateBR=s=>s.split('-').reverse().join('/');
const text=(tag,value,cl)=>{const el=document.createElement(tag);if(value!=null)el.textContent=String(value);if(cl)el.className=cl;return el;};
const h=(tag,children,cl)=>{const el=text(tag,null,cl);for(const c of children)el.append(c);return el;};
const fmt=n=>Number.isFinite(n)?integer(n):'—';
const noBreak=s=>String(s||'').replace(/\s+/g,' ').trim();
function feedback(message,kind=''){const el=$('feedback');el.className=kind;el.textContent=message;}
async function digest(value){const b=new TextEncoder().encode(value);const arr=await crypto.subtle.digest('SHA-256',b);return Array.from(new Uint8Array(arr)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);}
async function areaData(area){
 if(cache.has(area))return cache.get(area);
 const slug=AREA_FILES[area];if(!slug)throw Error('Selecione uma disciplina válida.');
 const response=await fetch('dados/2026/'+slug+'.json',{cache:'no-cache'});
 if(!response.ok)throw Error('Os resultados oficiais desta disciplina ainda estão em preparação. Consulte o documento original da CEV/UECE.');
 const data=await response.json();
 if(!Array.isArray(data.registros)||!data.estatisticas||data.disciplina!==area)throw Error('A base de resultados não passou na validação.');
 cache.set(area,data);return data;
}
function metric(label,value){return h('div',[text('small',label),text('strong',value)],'metric');}
function row(label,value){return h('tr',[text('th',label),text('td',value)]);}
function chart(label,value,max,cl=''){
 const p=Math.max(0,Math.min(100,100*value/max));const root=text('div',null,'chartrow '+cl);
 const a=text('div',null,'textline');a.append(text('span',label),text('strong',value+' de '+max+' · '+percent(value,max)));
 const b=text('div',null,'track');b.setAttribute('role','img');b.setAttribute('aria-label',label+': '+value+' de '+max);
 const fill=text('span');fill.style.width=p+'%';b.append(fill);root.append(a,b);return root;
}
function pageLink(page,label){const a=text('a',label);a.href=PDF+'#page='+page;a.target='_blank';a.rel='noopener noreferrer';return a;}
function cutCategories(segment){
 const s=normalize(segment);const out=['Ampla'];
 if(s.includes('negro'))out.push('Negro');
 if(s.includes('pcd'))out.push('PcD');
 return out;
}
function cutRows(stats){const rows=[];
 for(const cat of ['Ampla','Negro','PcD']){const c=stats.cortes?.[cat];if(!c)continue;rows.push(row(cat,fmt(c.pontos)+' pontos · '+fmt(c.quantidade)+' habilitados'));}
 return rows;
}
function makeTable(items){const t=text('table',null,'report-table');const body=text('tbody');for(const item of items)body.append(item);t.append(body);return t;}
function buildResult(candidate,record,data){
 const st=data.estatisticas;
 const root=$('resultados');root.replaceChildren();
 const [eb,ap,lp,lid,p1,p2,total]=record.b;
 const profile=normalize(record.s)==='perfil';
 const enabled=profile&&normalize(record.h||'').startsWith('habilitado');
 const official=record.h || record.s;
 const pill=text('span',enabled?'Habilitado à prova prática':profile?'Perfil atingido · não habilitado':record.s,'pill '+(enabled?'good':'bad'));
 const intro=text('div',null,'result-head');
 const introText=text('div');
 introText.append(text('p','RESULTADO OFICIAL · '+data.disciplina,'overline'),text('h2',candidate.nome),text('p','Comunicado 361/2026 · Situação: '+official,'muted'));
 intro.append(introText,pill);root.append(intro);
 const cards=text('div',null,'metrics');cards.append(metric('Nota total',total+'/80'),metric('Conhecimentos básicos',p1+'/30'),metric('Conhecimentos específicos',p2+'/50'),metric('Posição geral',profile&&record.g?integer(record.g)+'º':'Não atribuída'));root.append(cards);
 const grid=text('div',null,'result-grid');
 const left=text('section');left.append(text('h3','Seu desempenho'));
 left.append(chart('Conhecimentos básicos (P1)',p1,30),chart('Conhecimentos específicos (P2)',p2,50,'secondary'),chart('Total da prova',total,80,'warm'));
 left.append(text('h3','Detalhamento dos acertos'));
 left.append(makeTable([
 row('Educação Brasileira (EB)',eb+'/8'),
 row('Administração Pública (AP)',ap+'/8'),
 row('Língua Portuguesa (LP)',lp+'/8'),
 row('Dados e Indicadores Educacionais (LID)',lid+'/6'),
 row('Conhecimentos específicos (P2)',p2+'/50')
 ]));
 const right=text('section');right.append(text('h3','Classificação e nota de corte'));
 right.append(text('p','A modalidade registrada para você é: '+noBreak(record.seg)+'.','muted'));
 right.append(makeTable(cutRows(st)));
 if(profile&&record.g){
  const ahead=Math.max(0,st.perfil-record.g);
  const summary=text('div',null,'callout');
  summary.append(text('strong','Você ficou à frente de '+percent(ahead,st.perfil)+' dos candidatos que atingiram o perfil mínimo em sua disciplina.'),
    text('p',integer(record.g-1)+' pessoas ficaram à sua frente e '+integer(ahead)+' ficaram atrás de você na classificação geral de quem atingiu o perfil.'));
  right.append(summary);
 }else{
  right.append(text('p','Sem ordem de classificação no Anexo II: candidatos eliminados ou faltosos não recebem posição geral na lista dos que atingiram o perfil.','fine'));
 }
 const available=cutCategories(record.seg);
 for(const category of available){
   const cut=st.cortes?.[category];if(!cut||cut.pontos==null)continue;
   const diff=cut.pontos-total;
   const alert=text('div',null,'callout');
   const title=category==='Ampla'?'Referência da ampla concorrência':'Referência de '+category;
   alert.append(text('strong',title));
   if(diff>0)alert.append(text('p','Faltaram '+diff+' acertos para alcançar os '+cut.pontos+' pontos do último habilitado nessa modalidade. Com '+(diff+1)+' acertos adicionais, a nota seria superior à nota de corte publicada.'));
   else if(diff===0)alert.append(text('p','Sua nota é igual à nota do último habilitado ('+cut.pontos+'). Nos empates, a ordem oficial depende dos critérios de desempate.'));
   else alert.append(text('p','Sua nota superou o corte nominal da modalidade em '+(-diff)+' pontos. A habilitação efetiva continua sendo a situação registrada na lista oficial.'));
   right.append(alert);
 }
 grid.append(left,right);root.append(grid);
 const statsTitle=text('h3','Como foi a concorrência em '+data.disciplina);root.append(statsTitle);
 const stCards=text('div',null,'metrics');
 stCards.append(metric('Candidatos listados',integer(st.candidatos)),metric('Atingiram o perfil',integer(st.perfil)),metric('Não atingiram o perfil',integer(st.eliminadosPerfil)),metric('Habilitados à prova prática',integer(st.habilitados)));
 root.append(stCards);
 const context=text('p','Entre os '+integer(st.perfil)+' candidatos que atingiram o perfil mínimo, '+integer(st.naoHabilitados)+' não foram habilitados para a prova prática. '+integer(st.faltaram)+' candidatos faltaram à prova. As contagens incluem todas as modalidades da disciplina.','muted');
 root.append(context);
 const guidance=text('section',null,'callout');guidance.append(text('h3','Onde havia mais espaço para melhorar'));
 if(!profile||total===0)guidance.append(text('p','Não é possível calcular uma simulação de classificação com base em uma prova não realizada ou em eliminação administrativa. Verifique o motivo oficial e o edital.'));
 else {
  const low=p2/50<p1/30;
  guidance.append(text('p',low?'Seu percentual foi menor em Conhecimentos Específicos ('+percent(p2,50)+') do que em Básicos ('+percent(p1,30)+'). Essa é a parte com maior margem de melhoria, mas o resultado por tópico depende de examinar o caderno e suas respostas.':'Seu percentual foi menor em Conhecimentos Básicos ('+percent(p1,30)+') do que em Específicos ('+percent(p2,50)+'). Rever essa parte pode ajudar, mas somente o caderno corrigido identifica as questões erradas.'));
  guidance.append(text('p','Simular mais acertos mostra o que mudaria na pontuação, não altera seu resultado oficial nem reproduz automaticamente os critérios de desempate.'));
 }
 root.append(guidance);
 const sources=text('p',null,'fine');
 sources.append('Conferência no documento: ',pageLink(record.pagina,'Anexo I, página '+record.pagina));
 if(record.pagina2)sources.append(' · ',pageLink(record.pagina2,'Anexo II, página '+record.pagina2));
 root.append(sources);
 const actions=text('div',null,'result-actions no-print');
 const correct=text('button','Corrigir minha prova e analisar erros','button');
 correct.type='button';
 correct.onclick=()=>{
   try{sessionStorage.setItem('pc:consulta-oficial',JSON.stringify({disciplina:data.disciplina,pontuacao:total,p1,p2,segmento:record.seg,habilitado:enabled,cortes:st.cortes,situacao:official}));}catch{}
   location.href='corrigir.html';
 };
 const print=text('button','Imprimir ou salvar em PDF','button secondary');print.type='button';print.onclick=()=>window.print();
 actions.append(correct,print);root.append(actions);
 root.hidden=false;root.scrollIntoView({behavior:'smooth',block:'start'});
}
$('consultaForm').addEventListener('submit',async ev=>{
 ev.preventDefault();const button=$('pesquisar');
 const candidate={nome:noBreak($('nome').value),nascimento:$('nascimento').value,disciplina:$('disciplina').value};
 $('resultados').hidden=true;
 if(!candidate.nome||!candidate.nascimento||!AREA_FILES[candidate.disciplina]){feedback('Preencha os três campos para consultar.','error');return;}
 button.disabled=true;feedback('Consultando os registros oficiais…');
 try{
  const data=await areaData(candidate.disciplina);
  const hash=await digest(normalize(candidate.disciplina)+'|'+normalize(candidate.nome)+'|'+dateBR(candidate.nascimento));
  const matches=data.registros.filter(r=>r.k===hash||r.k2===hash);
  if(!matches.length){feedback('Nenhum registro corresponde exatamente aos três dados. Confira a grafia e a data na publicação oficial. Se o documento contiver uma grafia diferente, a busca poderá não localizar seu nome.','error');return;}
  if(matches.length>1){feedback('Foram encontrados registros idênticos. Confira os dados diretamente na lista oficial para evitar confusão.','error');return;}
  buildResult(candidate,matches[0],data);feedback('Resultado localizado e conferido com a base do comunicado.','success');
 }catch(err){feedback(err.message||'Não foi possível consultar os dados oficiais.','error');}
 finally{button.disabled=false;}
});
})();

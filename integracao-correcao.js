'use strict';
(function(){
  const storageKey='pc:consulta-oficial';
  const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  function element(tag,content,className){
    const n=document.createElement(tag);if(content!==null)n.textContent=content;
    if(className)n.className=className;return n;
  }
  window.addEventListener('pc-prova-corrigida',event=>{
    let official=null;
    try{official=JSON.parse(sessionStorage.getItem(storageKey)||'null');}catch{}
    if(!official)return;
    const mapped=event.detail.area==='AEE'?'Atendimento Educacional Especializado':event.detail.area;
    if(normalize(mapped)!==normalize(official.disciplina))return;
    const output=document.getElementById('results');
    if(!output)return;
    document.getElementById('integracao-resultado-oficial')?.remove();
    const item=element('section',null,'panel');item.id='integracao-resultado-oficial';
    item.style.margin='18px 0';item.style.borderColor='var(--accent,#174f91)';
    item.append(element('p','SUA CONSULTA OFICIAL + SIMULACAO DA PROVA','eyebrow'),
                element('h3','Como seus acertos se comparam à classificação publicada'));
    const actual=event.detail.total;
    item.append(element('p','O comunicado oficial registra '+official.pontuacao+' acertos (P1: '+official.p1+'; P2: '+official.p2+'). O corretor histórico calculou '+actual+' acertos com o gabarito disponível no módulo. '+(actual===official.pontuacao?'Os totais coincidem, mas isso não valida cada questão nem confirma o gabarito definitivo.':'As pontuações divergem; confira o gabarito definitivo e as questões anuladas antes de interpretar os erros.'),'muted'));
    const base=official.cortes?.Ampla?.pontos;
    if(Number.isFinite(base)){
      const delta=Math.max(0,base-actual);
      item.append(element('p','Referência de ampla concorrência: '+base+'/80. Com o resultado simulado neste corretor, seriam necessários '+delta+' acertos adicionais para alcançar a mesma nota. Um empate pode não garantir habilitação; o resultado oficial não muda.','note'));
    }
    const textGuide=event.detail.p2/50<event.detail.p1/30
      ? 'No cálculo do corretor, sua maior margem proporcional de melhoria está em conhecimentos específicos. Veja a tabela de questões incorretas para descobrir quais itens revisar.'
      : 'No cálculo do corretor, sua maior margem proporcional de melhoria está em conhecimentos básicos. Veja as questões incorretas e o desempenho por área para organizar o estudo.';
    item.append(element('p',textGuide));
    item.append(element('p','A análise individual de conteúdos só é possível quando cada questão está associada ao tema correspondente. O sistema não deve inventar o assunto de itens que ainda não estão catalogados.','muted'));
    const a=element('a','Voltar para a consulta oficial','button secondary');a.href='./';item.append(a);
    const anchor=output.querySelector('#resultTitle');
    if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(item,anchor.nextSibling);
    else output.prepend(item);
  });
})();

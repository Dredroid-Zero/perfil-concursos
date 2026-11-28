'use strict';
// Modelo exploratório — não é inferência probabilística de amostra voluntária.
// Não publicar sem dados oficiais verificados, revisão e validação externa.
(function(g){
function estimate({scores,inscritos,limite,reviewed=false}){
  if(!reviewed||!Array.isArray(scores)||!Number.isInteger(inscritos)||!Number.isInteger(limite)||limite<1||inscritos<=limite)return {available:false,reason:'Dados ou revisão insuficientes'};
  if(!scores.every(x=>x===-1||(Number.isInteger(x)&&x>=40&&x<=80)))return {available:false,reason:'Amostra inválida'};
  const n=scores.length,required=Math.max(200,Math.ceil(20*.85*inscritos/limite));
  if(n<required)return {available:false,n,required,reason:'Amostra insuficiente'};
  // -1 = não atingiu o perfil; inclui todos os presentes participantes no denominador.
  const tail=s=>scores.filter(x=>x>=s).length/n;
  function cut(a,w,e){
    let c=null;
    for(let s=40;s<=80;s++){
      const f=Math.max(0,Math.min(1,tail(s)+e)),p=f/(w*(1-f)+f);
      if(inscritos*a*p>=limite)c=s;
    }
    return c;
  }
  const central=cut(.75,1,0);
  if(central===null||scores.filter(x=>x>=central).length<20)return {available:false,n,required,reason:'Cauda competitiva insuficiente'};
  // DKW: banda simultânea apenas sob hipótese de observações iid.
  // Viés de adesão não estimado: multiplicadores ilustrativos, não calibrados.
  const eps=Math.sqrt(Math.log(40)/(2*n)),scenarios=[];
  for(const a of [.65,.75,.85])for(const w of [.75,1,1.5])for(const e of [-eps,0,eps])scenarios.push(cut(a,w,e));
  if(scenarios.some(x=>x===null))return {available:false,n,required,reason:'Faixa de sensibilidade não delimitada'};
  const low=Math.min(...scenarios),high=Math.max(...scenarios);
  if(high-low>10)return {available:false,n,required,reason:'Incerteza excessiva'};
  return {available:true,n,required,central,low,high,assumptions:{attendance:[.65,.85],participationRatio:[.75,1.5],iidBand:eps},label:'Faixa de sensibilidade condicional, não intervalo de confiança populacional'};
}
g.PCResearchModel={estimate};
})(globalThis);

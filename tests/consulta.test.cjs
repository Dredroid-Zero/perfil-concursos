const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const areas = ['arte-educacao','atendimento-educacional-especializado','biologia',
'educacao-fisica','filosofia','fisica','geografia','historia','lingua-espanhola',
'lingua-inglesa','lingua-portuguesa','matematica','quimica','sociologia'];
for (const slug of areas) test('Coerencia da base: '+slug,()=>{
  const file = path.join(__dirname,'..','dados','2026',slug+'.json');
  const {registros,estatisticas:st} = JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(registros.length,st.candidatos);
  assert.equal(registros.filter(x=>x.s==='Perfil').length,st.perfil);
  assert.equal(registros.filter(x=>x.h?.startsWith('Habilitado')).length,st.habilitados);
  assert.equal(registros.filter(x=>Number.isInteger(x.g)).length,st.perfil);
  assert.equal(new Set(registros.map(x=>x.k)).size,registros.length);
  assert.equal(new Set(registros.filter(x=>x.g).map(x=>x.g)).size,st.perfil);
  for (const r of registros) {
    const [eb,ap,lp,lid,p1,p2,total]=r.b;
    assert.equal(eb+ap+lp+lid,p1);assert.equal(p1+p2,total);
    assert.ok(total>=0&&total<=80);
    assert.ok(/^[0-9a-f]{32}$/.test(r.k));
    assert.ok(typeof r.nome==='string'&&r.nome.trim().length>2);
    assert.ok(/^[0-9a-f]{32}$/.test(r.nh));
    assert.ok(!('nascimento' in r)&&!('pedido' in r));
  }
});
test('Referencia matematica (pseudonimizada)',()=>{
  const m=JSON.parse(fs.readFileSync(path.join(__dirname,'..','dados','2026','matematica.json'),'utf8'));
  assert.equal(m.estatisticas.candidatos,8425);
  assert.equal(m.estatisticas.perfil,4521);
  assert.equal(m.estatisticas.habilitados,511);
  assert.equal(m.estatisticas.cortes.Ampla.pontos,57);
  const target=m.registros.find(r=>r.k==='30a6f962d8c74676d4b10de748bed31c');
  assert.ok(target);
  assert.deepEqual(target.b,[8,4,7,6,25,24,49]);
  assert.equal(target.g,1904);
  assert.equal(target.h,'Não habilitado');
  assert.match(target.nome,/Andre Luiz Raulino da Silva/i);
  assert.ok(m.registros.some(r=>r.nome.toLowerCase().includes('andre')));
  assert.ok(m.registros.some(r=>r.nh===target.nh));
});

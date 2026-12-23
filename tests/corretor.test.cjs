const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function load(file){const ctx={};ctx.globalThis=ctx;vm.runInNewContext(read(file),ctx);return ctx;}
test('motor corrente calcula somente acertos efetivos e X publicado',()=>{
 const {MOTOR}=load('motor.js');
 assert.equal(typeof MOTOR.calc,'function');
 assert.equal('minimum' in MOTOR,false);
 assert.equal('details' in MOTOR,false);
 const key='A'.repeat(79)+'X';
 const wrong=Array(80).fill('B');
 const result=MOTOR.calc(key,wrong);
 assert.equal(result.total,1);
 assert.equal(result.annulled,1);
 assert.equal(result.profile,false);
 const right=Array(79).fill('A').concat('B');
 const full=MOTOR.calc(key,right);
 assert.equal(full.total,80);
 assert.equal(full.profile,true);
});
test('gabaritos preservados e fundamentos hipoteticos fora do codigo carregado',()=>{
 const {BASE}=load('data.js');
 assert.equal(Object.keys(BASE.areas).length,14);
 assert.equal('resources' in BASE,false);
 for(const [area,val] of Object.entries(BASE.areas))for(const [book,key] of Object.entries(val.keys)){
  assert.match(key,/^[ABCDX]{80}$/,'Gabarito '+area+' '+book);
 }
});
test('interface de correção conserva identidade sem cenários de recurso',()=>{
 const site=read('corrigir.html'),js=read('app.js');
 assert.match(site,/id="downloadProof"/);
 assert.match(site,/id="downloadReport"/);
 assert.match(site,/id="detail"/);
 assert.match(site,/footer-author/);
 assert.match(site,/reembolsos\.html/);
 assert.doesNotMatch(site,/id="recursos"|id="cenarios"|id="minimumTable"|Possível recurso/);
 assert.doesNotMatch(js,/M\.minimum|M\.details|resourcesFor|drawText\('\?'\)/);
 assert.match(js,/M\.calc\(key,answers\)/);
 assert.match(js,/pc-prova-corrigida/);
});
test('pagina inicial usa identidade historica e filtros opcionais',()=>{
 const site=read('index.html');
 assert.match(site,/visual\.css/);
 assert.match(site,/footer-author/);
 assert.match(site,/id="supportKey"/);
 assert.match(site,/id="disciplina"[^>]+required/);
 assert.match(site,/id="linhasResultados"/);
 assert.match(site,/data-sort="nome"/);
 assert.match(site,/data-sort="total"/);
 assert.match(site,/data-sort="geral"/);
 assert.match(site,/id="nascimento"/);
 assert.doesNotMatch(site,/id="nome"[^>]*required/);
 assert.doesNotMatch(site,/id="nascimento"[^>]*required/);
});

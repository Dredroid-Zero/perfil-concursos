#!/usr/bin/env python3
"""Extrai dados oficiais por disciplina dos Anexos I e II do Comunicado 361.
Nomes (publicados pela CEV) são indexados para busca parcial. Datas de nascimento
não são exibidas nos JSONs: apenas o resumo SHA-256 de cada data é disponibilizado
para o filtro por dia (pseudonimização, não anonimização). Não incluir CPF.
"""
import argparse, bisect, collections, hashlib, json, re, unicodedata
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import fitz

AREAS = ['Arte-Educação','Atendimento Educacional Especializado','Biologia',
         'Educação Física','Filosofia','Física','Geografia','História',
         'Língua Espanhola','Língua Inglesa','Língua Portuguesa','Matemática',
         'Química','Sociologia']
C1 = [('nome',42,147),('cargo',147,264),('nasc',264,310),('eb',310,323),
      ('ap',323,335),('lp',335,349),('lid',349,358.7),('p1',358.7,372),
      ('p2',372,393),('total',393,405),('cond',405,444),
      ('segmento',444,516),('situacao',516,581)]
C2 = [('nome',41,129),('cargo',129,224),('cond',224,267),('nasc',267,303),
      ('segmento',303,357),('eb',357,369),('ap',369,380),('lp',380,394),
      ('lid',394,403),('p1',403,415),('p2',415,436),('total',436,452),
      ('geral',452,485),('negro',485,502.7),('pcd',502.7,510.5),
      ('situacao',510.5,583)]
NUMS = ('eb','ap','lp','lid','p1','p2','total','geral','negro','pcd')
REGEX_DATE = re.compile(r'\d{2}/\d{2}/\d{4}')
REGEX_ID = re.compile(r'\d{1,5}')
REGEX_NUM = re.compile(r'\d+')
def norm(s):
    return ' '.join(''.join(c for c in unicodedata.normalize('NFD',s.lower())
        if unicodedata.category(c)!='Mn').split())
LOOKUP = {norm('Professor de '+a):a for a in AREAS}
def parse_page(page,anexo,pageno):
    words=page.get_text('words')
    dates=[w for w in words if REGEX_DATE.fullmatch(w[4]) and 260<=w[0]<=310 and 30<w[1]<793]
    anchors=sorted((w[1],w[4]) for w in words
        if 17<=w[0]<=40 and 30<w[1]<793 and REGEX_ID.fullmatch(w[4])
        and any(abs(w[1]-d[1])<4 for d in dates))
    if not anchors:return []
    ys=[x[0] for x in anchors]; grouped=[[] for _ in anchors]
    for w in words:
        x,y=w[0],w[1]
        if x<41 or x>585 or y<30 or y>798:continue
        j=bisect.bisect_left(ys,y)
        options=[k for k in (j-1,j) if 0<=k<len(anchors)]
        if not options:continue
        closest=min(options,key=lambda k:abs(ys[k]-y))
        if abs(ys[closest]-y)<17:grouped[closest].append(w)
    cols=C1 if anexo==1 else C2
    result=[]
    for (y,pedido),group in zip(anchors,grouped):
        row={'pedido':pedido,'pagina':pageno}
        for key,lo,hi in cols:
            candidates=sorted((w for w in group if lo<=w[0]<hi and abs(w[1]-y)<12),
                key=lambda w:(round(w[1]/3)*3,w[0]))
            if key in NUMS:
                near=[w for w in candidates if abs(w[1]-y)<3 and REGEX_NUM.fullmatch(w[4])]
                row[key]=int(near[0][4]) if near else None
            else:
                row[key]=' '.join(w[4] for w in candidates).strip()
        if not REGEX_DATE.fullmatch(row['nasc']):continue
        if not all(isinstance(row.get(k),int) for k in ('eb','ap','lp','lid','p1','p2','total')):raise ValueError('Numeros ausentes no pedido '+pedido)
        if row['p1']!=sum(row[k] for k in ('eb','ap','lp','lid')) or row['p1']+row['p2']!=row['total']:
            raise ValueError('Notas inconsistentes no pedido '+pedido)
        row['disciplina']=LOOKUP.get(norm(row['cargo']))
        if row['disciplina']:result.append(row)
    return result
def batch(args):
    path,start,end=args;doc=fitz.open(str(path));one=[];two=[]
    for p in range(start,end):
        if 2<=p<=1370:one+=parse_page(doc[p],1,p+1)
        elif p>=1371:two+=parse_page(doc[p],2,p+1)
    return one,two
def main():
    arg=argparse.ArgumentParser();arg.add_argument('pdf',type=Path);arg.add_argument('destino',type=Path)
    a=arg.parse_args(); a.destino.mkdir(parents=True,exist_ok=True)
    doc=fitz.open(str(a.pdf))
    bounds=[(a.pdf,start,min(start+160,len(doc))) for start in range(0,len(doc),160)]
    one=[];two=[]
    with ProcessPoolExecutor(max_workers=8) as pool:
        for oi,ti in pool.map(batch,bounds):one+=oi;two+=ti
    print('Anexos I/II:',len(one),len(two),flush=True)
    if len(one)<70000 or len(two)<50000:raise ValueError('Extracao incompleta')
    by_one={r['pedido']:r for r in one};by_two={r['pedido']:r for r in two}
    if len(by_one)!=len(one) or len(by_two)!=len(two):raise ValueError('Pedidos duplicados')
    if any(k not in by_one for k in by_two):raise ValueError('Candidatos do Anexo II ausentes no I')
    first_profiles={r['pedido'] for r in one if norm(r['situacao'])=='perfil'}
    second_ids=set(by_two)
    print('Perfil I:',len(first_profiles),'II:',len(second_ids),'I sem II:',len(first_profiles-second_ids),'II sem perfil I:',len(second_ids-first_profiles),flush=True)
    print('Exemplos I sem II:',[(k,by_one[k]['situacao'],by_one[k]['pagina']) for k in sorted(first_profiles-second_ids)[:12]],flush=True)
    print('Exemplos II sem perfil I:',[(k,by_one[k]['situacao'],by_one[k]['pagina'],by_two[k]['pagina']) for k in sorted(second_ids-first_profiles)[:12]],flush=True)
    # Se a celula de situacao do Anexo I vier visualmente vazia, o proprio
    # Anexo II comprova o perfil daquele pedido. Nunca inferir outras situacoes.
    for k in second_ids-first_profiles:
        if by_one[k]['situacao'].strip():
            raise ValueError('Situacao conflitante entre os anexos no pedido '+k)
        by_one[k]['situacao']='Perfil'
    if first_profiles-second_ids:
        raise ValueError('Perfil I ausente no Anexo II')
    bad_names=[k for k in by_two if norm(by_one[k]['nome'])!=norm(by_two[k]['nome'])]
    print('Nomes diferentes entre anexos:',len(bad_names),'de',len(two),flush=True)
    # Pequenas divergencias de composicao de nomes sao registradas para revisao.\n    # Os pedidos continuam associados pela chave unica publicada pela CEV.
    if by_one['874']['total']!=49 or by_two['874']['geral']!=1904:
        raise ValueError('Caso de referencia de Matematica nao confere')
    per_disc_i=collections.defaultdict(list);per_disc_ii=collections.defaultdict(list)
    for r in one:per_disc_i[r['disciplina']].append(r)
    for r in two:per_disc_ii[r['disciplina']].append(r)
    all_stats={}
    for area in AREAS:
        first=per_disc_i[area];ranked=per_disc_ii[area]
        tally=collections.Counter(norm(r['situacao']) for r in first)
        enabled=[r for r in ranked if norm(r['situacao']).startswith('habilitado')]
        cuts={}
        for cat in ('Ampla','Negro','PcD'):
            eligible=[r for r in enabled if norm(r['situacao']).endswith('('+norm(cat)+')')]
            cuts[cat]={'quantidade':len(eligible),'pontos':min((r['total'] for r in eligible),default=None),
                       'ultimoGeral':max((r['geral'] for r in eligible),default=None)}
        dist=collections.Counter(r['total'] for r in ranked)
        stats={'candidatos':len(first),'perfil':tally['perfil'],
               'eliminadosPerfil':tally['eliminado (perfil)'],
               'faltaram':tally['faltou'],
               'outrasEliminacoes':len(first)-tally['perfil']-tally['eliminado (perfil)']-tally['faltou'],
               'habilitados':len(enabled),'naoHabilitados':len(ranked)-len(enabled),
               'cortes':cuts,'distribuicao':dict(sorted(dist.items()))}
        all_stats[area]=stats
        records=[]
        for r in first:
            key=hashlib.sha256((norm(area)+'|'+norm(r['nome'])+'|'+r['nasc']).encode('utf8')).hexdigest()[:32]
            obj={'k':key,'nome':r['nome'],
                 'nh':hashlib.sha256(('nascimento|'+r['nasc']).encode('utf8')).hexdigest()[:32],
                 'b':[r[k] for k in ('eb','ap','lp','lid','p1','p2','total')],
                 'seg':r['segmento'],'s':r['situacao'],'pagina':r['pagina']}
            if r['pedido'] in by_two:
                rt=by_two[r['pedido']]
                if norm(rt['nome'])!=norm(r['nome']):
                    obj['k2']=hashlib.sha256((norm(area)+'|'+norm(rt['nome'])+'|'+r['nasc']).encode('utf8')).hexdigest()[:32]
                obj.update({'g':rt['geral'],'n':rt['negro'],'d':rt['pcd'],
                            'h':rt['situacao'],'pagina2':rt['pagina']})
            records.append(obj)
        output={'disciplina':area,'versao':'Comunicado 361/2026','estatisticas':stats,
                'registros':records}
        slug=norm(area).replace(' ','-')
        (a.destino/(slug+'.json')).write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (a.destino/'manifest.json').write_text(json.dumps({'versao':'361/2026','anexoI':len(one),
        'anexoII':len(two),'disciplinas':AREAS},ensure_ascii=False,indent=2),encoding='utf-8')
    (a.destino/'auditoria.json').write_text(json.dumps(all_stats,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Matematica:',all_stats['Matemática'],flush=True)
if __name__=='__main__':main()

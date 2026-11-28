# Perfil Concursos — v0.3 (versão de testes)

Site gratuito, estático e independente para o concurso SEDUC-CE 2026. Sem Vercel, cadastro, ranking, painel administrativo, coleta de pontuações ou banco de candidatos.

## Publicar
Em Settings > Pages, escolha Deploy from a branch, main, / (root) e Save. O endereço esperado é https://dredroid-zero.github.io/perfil-concursos/.

## Arquivos
- index.html: interface responsiva e fluxo reorganizado
- visual.css e theme.js: tema claro/escuro, acessibilidade visual e preferência local de tema
- app.js: leitura local de PDF e imagem, revisão humana, relatório e PDFs
- motor.js: sete critérios eliminatórios, cenários acumulados e número mínimo de anulações
- data.js: 56 gabaritos preliminares do PDF fornecido (republicação de 26/11/2026), base inicial de recursos
- maps.js: coordenadas aproximadas de rótulos das quatro provas de referência, identificadas por SHA-256, sem dados de candidatos
- privacidade.html e termos.html: documentos preliminares

## Limites e testes antes de divulgar
- Conferir gabaritos com a banca e atualizar data.js quando houver retificação. Fonte: https://www.cev.uece.br/concursoseduc2026/.
- A análise de recursos é uma base inicial para quatro cadernos, não exaustiva. Sem análise cadastrada não significa sem questões contestáveis. A força da fundamentação não é probabilidade de anulação.
- Confirmar leitura de todas as 80 respostas, disciplina e caderno. Verificar os círculos, setas, X e interrogações nos PDFs. O aplicativo recusa uma anotação quando não localiza todas as alternativas.
- Testar OCR e exportação em navegadores reais e no celular. Dependências externas baixadas sob demanda: PDF.js 4.10.38, Tesseract.js 5.1.1 e PDF-lib 1.17.1. Sem conexão, a leitura automática e os downloads podem não funcionar. Conferir licenças e integridade das dependências antes do lançamento.
- Teste de referência Matemática 2: 8, 3, 7, 6, P1 24, P2 22, total 46.
- Não há armazenamento persistente de respostas no aplicativo. Apenas a preferência de tema pode ser guardada localmente. GitHub/CDNs podem registrar metadados técnicos. Nunca publique documentos de candidatos no repositório.
- Antes de divulgação definitiva, identificar responsável e canal privado de contato, revisar documentos jurídicos e fazer auditoria de segurança/acessibilidade. Não há certificação de conformidade LGPD ou WCAG.

## Créditos
Idealização e desenvolvimento: André Luiz Raulino da Silva (Dredroid-Zero).

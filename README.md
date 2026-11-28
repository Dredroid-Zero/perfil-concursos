# Perfil Concursos

Ferramenta gratuita e independente de correção de provas objetivas do concurso SEDUC-CE 2026.

**Acesse:** https://dredroid-zero.github.io/perfil-concursos/

## Como usar

1. Selecione o PDF original do seu caderno de prova.
2. Cole a captura de tela do espelho de respostas com Ctrl+V ou selecione um arquivo PNG, JPG ou WebP.
3. Confira as 80 respostas reconhecidas, a disciplina e o caderno.
4. Calcule o resultado, consulte o desempenho e as simulações de anulação e baixe a prova marcada e o relatório.

A correção utiliza os 56 gabaritos oficiais preliminares das 14 disciplinas e os sete critérios mínimos do edital. A análise de possíveis recursos abrange os cadernos que já foram revisados e não é exaustiva. A força da fundamentação não representa probabilidade de deferimento. Atingir o perfil não garante convocação.

## Funcionamento

Os arquivos são processados no navegador. Não é necessário criar conta. O corretor não envia respostas ou pontuações automaticamente. A pesquisa opcional usa API e armazenamento privado separados, somente após consentimento. A preferência de tema pode ser salva no navegador. A hospedagem e as bibliotecas externas podem registrar metadados técnicos. Consulte a [Política de privacidade](privacidade.html) e os [Termos de uso](termos.html).

Fonte oficial: https://www.cev.uece.br/concursoseduc2026/

## Desenvolvimento

- HTML, CSS e JavaScript; hospedagem estática no GitHub Pages.
- PDF.js 4.10.38, Tesseract.js 5.1.1 e PDF-lib 1.17.1, carregados sob demanda.
- `data.js`: gabaritos e fundamentos de recursos.
- `motor.js`: pontuação, critérios eliminatórios e cenários de anulação.
- `maps.js`: coordenadas de rótulos dos cadernos de referência, sem respostas de candidatos.

A validação visual dos PDFs, os testes de acessibilidade e a atualização dos gabaritos conforme retificações oficiais são etapas de manutenção. A ferramenta não possui certificação de conformidade LGPD ou WCAG.

## Créditos

Idealização e desenvolvimento: [André Luiz Raulino da Silva](https://www.linkedin.com/in/andr%C3%A9-luiz-raulino-da-silva-852403435).

[LinkedIn](https://www.linkedin.com/in/andr%C3%A9-luiz-raulino-da-silva-852403435) · [Currículo Lattes](https://busca-cv-lattes.cnpq.br/curriculo/0184270815360571)

## Versionamento

Versão pública atual: **1.1.1** (28/11/2026).

A cada nova publicação, atualizar a metatag `app-version`, o número visível no rodapé da ferramenta, os parâmetros de cache dos arquivos modificados e a versão exibida na página inicial do domínio (`Dredroid-Zero/dredroid-zero.github.io`). O relatório PDF utiliza a versão da metatag. Incrementar o último componente para correções, o segundo para funcionalidades novas e o primeiro para mudanças estruturais incompatíveis. Registrar as alterações no histórico abaixo.

### 1.0.0 — 28/11/2026

- Primeira versão pública numerada, com correção, conferência de respostas, relatórios e análise parcial de recursos.
- Remoção dos avisos de fase beta e identificação da versão no rodapé e no relatório PDF.

### 1.0.1 — 28/11/2026

- Aviso de direitos autorais nos dois sites e condições de uso dos elementos próprios, sem alterar o acesso gratuito.
- Arquivo `LICENSE` com ressalvas às permissões legais, aos Termos de Serviço do GitHub e às licenças de terceiros.

### 1.0.2 — 28/11/2026

- Revisão de privacidade, termos, apoio voluntário e devoluções, controle da preferência local de tema e avisos de acessibilidade.
- Sem analytics, anúncios ativos, coleta coletiva ou alterações de gabarito.
- Auditoria estática registrada em AUDITORIA.md; não constitui certificação jurídica ou WCAG.

### 1.0.3 — 28/11/2026

- Aviso informativo de preparação da pesquisa estatística e ranking após a correção, sem formulário, coleta ou requisições à API.
- Código experimental de integração em `pesquisa/`. Ativação depende de implantação do Apps Script pelo proprietário, validação real e atualização das políticas. Nenhuma estimativa publicada.

### 1.1.0 — 28/11/2026

- Integração com Supabase PostgreSQL na região de São Paulo; consulta ao ranking, participação opcional, controle de duplicidades e retirada com código privado.
- A ativação é controlada no servidor. Estimativa de corte permanece bloqueada até validação estatística. Políticas atualizadas para a coleta opcional. Sem alterações em gabaritos ou motor de cálculo.

### 1.1.1 — 28/11/2026

- Fluxo guiado: após validação dos arquivos, avanço para conferência de disciplina/caderno; OCR iniciado apenas por ação do usuário; revisão com pendências ou confirmação direta quando todas as respostas estiverem preenchidas, sem dispensar a conferência.
- Resultado reorganizado: nota, prova corrigida, desempenho por matéria, ranking/pesquisa, recursos, cenários e relatório. Atalhos de apoio voluntário e retorno ao resultado.
- Sem alteração de gabaritos, motor, modelo estatístico, banco de dados, consentimento ou valores Pix.

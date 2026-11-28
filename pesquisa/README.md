# Pesquisa estatística e ranking — preparação da versão 1.1.0

**Ainda não ativa.** Nenhum dado de candidatos deve ser enviado até a implantação, verificação de segurança, atualização da política de privacidade e aprovação da integração. O site atual permanece na 1.0.2.

## Instalação vinculada à planilha privada
1. Na planilha privada criada para o projeto, abra Extensões > Apps Script.
2. Substitua o código padrão por todo o conteúdo de Code.gs. Salve.
3. Execute setupResearch no editor, conferindo as permissões solicitadas. Execute selfTestResearch. O código não modifica o acesso da planilha.
4. Implantar > Nova implantação > Aplicativo da Web > Executar como eu > Quem pode acessar: qualquer pessoa, se a conta permitir. Isso publica somente a API; NÃO torne a planilha pública. Copie a URL /exec e envie ao mantenedor da integração.
5. Mantenha B3 da aba Leia primeiro no estado desativado até teste da URL, CORS, submissão, retirada, concorrência, duplicidade e revisão das políticas. O endpoint aceita apenas um teste sem escrita antes da ativação.

## Segurança e limitações
- Armazenamento privado; segredo exclusivamente nas propriedades do Apps Script, nunca no GitHub. A inscrição opcional passa pelo servidor via HTTPS apenas para HMAC; não é persistida em texto puro. A assinatura local das respostas também recebe HMAC no servidor.
- O código de gestão é aleatório, privado, gerado no navegador e nunca deve ser publicado. A API grava apenas HMAC. Permite substituir ou excluir registro próprio. Não enviar código pela URL.
- Não são enviados PDFs, espelhos, respostas completas, e-mail, CPF ou identificador do dispositivo. Apelido público apenas se a pessoa autorizar.
- Validação aritmética dos sete mínimos, bloqueio atômico para duplicidade, limites de tamanho e frequência, possibilidade de suspensão de contribuições. **Não verifica a identidade nem autentica a nota**; o cliente pode fabricar pontuações e assinaturas. O ranking é extraoficial.
- Contribuições formalmente consistentes são aceitas automaticamente; registros suspeitos podem ser suspensos na planilha por alteração da coluna Status. O mantenedor deve validar os critérios de aceitação antes de abrir a coleta. Não excluir notas altas apenas por serem altas.
- Expiração proposta 90 dias por registro; remoção de linhas não garante eliminação do histórico de versões do Google Sheets. Definir procedimento de encerramento e exclusão definitiva da planilha e eventual conservação legal antes de iniciar. Não coletar enquanto isso não estiver definido.
- Publicação de médias somente a partir de 10 registros aceitos. Ranking público limitado a 200 participantes autorizados por disciplina/versão; empates compartilham posição. Proporções pequenas suprimidas. Não há previsão pública ativa. A interface preparada em client.js não está ligada ao corretor enquanto a API estiver desativada.
- modelo.js é uma análise de sensibilidade experimental: distribuição empírica da cauda dos habilitados, incluindo eliminados no denominador; comparecimento e viés são cenários hipotéticos. Banda DKW é condicional a observações iid, não margem de erro representativa. Não inventar dados, não misturar versões do gabarito. Validar inscritos, vagas, comparecimento e calibração antes de divulgar.

Fontes: https://www.cev.uece.br/concursoseduc2026/ ; https://aapor.org/standards-and-ethics/best-practices/ ; https://developers.google.com/apps-script/guides/web .

# Supabase — migração planejada
Status: SQL preparado, **não aplicado**, sem projeto conectado ou coleta ativa.
A implementação anterior em Apps Script fica arquivada; não enviar dados para ela.

## Implantação
1. Conectar o Supabase ao ChatGPT, identificar organização e criar ou selecionar projeto exclusivo Perfil Concursos em plano Free, preferencialmente região brasileira quando disponível.
2. Revisar e executar migration.sql somente nesse projeto. Confirmar grants, RLS e schema privado; não expor pc_private na Data API.
3. Implementar Edge Function exclusiva para o site. Chaves de serviço e segredo HMAC apenas no cofre do servidor. Gerar segredo aleatório no ambiente do servidor; jamais armazenar no GitHub ou frontend.
4. API pública de status e agregados autorizados; mutações validadas no servidor, consentimento específico, HMAC de assinatura/inscrição opcional/gestão, limites de requisição persistentes, proteção de bots, limites de payload, validação de apelidos, códigos de erro genéricos, proteção contra XSS, logs sem payloads. Não confundir CORS com autenticação ou proteção antiabuso.
5. Implementar exclusão automática diária dos registros expirados; validar retenção em logs/backups e política de privacidade antes de habilitar coleta. Remoção pelo código de gestão permanece disponível com coleta pausada. Definir canal de correção/retirada e encerramento da pesquisa.
6. Executar testes reais de privilégios anon/authenticated, concorrência e duplicidade, atualização, retirada, expiração, suspensão, isolamento de versões, consentimento, dados inválidos, ausência de vazamento e limites de abuso. Testar navegador móvel e CORS. Nenhum dado real antes desses testes.
7. Integrar pesquisa/client.js após adaptar contrato e consentimento, publicar políticas atualizadas e somente então habilitar flag. Estimativa permanece desativada até validação das amostras, parâmetros oficiais e modelo.
8. Manter GitHub Pages e correção local; não habilitar cobrança, plano pago, analytics ou anúncios nesta tarefa.

## Escopo de segurança
O SQL é um ponto de partida para revisão. Tabelas privadas, sem acesso direto pelos visitantes; RPCs restritos ao service_role. Pontuações por bloco validadas e total/perfil derivados no PostgreSQL; unicidade transacional por assinatura e inscrição opcional, na versão de gabarito. A API não verifica a identidade ou autenticidade das notas. Hash/HMAC é pseudonimização, não anonimização garantida. Não publicar números de inscrição nem identificadores. Não reusar a planilha institucional para a pesquisa.
Não foram executados testes PostgreSQL reais nesta etapa.

Referências oficiais:
https://supabase.com/docs/guides/api/securing-your-api
https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/functions/secrets

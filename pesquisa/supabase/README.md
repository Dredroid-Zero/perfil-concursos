# Pesquisa Supabase — implantação
Projeto dedicado criado no plano gratuito, região São Paulo. API pc-research implantada. A coleta permanece desativada pelo banco até verificação da publicação do frontend e decisão de ativação.
- migration.sql aplicada em 28/11/2026; RPCs security invoker restritos a service_role, RLS e grants privados.
- Segunda migração adicionou chave HMAC aleatória gerada no servidor, contadores persistentes e rotina diária de expiração. Nenhum segredo está no GitHub.
- API com limite de 4 KiB, CORS de origem do site, controle de frequência e validação de campos; CORS não é autenticação. Código de gestão de alta entropia autoriza retirada/atualização. Inscrição opcional não verifica identidade.
- Testes SQL reais em subtransação revertida: bloqueio inicial, inserção, cálculo, duplicidades, atualização, retirada, supressão de média e visibilidade privada. Permissões anon/authenticated negadas. Testes HTTP pelo pg_net: status 200, join bloqueado 503, retirada de token fictício 200, origem não permitida 403. Zero contribuições reais ou fictícias na base.
- O modelo de corte permanece experimental; não publicar sem validação da população, amostra e viés. Não usar dados do Apps Script anterior.
- Consultar políticas de retenção e logs do provedor; revisar segurança e abuso continuamente. Teste físico de navegador móvel ainda não realizado.

-- Perfil Concursos: migração inicial revisada e aplicada em 28/11/2026.
-- Aplicar apenas no projeto dedicado. Coleta desativada por padrão.
begin;
create schema if not exists pc_private;
revoke all on schema pc_private from public, anon, authenticated;
create table pc_private.settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  key_version text not null default 'preliminar-2026-11-26',
  consent_version text not null default 'pesquisa-v2'
);
insert into pc_private.settings(singleton) values (true);
create table pc_private.contributions (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area in ('AEE','Arte-Educação','Biologia','Educação Física','Filosofia','Física','Geografia','História','Língua Espanhola','Língua Inglesa','Língua Portuguesa','Matemática','Química','Sociologia')),
  book smallint not null check(book between 1 and 4),
  key_version text not null,
  proof_hmac text not null check(proof_hmac ~ '^[0-9a-f]{64}$'),
  registration_hmac text check(registration_hmac ~ '^[0-9a-f]{64}$'),
  management_hmac text not null unique check(management_hmac ~ '^[0-9a-f]{64}$'),
  visibility text not null check(visibility in ('private','public')),
  nickname text check(char_length(nickname) between 1 and 40),
  pedagogicos smallint not null check(pedagogicos between 0 and 8),
  administracao smallint not null check(administracao between 0 and 8),
  portugues smallint not null check(portugues between 0 and 8),
  indicadores smallint not null check(indicadores between 0 and 6),
  p2 smallint not null check(p2 between 0 and 50),
  p1 smallint generated always as (pedagogicos+administracao+portugues+indicadores) stored,
  total smallint generated always as (pedagogicos+administracao+portugues+indicadores+p2) stored,
  profile boolean generated always as (
    pedagogicos>=3 and administracao>=3 and portugues>=3 and indicadores>=2
    and pedagogicos+administracao+portugues+indicadores>=12 and p2>=20
    and pedagogicos+administracao+portugues+indicadores+p2>=40
  ) stored,
  status text not null default 'accepted' check(status in ('accepted','suspended')),
  consent_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '90 days'),
  check ((visibility='private' and nickname is null) or
    (visibility='public' and nickname is not null and nickname !~ '[[:cntrl:]]')),
  unique(area,key_version,proof_hmac)
);
create unique index pc_registration_unique on pc_private.contributions(area,key_version,registration_hmac)
 where registration_hmac is not null;
create index pc_stats_lookup on pc_private.contributions(area,key_version,status,total);
create index pc_expiry_lookup on pc_private.contributions(expires_at);
alter table pc_private.contributions enable row level security;
alter table pc_private.settings enable row level security;
revoke all on all tables in schema pc_private from public, anon, authenticated, service_role;
grant usage on schema pc_private to service_role;
grant select on pc_private.settings to service_role;
grant select, insert, update, delete on pc_private.contributions to service_role;
-- Funções RPC somente para o backend confiável. Sem acesso de anon/authenticated.
-- HMACs calculados fora do banco com segredo de servidor, não com dados brutos.
create function public.pc_research_status() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('enabled',enabled,'version',key_version,'consent',consent_version)
  from pc_private.settings where singleton;
$$;
create function public.pc_research_join(
  p_area text,p_book smallint,p_version text,p_proof text,p_registration text,
  p_management text,p_visibility text,p_nickname text,p_scores smallint[],p_consent text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare cfg pc_private.settings%rowtype; previous pc_private.contributions%rowtype;
begin
  select * into cfg from pc_private.settings where singleton;
  if not found or not cfg.enabled or p_version is distinct from cfg.key_version
    or p_consent is distinct from cfg.consent_version then
    return jsonb_build_object('ok',false,'code','unavailable');
  end if;
  if p_scores is null or cardinality(p_scores)<>5 or array_ndims(p_scores)<>1
    or array_lower(p_scores,1)<>1 or array_position(p_scores,null) is not null then
    return jsonb_build_object('ok',false,'code','invalid');
  end if;
  select * into previous from pc_private.contributions where management_hmac=p_management for update;
  if found then
    if previous.area is distinct from p_area or previous.key_version is distinct from p_version or previous.status='suspended' or previous.expires_at<=now() then
      return jsonb_build_object('ok',false,'code','conflict');
    end if;
    update pc_private.contributions set book=p_book,proof_hmac=p_proof,registration_hmac=p_registration,
      visibility=p_visibility,nickname=p_nickname,pedagogicos=p_scores[1],administracao=p_scores[2],
      portugues=p_scores[3],indicadores=p_scores[4],p2=p_scores[5],updated_at=now(),
      consent_version=p_consent where id=previous.id;
    return jsonb_build_object('ok',true,'updated',true);
  end if;
  insert into pc_private.contributions(area,book,key_version,proof_hmac,registration_hmac,management_hmac,
    visibility,nickname,pedagogicos,administracao,portugues,indicadores,p2,consent_version)
    values(p_area,p_book,p_version,p_proof,p_registration,p_management,p_visibility,p_nickname,
    p_scores[1],p_scores[2],p_scores[3],p_scores[4],p_scores[5],p_consent);
  return jsonb_build_object('ok',true,'updated',false);
exception when unique_violation then
  return jsonb_build_object('ok',false,'code','possible_duplicate');
when check_violation or not_null_violation or data_exception then
  return jsonb_build_object('ok',false,'code','invalid');
end;
$$;
create function public.pc_research_remove(p_management text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  delete from pc_private.contributions where management_hmac=p_management;
  return jsonb_build_object('ok',true);
end;
$$;
create function public.pc_research_summary(p_area text,p_version text) returns jsonb
language sql stable security invoker set search_path = '' as $$
with active as (
  select c.* from pc_private.contributions c join pc_private.settings s on s.singleton
  where s.enabled and s.key_version=p_version and c.key_version=p_version and c.area=p_area
    and c.status='accepted' and c.expires_at>now()
), counts as (
  select count(*) n,count(*) filter(where profile) passed,avg(total) mean,
    percentile_cont(0.5) within group(order by total) median,stddev_samp(total) sd
  from active
), public_rows as (
  select nickname as name,p1,p2,total,profile,
    case when profile then rank() over(partition by profile order by total desc) else null end as rank
  from active where visibility='public'
  order by profile desc,total desc,nickname limit 200
)
select jsonb_build_object('ok',true,'area',p_area,'version',p_version,'n',n,
  'mean',case when n>=10 then round(mean,2) end,
  'median',case when n>=10 then median end,
  'sd',case when n>=10 then round(sd,2) end,
  'passed',case when n>=10 and passed>=5 and n-passed>=5 then passed end,
  'rankingCount',(select count(*) from active where visibility='public'),
  'ranking',coalesce((select jsonb_agg(to_jsonb(r) order by r.profile desc,r.total desc,r.name) from public_rows r),'[]'::jsonb),
  'estimate',null,'estimateReason','Estimativa indisponível até validação estatística.')
from counts;
$$;
-- Nenhum RPC deve ser executável diretamente pelo público.
revoke all on function public.pc_research_status() from public, anon, authenticated, service_role;
revoke all on function public.pc_research_join(text,smallint,text,text,text,text,text,text,smallint[],text) from public, anon, authenticated, service_role;
revoke all on function public.pc_research_remove(text) from public, anon, authenticated, service_role;
revoke all on function public.pc_research_summary(text,text) from public, anon, authenticated, service_role;
grant execute on function public.pc_research_status() to service_role;
grant execute on function public.pc_research_join(text,smallint,text,text,text,text,text,text,smallint[],text) to service_role;
grant execute on function public.pc_research_remove(text) to service_role;
grant execute on function public.pc_research_summary(text,text) to service_role;
commit;

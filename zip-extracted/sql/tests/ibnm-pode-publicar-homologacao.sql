-- ============================================================
-- HOMOLOGAÇÃO: public.ibnm_pode_publicar() + Storage
-- SOMENTE PostgreSQL DESCARTÁVEL. Nunca rodar no Supabase real.
-- Pré-requisito: homologation-bootstrap.sql + migrações 01–20
--                (perfil inicial criado antes da 06, como no CI).
-- Rodar como superusuário:
--   psql -X -v ON_ERROR_STOP=1 -d ibnm_homologation \
--        -f sql/tests/ibnm-pode-publicar-homologacao.sql
-- Tudo roda numa transação e termina em ROLLBACK.
-- Saída 0 = aprovado; saída diferente de 0 = há falhas.
-- ============================================================
\set ON_ERROR_STOP on
begin;

-- Trava de segurança: aborta se não for o banco descartável.
do $$
begin
  if pg_catalog.current_database() not like '%homolog%' then
    raise exception 'ABORTADO: o nome do banco precisa conter "homolog"';
  end if;
  if exists (select 1 from auth.users where coalesce(email,'') not like '%@example.invalid') then
    raise exception 'ABORTADO: há usuários não sintéticos neste banco';
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema='storage' and table_name='objects' and column_name='owner_id') then
    raise exception 'ABORTADO: Storage parece ser o do Supabase, não o simulado';
  end if;
end $$;

create temp table res (n int generated always as identity, grupo text, teste text, esperado text, obtido text) on commit drop;

-- Executa um comando como um usuário/role e desfaz o efeito.
create function pg_temp.tentar(p_uid uuid, p_role text, p_sql text) returns text language plpgsql as $f$
declare n bigint;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text,''), true);
  begin
    execute format('set local role %I', p_role);
    execute p_sql;
    get diagnostics n = row_count;
    raise exception using errcode = 'P0099', message = n::text;
  exception
    when sqlstate 'P0099' then return case when sqlerrm = '0' then 'NEGADO' else 'PERMITIDO' end;
    when insufficient_privilege then return 'NEGADO';
    when others then return 'ERRO ' || sqlstate || ': ' || sqlerrm;
  end;
end $f$;

-- Lê o retorno da função como um usuário/role.
create function pg_temp.pode(p_uid uuid, p_role text default 'authenticated') returns text language plpgsql as $f$
declare v boolean;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text,''), true);
  begin
    execute format('set local role %I', p_role);
    select public.ibnm_pode_publicar() into v;
    raise exception using errcode = 'P0099', message = coalesce(v::text,'null');
  exception
    when sqlstate 'P0099' then return sqlerrm;
    when insufficient_privilege then return 'NEGADO';
  end;
end $f$;

create function pg_temp.t(g text, nome text, esp text, obt text) returns void language sql as
$f$ insert into res(grupo,teste,esperado,obtido) values (g,nome,esp,obt) $f$;

create function pg_temp.ins(p_nome text, p_bucket text default 'igreja-publico') returns text language sql as
$f$ select format('insert into storage.objects(bucket_id,name,owner) values (%L,%L,auth.uid())', p_bucket, p_nome) $f$;

create function pg_temp.mover(p_de text, p_para text) returns text language sql as
$f$ select format('update storage.objects set name=%L where bucket_id=''igreja-publico'' and name=%L', p_para, p_de) $f$;

-- ---------- Dados sintéticos ----------
create temp table u (k text primary key, id uuid) on commit drop;
insert into u values
 ('principal','10000000-0000-4000-8000-000000000001'),
 ('conteudo', '10000000-0000-4000-8000-000000000002'),
 ('comunidade','10000000-0000-4000-8000-000000000003'),
 ('ministerios','10000000-0000-4000-8000-000000000004'),
 ('comum',    '10000000-0000-4000-8000-000000000005'),
 ('financeiro','10000000-0000-4000-8000-000000000006'),
 ('recurso',  '10000000-0000-4000-8000-000000000007'),
 ('legado',   '10000000-0000-4000-8000-000000000008');
create function pg_temp.id(p text) returns uuid language sql as $f$ select id from u where k=p $f$;

insert into auth.users (id,email) select id, 'hp-' || k || '@example.invalid' from u;

update public.ibnm_administracao_principal set user_id = pg_temp.id('principal') where unico;
select set_config('request.jwt.claim.sub', pg_temp.id('principal')::text, true) \g /dev/null
update public.ibnm_perfis set is_adm = true where id in (pg_temp.id('principal'), pg_temp.id('legado'));

insert into public.ibnm_secao_adms (secao_id,user_id,concedido_por)
select s.id, pg_temp.id(x.k), pg_temp.id('principal')
from (values ('conteudo','conteudo'),('comunidade','comunidade'),('ministerios','ministerios'),
             ('financeiro','financeiro'),('recurso','area:avisos')) x(k,chave)
join public.ibnm_secoes s on s.chave = x.chave;

do $$ begin
  if (select count(*) from public.ibnm_secao_adms where user_id in (select id from u)) <> 5
     or (select count(*) from public.ibnm_perfis where id in (select id from u) and is_adm) <> 2 then
    raise exception 'Preparação dos dados sintéticos falhou';
  end if;
end $$;

insert into storage.objects(bucket_id,name,owner) values
 ('igreja-publico','geral/alheio.jpg', pg_temp.id('principal')),
 ('igreja-publico','perfis/' || pg_temp.id('comum') || '/foto.jpg', pg_temp.id('comum'));

-- ---------- A. Estrutura, segurança e privilégios ----------
select pg_temp.t('A','SECURITY DEFINER','true', prosecdef::text),
       pg_temp.t('A','search_path vazio','{"search_path=\"\""}', proconfig::text),
       pg_temp.t('A','função STABLE','s', provolatile::text)
from pg_proc where oid = 'public.ibnm_pode_publicar()'::regprocedure \g /dev/null
select pg_temp.t('A','EXECUTE anon','false', has_function_privilege('anon','public.ibnm_pode_publicar()','EXECUTE')::text),
       pg_temp.t('A','EXECUTE authenticated','true', has_function_privilege('authenticated','public.ibnm_pode_publicar()','EXECUTE')::text),
       pg_temp.t('A','EXECUTE PUBLIC','false', exists(select 1 from pg_proc p, aclexplode(p.proacl) a
           where p.oid='public.ibnm_pode_publicar()'::regprocedure and a.grantee=0)::text),
       pg_temp.t('A','anon/authenticated sem superuser e bypassrls','false',
           (select bool_or(rolsuper or rolbypassrls) from pg_roles where rolname in ('anon','authenticated'))::text),
       pg_temp.t('A','RLS ligado (objects, secoes, secao_adms, principal)','4',
           (select count(*) from pg_class where relrowsecurity and oid in ('storage.objects'::regclass,'public.ibnm_secoes'::regclass,
             'public.ibnm_secao_adms'::regclass,'public.ibnm_administracao_principal'::regclass))::text),
       pg_temp.t('A','5 policies do igreja-publico presentes','5',
           (select count(*) from pg_policies where schemaname='storage' and (policyname,cmd) in
             (('ibnm_storage_publico_ler','SELECT'),('ibnm_storage_publico_enviar','INSERT'),('ibnm_storage_publico_trocar','UPDATE'),
              ('ibnm_storage_publico_apagar','DELETE'),('ibnm_area_arquivo_enviar','INSERT')))::text),
       pg_temp.t('A','migração 20 preservada em ibnm_tem_secao','false',
           (pg_get_functiondef('public.ibnm_tem_secao(text)'::regprocedure) like '%ibnm_is_adm%')::text),
       pg_temp.t('A','só o principal concede acessos','true',
           (select qual like '%ibnm_e_principal%' from pg_policies where tablename='ibnm_secao_adms' and policyname='ibnm_secao_adms_adm')::text) \g /dev/null

-- ---------- B. Resultado da função por perfil ----------
select pg_temp.t('B','principal','true', pg_temp.pode(pg_temp.id('principal'))),
       pg_temp.t('B','seção Conteúdo','true', pg_temp.pode(pg_temp.id('conteudo'))),
       pg_temp.t('B','seção Comunidade','true', pg_temp.pode(pg_temp.id('comunidade'))),
       pg_temp.t('B','seção Ministérios','true', pg_temp.pode(pg_temp.id('ministerios'))),
       pg_temp.t('B','usuário sem acesso','false', pg_temp.pode(pg_temp.id('comum'))),
       pg_temp.t('B','somente Financeiro','false', pg_temp.pode(pg_temp.id('financeiro'))),
       pg_temp.t('B','somente recurso area:avisos','false', pg_temp.pode(pg_temp.id('recurso'))),
       pg_temp.t('B','is_adm legado, sem ser principal e sem seção','false', pg_temp.pode(pg_temp.id('legado'))),
       pg_temp.t('B','authenticated sem identidade','false', pg_temp.pode(null)),
       pg_temp.t('B','anon não executa a função','NEGADO', pg_temp.pode(null,'anon')) \g /dev/null

-- ---------- C. Publicação geral (INSERT) ----------
select pg_temp.t('C', k || ' envia geral/', esp, pg_temp.tentar(pg_temp.id(k),'authenticated', pg_temp.ins('geral/' || k || '.jpg')))
from (values ('principal','PERMITIDO'),('conteudo','PERMITIDO'),('comunidade','PERMITIDO'),('ministerios','PERMITIDO'),
             ('comum','NEGADO'),('financeiro','NEGADO'),('recurso','NEGADO'),('legado','NEGADO')) x(k,esp) \g /dev/null
select pg_temp.t('C','anon envia geral/','NEGADO', pg_temp.tentar(null,'anon', pg_temp.ins('geral/anon.jpg'))),
       pg_temp.t('C','recurso area:avisos envia avisos/ (regra da 06)','PERMITIDO',
          pg_temp.tentar(pg_temp.id('recurso'),'authenticated', pg_temp.ins('avisos/a.jpg'))),
       pg_temp.t('C','financeiro envia avisos/','NEGADO',
          pg_temp.tentar(pg_temp.id('financeiro'),'authenticated', pg_temp.ins('avisos/f.jpg'))) \g /dev/null

-- ---------- D. Exceções de upload próprio ----------
select pg_temp.t('D', nome, esp, pg_temp.tentar(pg_temp.id('comum'),'authenticated', pg_temp.ins(caminho)))
from (values
 ('envia no próprio perfil','PERMITIDO','perfis/' || pg_temp.id('comum') || '/a.jpg'),
 ('envia no próprio testemunho','PERMITIDO','testemunhos/' || pg_temp.id('comum') || '/a.jpg'),
 ('não envia no perfil de outro','NEGADO','perfis/' || pg_temp.id('conteudo') || '/a.jpg'),
 ('não envia no testemunho de outro','NEGADO','testemunhos/' || pg_temp.id('conteudo') || '/a.jpg'),
 ('não envia em perfis/ sem uid','NEGADO','perfis/a.jpg'),
 ('não envia em pasta geral','NEGADO','albuns/a.jpg')) x(nome,esp,caminho) \g /dev/null
select pg_temp.t('D','exceção própria não torna pode_publicar verdadeiro','false', pg_temp.pode(pg_temp.id('comum'))) \g /dev/null

-- ---------- E. Trocar, mover, apagar e autoconcessão ----------
select pg_temp.t('E','comum renomeia na própria pasta','PERMITIDO', pg_temp.tentar(c,'authenticated', pg_temp.mover(meu, 'perfis/'||c||'/nova.jpg'))),
       pg_temp.t('E','comum NÃO move o próprio arquivo para geral/','NEGADO', pg_temp.tentar(c,'authenticated', pg_temp.mover(meu,'geral/invasao.jpg'))),
       pg_temp.t('E','comum NÃO move o próprio arquivo para avisos/','NEGADO', pg_temp.tentar(c,'authenticated', pg_temp.mover(meu,'avisos/invasao.jpg'))),
       pg_temp.t('E','comum NÃO move para a pasta de outro','NEGADO', pg_temp.tentar(c,'authenticated', pg_temp.mover(meu,'perfis/'||pg_temp.id('conteudo')||'/x.jpg'))),
       pg_temp.t('E','comum NÃO altera arquivo geral alheio','NEGADO', pg_temp.tentar(c,'authenticated', pg_temp.mover('geral/alheio.jpg','geral/x.jpg'))),
       pg_temp.t('E','financeiro NÃO altera arquivo geral','NEGADO', pg_temp.tentar(pg_temp.id('financeiro'),'authenticated', pg_temp.mover('geral/alheio.jpg','geral/x.jpg'))),
       pg_temp.t('E','conteúdo altera arquivo geral','PERMITIDO', pg_temp.tentar(pg_temp.id('conteudo'),'authenticated', pg_temp.mover('geral/alheio.jpg','geral/x.jpg'))),
       pg_temp.t('E','anon NÃO altera arquivo','NEGADO', pg_temp.tentar(null,'anon', pg_temp.mover('geral/alheio.jpg','geral/x.jpg'))),
       pg_temp.t('E','comum NÃO apaga arquivo geral','NEGADO', pg_temp.tentar(c,'authenticated', $q$delete from storage.objects where name='geral/alheio.jpg'$q$)),
       pg_temp.t('E','comum NÃO se concede Conteúdo','NEGADO', pg_temp.tentar(c,'authenticated',
          $q$insert into public.ibnm_secao_adms(secao_id,user_id) select id, auth.uid() from public.ibnm_secoes where chave='conteudo'$q$)),
       pg_temp.t('E','is_adm legado NÃO se concede Conteúdo','NEGADO', pg_temp.tentar(pg_temp.id('legado'),'authenticated',
          $q$insert into public.ibnm_secao_adms(secao_id,user_id) select id, auth.uid() from public.ibnm_secoes where chave='conteudo'$q$))
from (select pg_temp.id('comum') c, 'perfis/' || pg_temp.id('comum') || '/foto.jpg' meu) z \g /dev/null

-- ---------- F. Seção desativada ----------
update public.ibnm_secoes set ativo = false where chave in ('conteudo','comunidade','ministerios');
select pg_temp.t('F', k || ' com seção desativada: função','false', pg_temp.pode(pg_temp.id(k))),
       pg_temp.t('F', k || ' com seção desativada: upload','NEGADO', pg_temp.tentar(pg_temp.id(k),'authenticated', pg_temp.ins('geral/d.jpg')))
from (values ('conteudo'),('comunidade'),('ministerios')) x(k) \g /dev/null
select pg_temp.t('F','principal continua publicando','true', pg_temp.pode(pg_temp.id('principal'))) \g /dev/null

-- ---------- Relatório ----------
select n, grupo, teste, esperado, obtido, case when obtido is not distinct from esperado then 'PASSOU' else 'FALHOU' end as status
from res order by n;
select count(*) filter (where obtido is not distinct from esperado) as passou,
       count(*) filter (where obtido is distinct from esperado) as falhou, count(*) as total from res;
do $$
declare f int;
begin
  select count(*) into f from res where obtido is distinct from esperado;
  if f > 0 then raise exception 'HOMOLOGAÇÃO REPROVADA: % teste(s) falharam', f; end if;
end $$;
rollback;

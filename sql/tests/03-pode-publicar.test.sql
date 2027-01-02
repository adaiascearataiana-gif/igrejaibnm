-- Regression tests for public publishing authorization.
-- Runs only in the disposable PostgreSQL CI database.
begin;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values (
  '00000000-0000-4000-8000-000000000124',
  'publisher@example.invalid',
  '{"nome":"Publicador de teste"}'::jsonb,
  '{"provider":"email"}'::jsonb
)
on conflict (id) do nothing;

-- Anonymous context must never be authorized.
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  if public.ibnm_pode_publicar() is distinct from false then
    raise exception 'anonymous user must not be allowed to publish';
  end if;
end;
$$;

-- The designated principal can publish.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000123', true);
do $$
begin
  if public.ibnm_pode_publicar() is distinct from true then
    raise exception 'principal must be allowed to publish';
  end if;
end;
$$;

-- A regular user without a publishing section is denied.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000124', true);
do $$
begin
  if public.ibnm_pode_publicar() is distinct from false then
    raise exception 'user without a publishing section must be denied';
  end if;
end;
$$;

-- A legacy is_adm flag must not bypass the principal-admin model after migration 06.
-- The principal may set the legacy flag in this disposable test only.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000123', true);
update public.ibnm_perfis
set is_adm = true
where id = '00000000-0000-4000-8000-000000000124';
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000124', true);
do $$
begin
  if public.ibnm_is_adm() is distinct from true then
    raise exception 'test setup failed: legacy administrator flag was not set';
  end if;
  if public.ibnm_pode_publicar() is distinct from false then
    raise exception 'legacy is_adm flag must not grant public publishing';
  end if;
end;
$$;

-- Granting only a publishing section enables the capability.
insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
select s.id, '00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000123'
from public.ibnm_secoes s
where s.chave = 'conteudo'
on conflict (secao_id, user_id) do nothing;

do $$
begin
  if public.ibnm_pode_publicar() is distinct from true then
    raise exception 'content section administrator must be allowed to publish';
  end if;
end;
$$;

-- A non-publishing section alone must not grant public publishing.
delete from public.ibnm_secao_adms a
using public.ibnm_secoes s
where a.secao_id = s.id
  and a.user_id = '00000000-0000-4000-8000-000000000124'
  and s.chave = 'conteudo';

insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
select s.id, '00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000123'
from public.ibnm_secoes s
where s.chave = 'financeiro'
on conflict (secao_id, user_id) do nothing;

do $$
begin
  if public.ibnm_pode_publicar() is distinct from false then
    raise exception 'finance-only user must not be allowed to publish';
  end if;
end;
$$;

-- Community section grants publishing.
insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
select s.id, '00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000123'
from public.ibnm_secoes s
where s.chave = 'comunidade'
on conflict (secao_id, user_id) do nothing;

do $$
begin
  if public.ibnm_pode_publicar() is distinct from true then
    raise exception 'community section administrator must be allowed to publish';
  end if;
end;
$$;

delete from public.ibnm_secao_adms a
using public.ibnm_secoes s
where a.secao_id = s.id
  and a.user_id = '00000000-0000-4000-8000-000000000124'
  and s.chave = 'comunidade';

-- Ministries section grants publishing.
insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
select s.id, '00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000123'
from public.ibnm_secoes s
where s.chave = 'ministerios'
on conflict (secao_id, user_id) do nothing;

do $$
begin
  if public.ibnm_pode_publicar() is distinct from true then
    raise exception 'ministries section administrator must be allowed to publish';
  end if;
end;
$$;

delete from public.ibnm_secao_adms a
using public.ibnm_secoes s
where a.secao_id = s.id
  and a.user_id = '00000000-0000-4000-8000-000000000124'
  and s.chave = 'ministerios';

-- A delegated publishing section that is deactivated must not grant publishing.
insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
select s.id, '00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000123'
from public.ibnm_secoes s
where s.chave = 'conteudo'
on conflict (secao_id, user_id) do nothing;

update public.ibnm_secoes set ativo = false where chave = 'conteudo';

do $$
begin
  if public.ibnm_pode_publicar() is distinct from false then
    raise exception 'deactivated publishing section must not grant publishing';
  end if;
end;
$$;

update public.ibnm_secoes set ativo = true where chave = 'conteudo';

-- The function is callable by authenticated users, never by anon/public.
do $$
begin
  if has_function_privilege('anon', 'public.ibnm_pode_publicar()', 'EXECUTE') then
    raise exception 'anon must not have execute privilege';
  end if;
  if not has_function_privilege('authenticated', 'public.ibnm_pode_publicar()', 'EXECUTE') then
    raise exception 'authenticated must have execute privilege';
  end if;
end;
$$;

rollback;

-- IgrejaIBNM — hardening de autorização e fluxo de aprovação de atas.
-- Migração 20: executar somente após as migrações 03, 06 e 17.
-- Não altera registros existentes nem modifica o projeto MMIBNM.

begin;

-- A administração global pertence exclusivamente à conta principal.
-- Administradores legados mantêm apenas os acessos explicitamente concedidos
-- em ibnm_secao_adms, até que esses acessos sejam revistos/revogados.
create or replace function public.ibnm_tem_secao(p_chave text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.ibnm_e_principal()
    or exists (
      select 1
      from public.ibnm_secao_adms as a
      join public.ibnm_secoes as s on s.id = a.secao_id
      where a.user_id = auth.uid()
        and s.chave = p_chave
        and s.ativo
    );
$$;
revoke all on function public.ibnm_tem_secao(text) from public, anon;
grant execute on function public.ibnm_tem_secao(text) to authenticated;

-- A lista de áreas exibida pela interface segue a mesma regra de autorização.
create or replace function public.ibnm_minhas_secoes()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.ibnm_e_principal() then
      array(select s.chave from public.ibnm_secoes as s where s.ativo order by s.ordem)
    else coalesce(
      array(
        select s.chave
        from public.ibnm_secao_adms as a
        join public.ibnm_secoes as s on s.id = a.secao_id
        where a.user_id = auth.uid()
          and s.ativo
        order by s.ordem
      ),
      '{}'::text[]
    )
  end;
$$;
revoke all on function public.ibnm_minhas_secoes() from public, anon;
grant execute on function public.ibnm_minhas_secoes() to authenticated;

-- Uma ata deve ser criada como rascunho ou em revisão.
-- A aprovação somente pode ocorrer pela transição UPDATE do fluxo autorizado.
create or replace function public.ibnm_secretaria_ata_proteger_aprovada()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'aprovada' then
      raise exception 'Ata não pode ser criada aprovada; utilize o fluxo de revisão e aprovação'
        using errcode = '42501';
    end if;
    new.aprovada_em := null;
    new.aprovada_por := null;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.status = 'aprovada' then
      raise exception 'Ata aprovada é imutável; registre uma retificação em documento complementar';
    end if;
    return old;
  end if;

  if old.status = 'aprovada' then
    raise exception 'Ata aprovada é imutável; registre uma retificação em documento complementar';
  end if;

  if new.status = 'aprovada' and old.status <> 'aprovada' then
    if auth.uid() is null then
      raise exception 'Aprovação exige identidade autenticada' using errcode = '42501';
    end if;
    new.aprovada_em := coalesce(new.aprovada_em, pg_catalog.now());
    new.aprovada_por := auth.uid();
  elsif new.status <> 'aprovada' then
    new.aprovada_em := null;
    new.aprovada_por := null;
  end if;

  return new;
end;
$$;
revoke all on function public.ibnm_secretaria_ata_proteger_aprovada() from public, anon, authenticated;

commit;

-- Testes de regressão da migração 20.
-- Executar em ambiente de teste Supabase após as migrações 03, 06, 17 e 20.
-- Todas as operações ficam em transação e são revertidas.

begin;

do $$
declare
  v_tem_secao text;
  v_minhas_secoes text;
begin
  select pg_catalog.pg_get_functiondef('public.ibnm_tem_secao(text)'::regprocedure)
    into v_tem_secao;
  if v_tem_secao not like '%ibnm_e_principal%'
     or v_tem_secao like '%ibnm_is_adm%' then
    raise exception 'Falha: ibnm_tem_secao ainda não está restrita à administração principal e concessões explícitas';
  end if;

  select pg_catalog.pg_get_functiondef('public.ibnm_minhas_secoes()'::regprocedure)
    into v_minhas_secoes;
  if v_minhas_secoes not like '%ibnm_e_principal%'
     or v_minhas_secoes like '%ibnm_is_adm%' then
    raise exception 'Falha: ibnm_minhas_secoes ainda usa o administrador legado';
  end if;
  -- Confirma que a migração também está ligada à tabela real de atas,
  -- e não apenas que a função isolada funciona no teste temporário.
  if not exists (
    select 1
    from pg_catalog.pg_trigger as t
    where t.tgrelid = 'public.ibnm_secretaria_atas'::regclass
      and t.tgname = 'ibnm_secretaria_ata_proteger'
      and not t.tgisinternal
      and t.tgenabled <> 'D'
      and (t.tgtype & 31) = 31 -- BEFORE ROW INSERT OR UPDATE OR DELETE
      and t.tgfoid = 'public.ibnm_secretaria_ata_proteger_aprovada()'::regprocedure
  ) then
    raise exception 'Falha: trigger de proteção não está ativo na tabela real de atas';
  end if;
end;
$$;

-- Exercita a função real do trigger numa tabela temporária com os campos
-- consultados pela rotina. Não cria nem altera atas reais.
create temporary table ibnm_ata_trigger_test (
  id integer generated always as identity,
  status text not null,
  aprovada_em timestamptz,
  aprovada_por uuid
) on commit drop;

create trigger ibnm_ata_trigger_test_trg
before insert or update or delete on ibnm_ata_trigger_test
for each row execute function public.ibnm_secretaria_ata_proteger_aprovada();

do $$
declare
  v_rejeitou boolean := false;
  v_id integer;
  v_aprovada_em timestamptz;
  v_aprovada_por uuid;
  v_actor uuid := '00000000-0000-4000-8000-000000000123';
begin
  perform pg_catalog.set_config('request.jwt.claim.sub', v_actor::text, true);
  begin
    insert into pg_temp.ibnm_ata_trigger_test(status) values ('aprovada');
  exception when insufficient_privilege then
    v_rejeitou := true;
  end;
  if not v_rejeitou then
    raise exception 'Falha: INSERT de ata aprovada foi aceito';
  end if;

  -- Metadados enviados pelo cliente não podem antecipar aprovação.
  insert into pg_temp.ibnm_ata_trigger_test(status, aprovada_em, aprovada_por)
  values ('rascunho', '2000-01-01 00:00:00+00', '00000000-0000-4000-8000-000000000999')
  returning id into v_id;

  select aprovada_em, aprovada_por
    into v_aprovada_em, v_aprovada_por
    from pg_temp.ibnm_ata_trigger_test where id = v_id;
  if v_aprovada_em is not null or v_aprovada_por is not null then
    raise exception 'Falha: metadados de aprovação enviados no INSERT não foram removidos';
  end if;

  -- Nem mesmo na transição o cliente pode escolher data ou identidade do aprovador.
  update pg_temp.ibnm_ata_trigger_test
    set status = 'aprovada',
        aprovada_em = '2000-01-01 00:00:00+00',
        aprovada_por = '00000000-0000-4000-8000-000000000999'
    where id = v_id
    returning aprovada_em, aprovada_por into v_aprovada_em, v_aprovada_por;

  if v_aprovada_em is null then
    raise exception 'Falha: transição autorizada para aprovada não registrou aprovada_em';
  end if;
  if v_aprovada_em = '2000-01-01 00:00:00+00'::timestamptz then
    raise exception 'Falha: aprovada_em aceitou timestamp falsificado pelo cliente';
  end if;
  if v_aprovada_por is distinct from v_actor then
    raise exception 'Falha: aprovada_por não corresponde à identidade autenticada';
  end if;

  begin
    update pg_temp.ibnm_ata_trigger_test set status = 'revisao' where id = v_id;
    raise exception 'Falha: UPDATE de ata aprovada foi aceito';
  exception when raise_exception then
    if sqlerrm = 'Falha: UPDATE de ata aprovada foi aceito' then
      raise;
    end if;
  end;

  begin
    delete from pg_temp.ibnm_ata_trigger_test where id = v_id;
    raise exception 'Falha: DELETE de ata aprovada foi aceito';
  exception when raise_exception then
    if sqlerrm = 'Falha: DELETE de ata aprovada foi aceito' then
      raise;
    end if;
  end;
end;
$$;

rollback;

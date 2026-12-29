-- Confirma a identidade em operações de sincronização iniciadas no navegador.
begin;
create or replace function public.ibnm_espaco_conta_salvar(p_user uuid,p_dados jsonb,p_versao bigint)
returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_user then raise exception 'Conta alterada' using errcode='42501'; end if;
  return public.ibnm_salvar_espaco(p_dados,p_versao);
end $$;
create or replace function public.ibnm_espaco_conta_lembretes(p_user uuid,p_ativo boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_user then raise exception 'Conta alterada' using errcode='42501'; end if;
  perform public.ibnm_preferir_lembretes(p_ativo);
end $$;
create or replace function public.ibnm_espaco_conta_apagar(p_user uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_user then raise exception 'Conta alterada' using errcode='42501'; end if;
  perform public.ibnm_apagar_espaco();
end $$;
revoke all on function public.ibnm_espaco_conta_salvar(uuid,jsonb,bigint),
  public.ibnm_espaco_conta_lembretes(uuid,boolean),public.ibnm_espaco_conta_apagar(uuid) from public,anon;
grant execute on function public.ibnm_espaco_conta_salvar(uuid,jsonb,bigint),
  public.ibnm_espaco_conta_lembretes(uuid,boolean),public.ibnm_espaco_conta_apagar(uuid) to authenticated;

create or replace function public.ibnm_auditar_alteracao()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare linha jsonb; anterior jsonb; referencia text;
begin
  if tg_op='DELETE' then linha:=to_jsonb(old); else linha:=to_jsonb(new); end if;
  if tg_table_name='ibnm_perfis' then
    if tg_op<>'UPDATE' then return new; end if;
    anterior:=to_jsonb(old);
    if linha->'is_adm' is not distinct from anterior->'is_adm' then return new; end if;
  end if;
  referencia:=coalesce(linha->>'id',linha->>'chave',linha->>'secao_id');
  if tg_table_name='ibnm_secao_adms' then
    referencia:=concat(linha->>'secao_id',':',linha->>'user_id');
  end if;
  insert into public.ibnm_auditoria(tabela,operacao,registro,ator) values(tg_table_name,tg_op,referencia,auth.uid());
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists ibnm_auditar_moderacao on public.ibnm_perguntas;
create trigger ibnm_auditar_moderacao after update of status,resposta on public.ibnm_perguntas
for each row when (old.status is distinct from new.status or old.resposta is distinct from new.resposta)
execute function public.ibnm_auditar_alteracao();
commit;

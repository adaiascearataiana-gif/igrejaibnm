-- Novos cadastros públicos só informam contato quando autorizado.
begin;
drop policy if exists ibnm_pessoas_visitante on public.ibnm_pessoas;
create policy ibnm_pessoas_visitante on public.ibnm_pessoas for insert to anon,authenticated
with check (situacao='visitante' and (consentimento_contato or
  (coalesce(telefone,'')='' and coalesce(email,'')='')));
commit;

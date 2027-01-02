-- IgrejaIBNM — alinhar publicação pública à administração principal e concessões explícitas.
-- Migração 21: aplicar após a migração 20. Não altera dados nem permissões reais.
begin;

create or replace function public.ibnm_pode_publicar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and (
      public.ibnm_tem_secao('conteudo')
      or public.ibnm_tem_secao('comunidade')
      or public.ibnm_tem_secao('ministerios')
    );
$$;

revoke all on function public.ibnm_pode_publicar() from public, anon;
grant execute on function public.ibnm_pode_publicar() to authenticated;

commit;

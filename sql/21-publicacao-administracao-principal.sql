-- IgrejaIBNM — regra explícita de publicação pública e proteção contra movimentação indevida.
-- Migração 21: aplicar após a migração 20. Candidata validada em PostgreSQL descartável.
-- A administração global é exclusiva da conta principal; delegações exigem seção ativa.
-- O destino de UPDATE deve obedecer à mesma autorização da origem.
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
      public.ibnm_e_principal()
      or exists (
        select 1
        from public.ibnm_secao_adms as a
        join public.ibnm_secoes as s on s.id = a.secao_id
        where a.user_id = auth.uid()
          and s.ativo
          and s.chave in ('conteudo', 'comunidade', 'ministerios')
      )
    );
$$;

revoke all on function public.ibnm_pode_publicar() from public, anon;
grant execute on function public.ibnm_pode_publicar() to authenticated;

alter policy ibnm_storage_publico_trocar on storage.objects
  using (
    bucket_id = 'igreja-publico'
    and (
      public.ibnm_pode_publicar()
      or (
        split_part(name, '/', 1) in ('perfis', 'testemunhos')
        and split_part(name, '/', 2) = auth.uid()::text
      )
    )
  )
  with check (
    bucket_id = 'igreja-publico'
    and (
      public.ibnm_pode_publicar()
      or (
        split_part(name, '/', 1) in ('perfis', 'testemunhos')
        and split_part(name, '/', 2) = auth.uid()::text
      )
    )
  );

commit;

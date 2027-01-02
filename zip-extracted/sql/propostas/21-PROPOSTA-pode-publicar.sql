-- PROPOSTA PARA REVISÃO. NÃO APLICAR EM PRODUÇÃO SEM APROVAÇÃO.
-- Depende das migrações 01–20. Não reexecute a 03 depois (desfaz 06 e 20).
begin;

create or replace function public.ibnm_pode_publicar()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and (
      public.ibnm_e_principal()
      or exists (
        select 1
        from public.ibnm_secao_adms a
        join public.ibnm_secoes s on s.id = a.secao_id
        where a.user_id = auth.uid()
          and s.ativo
          and s.chave in ('conteudo','comunidade','ministerios')
      )
    );
$$;
revoke all on function public.ibnm_pode_publicar() from public, anon;
grant execute on function public.ibnm_pode_publicar() to authenticated;

-- O destino de um UPDATE precisa obedecer à mesma regra da origem.
alter policy ibnm_storage_publico_trocar on storage.objects
  with check (
    bucket_id = 'igreja-publico' and (
      public.ibnm_pode_publicar()
      or (split_part(name,'/',1) in ('perfis','testemunhos') and split_part(name,'/',2) = auth.uid()::text)
    )
  );

commit;

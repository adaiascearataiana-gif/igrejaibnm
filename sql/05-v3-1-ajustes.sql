-- IBNM 3.1 — ajustes pós-front (aplicado no Supabase em 2026-12-14)
-- Diretório: respeitar a preferência "mostrar telefone".
create or replace function public.ibnm_diretorio()
returns table (id uuid, nome text, foto text, telefone text, email text, ministerio text, bairro text, nascimento date)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, p.nome, p.foto_url,
         case when coalesce((p.prefs->>'diretorio_tel')::boolean, true) then p.telefone else '' end,
         case when coalesce((p.prefs->>'diretorio_email')::boolean, false) then p.email else '' end,
         p.ministerio, p.bairro,
         case when coalesce((p.prefs->>'diretorio_nasc')::boolean, true) then p.nascimento else null end
  from public.ibnm_perfis p
  where auth.uid() is not null
    and coalesce((p.prefs->>'diretorio')::boolean, false)
    and coalesce(p.situacao, 'membro') <> 'afastado'
  order by p.nome;
$$;
revoke all on function public.ibnm_diretorio() from public, anon;
grant execute on function public.ibnm_diretorio() to authenticated;

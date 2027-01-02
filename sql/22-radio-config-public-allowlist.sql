-- Rádio IBNM / Gestão IBNM: expose only an explicit public projection.
-- Migration 22: apply after 21-publicacao-administracao-principal.sql.
-- This candidate assumes the principal-administration function from migration 06.
begin;

create or replace function public.ibnm_config_publica()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $nexus$
  select jsonb_build_object(
    'nome', coalesce(valor->'nome', '""'::jsonb),
    'sigla', coalesce(valor->'sigla', '""'::jsonb),
    'pastor', coalesce(valor->'pastor', '""'::jsonb),
    'endereco', coalesce(valor->'endereco', '""'::jsonb),
    'numero', coalesce(valor->'numero', '""'::jsonb),
    'bairro', coalesce(valor->'bairro', '""'::jsonb),
    'cidade', coalesce(valor->'cidade', '""'::jsonb),
    'uf', coalesce(valor->'uf', '""'::jsonb),
    'cep', coalesce(valor->'cep', '""'::jsonb),
    'telefone', coalesce(valor->'telefone', '""'::jsonb),
    'whatsapp', coalesce(valor->'whatsapp', '""'::jsonb),
    'email', coalesce(valor->'email', '""'::jsonb),
    'boas_vindas', coalesce(valor->'boas_vindas', '""'::jsonb),
    'horarios', coalesce((
      select jsonb_agg(jsonb_build_object(
        'dia', coalesce(h->'dia', '""'::jsonb),
        'hora', coalesce(h->'hora', '""'::jsonb),
        'titulo', coalesce(h->'titulo', '""'::jsonb)
      ) order by ord)
      from jsonb_array_elements(
        case when jsonb_typeof(valor->'horarios') = 'array' then valor->'horarios' else '[]'::jsonb end
      ) with ordinality as horario(h, ord)
    ), '[]'::jsonb),
    'links', jsonb_build_object(
      'instagram', coalesce(valor->'links'->'instagram', '""'::jsonb),
      'youtube', coalesce(valor->'links'->'youtube', '""'::jsonb),
      'facebook', coalesce(valor->'links'->'facebook', '""'::jsonb),
      'site', coalesce(valor->'links'->'site', '""'::jsonb),
      'maps', coalesce(valor->'links'->'maps', '""'::jsonb)
    ),
    'pix', jsonb_build_object(
      'chave', coalesce(valor->'pix'->'chave', '""'::jsonb),
      'tipo', coalesce(valor->'pix'->'tipo', '"telefone"'::jsonb),
      'nome', coalesce(valor->'pix'->'nome', '""'::jsonb),
      'cidade', coalesce(valor->'pix'->'cidade', '""'::jsonb),
      'mensagem', coalesce(valor->'pix'->'mensagem', '""'::jsonb)
    ),
    'oferta', jsonb_build_object(
      'ativa', coalesce(valor->'oferta'->'ativa', 'true'::jsonb),
      'tipos', coalesce((
        select jsonb_agg(t order by ord)
        from jsonb_array_elements(
          case when jsonb_typeof(valor->'oferta'->'tipos') = 'array' then valor->'oferta'->'tipos' else '[]'::jsonb end
        ) with ordinality as tipo(t, ord)
        where jsonb_typeof(t) = 'string'
      ), '[]'::jsonb),
      'texto', coalesce(valor->'oferta'->'texto', '""'::jsonb)
    ),
    'radio', jsonb_build_object(
      'ativa', coalesce(valor->'radio'->'ativa', 'false'::jsonb),
      'modo', coalesce(valor->'radio'->'modo', '"playlist"'::jsonb),
      'ao_vivo', coalesce(valor->'radio'->'ao_vivo', 'false'::jsonb),
      'nome', coalesce(valor->'radio'->'nome', '"Rádio IBNM"'::jsonb),
      'slogan', coalesce(valor->'radio'->'slogan', '""'::jsonb),
      'url', coalesce(valor->'radio'->'url', '""'::jsonb),
      'capa', coalesce(valor->'radio'->'capa', '""'::jsonb),
      'mensagem', coalesce(valor->'radio'->'mensagem', '""'::jsonb),
      'fuso', coalesce(valor->'radio'->'fuso', '"America/Fortaleza"'::jsonb),
      'playlist_padrao', coalesce(valor->'radio'->'playlist_padrao', '""'::jsonb)
    ),
    'aovivo', jsonb_build_object(
      'ativo', coalesce(valor->'aovivo'->'ativo', 'false'::jsonb),
      'youtube', coalesce(valor->'aovivo'->'youtube', '""'::jsonb),
      'titulo', coalesce(valor->'aovivo'->'titulo', '""'::jsonb),
      'texto', coalesce(valor->'aovivo'->'texto', '""'::jsonb)
    ),
    'congregacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nome', coalesce(c->'nome', '""'::jsonb),
        'endereco', coalesce(c->'endereco', '""'::jsonb),
        'horario', coalesce(c->'horario', '""'::jsonb)
      ) order by ord)
      from jsonb_array_elements(
        case when jsonb_typeof(valor->'congregacoes') = 'array' then valor->'congregacoes' else '[]'::jsonb end
      ) with ordinality as congregacao(c, ord)
    ), '[]'::jsonb)
  )
  from public.ibnm_config
  where chave = 'igreja';
$nexus$;

-- Full configuration is reserved for the unique principal administrator.
-- Legacy is_adm flags alone are not sufficient after the principal-admin model.
create or replace function public.ibnm_config_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $nexus$
declare v_config jsonb;
begin
  if not public.ibnm_e_principal() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  select valor into v_config from public.ibnm_config where chave = 'igreja';
  return coalesce(v_config, '{}'::jsonb);
end;
$nexus$;

-- Keep the existing admin screen save path, but align its server-side guard
-- with the unique principal model rather than the legacy is_adm flag.
create or replace function public.ibnm_salvar_config_igreja(p_config jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $nexus$
begin
  if not public.ibnm_e_principal() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    raise exception 'Configuração inválida';
  end if;
  update public.ibnm_config
  set valor = coalesce(valor, '{}'::jsonb) || (p_config - 'radio'),
      atualizado_em = now()
  where chave = 'igreja';
  if not found then raise exception 'Configuração da igreja não encontrada'; end if;
end;
$nexus$;

revoke all on function public.ibnm_config_publica() from public;
revoke all on function public.ibnm_config_admin() from public, anon;
revoke all on function public.ibnm_salvar_config_igreja(jsonb) from public, anon;
grant execute on function public.ibnm_config_publica() to anon, authenticated;
grant execute on function public.ibnm_config_admin() to authenticated;
grant execute on function public.ibnm_salvar_config_igreja(jsonb) to authenticated;

-- The public and admin clients must use the guarded RPCs, never the raw JSON row.
revoke select on public.ibnm_config from anon, authenticated;

commit;

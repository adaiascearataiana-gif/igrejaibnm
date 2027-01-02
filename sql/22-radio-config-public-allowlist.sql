-- Rádio IBNM / Gestão IBNM: expose only an explicit public projection.
-- Migration 22: apply after 21-publicacao-administracao-principal.sql.
-- This candidate assumes the principal-administration function from migration 06.
begin;

-- Internal JSON shape guards: only scalar strings, booleans and string arrays cross the public boundary.
create or replace function public.ibnm_config_public_string(p_value jsonb, p_default jsonb)
returns jsonb language sql immutable set search_path = pg_catalog
as $guard$ select case when jsonb_typeof(p_value) = 'string' then p_value else p_default end; $guard$;

create or replace function public.ibnm_config_public_boolean(p_value jsonb, p_default jsonb)
returns jsonb language sql immutable set search_path = pg_catalog
as $guard$ select case when jsonb_typeof(p_value) = 'boolean' then p_value else p_default end; $guard$;

create or replace function public.ibnm_config_public_string_array(p_value jsonb)
returns jsonb language sql immutable set search_path = pg_catalog
as $guard$
  select coalesce(jsonb_agg(item order by ord), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_value) = 'array' then p_value else '[]'::jsonb end)
       with ordinality as entries(item, ord)
  where jsonb_typeof(item) = 'string';
$guard$;

create or replace function public.ibnm_config_publica()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $nexus$
  select jsonb_build_object(
    'nome', public.ibnm_config_public_string(valor->'nome', '""'::jsonb),
    'sigla', public.ibnm_config_public_string(valor->'sigla', '""'::jsonb),
    'pastor', public.ibnm_config_public_string(valor->'pastor', '""'::jsonb),
    'endereco', public.ibnm_config_public_string(valor->'endereco', '""'::jsonb),
    'numero', public.ibnm_config_public_string(valor->'numero', '""'::jsonb),
    'bairro', public.ibnm_config_public_string(valor->'bairro', '""'::jsonb),
    'cidade', public.ibnm_config_public_string(valor->'cidade', '""'::jsonb),
    'uf', public.ibnm_config_public_string(valor->'uf', '""'::jsonb),
    'cep', public.ibnm_config_public_string(valor->'cep', '""'::jsonb),
    'telefone', public.ibnm_config_public_string(valor->'telefone', '""'::jsonb),
    'whatsapp', public.ibnm_config_public_string(valor->'whatsapp', '""'::jsonb),
    'email', public.ibnm_config_public_string(valor->'email', '""'::jsonb),
    'boas_vindas', public.ibnm_config_public_string(valor->'boas_vindas', '""'::jsonb),
    'horarios', coalesce((
      select jsonb_agg(jsonb_build_object(
        'dia', public.ibnm_config_public_string(h->'dia', '""'::jsonb),
        'hora', public.ibnm_config_public_string(h->'hora', '""'::jsonb),
        'titulo', public.ibnm_config_public_string(h->'titulo', '""'::jsonb)
      ) order by ord)
      from jsonb_array_elements(
        case when jsonb_typeof(valor->'horarios') = 'array' then valor->'horarios' else '[]'::jsonb end
      ) with ordinality as horario(h, ord)
    ), '[]'::jsonb),
    'links', jsonb_build_object(
      'instagram', public.ibnm_config_public_string(valor->'links'->'instagram', '""'::jsonb),
      'youtube', public.ibnm_config_public_string(valor->'links'->'youtube', '""'::jsonb),
      'facebook', public.ibnm_config_public_string(valor->'links'->'facebook', '""'::jsonb),
      'site', public.ibnm_config_public_string(valor->'links'->'site', '""'::jsonb),
      'maps', public.ibnm_config_public_string(valor->'links'->'maps', '""'::jsonb)
    ),
    'pix', jsonb_build_object(
      'chave', public.ibnm_config_public_string(valor->'pix'->'chave', '""'::jsonb),
      'tipo', public.ibnm_config_public_string(valor->'pix'->'tipo', '"telefone"'::jsonb),
      'nome', public.ibnm_config_public_string(valor->'pix'->'nome', '""'::jsonb),
      'cidade', public.ibnm_config_public_string(valor->'pix'->'cidade', '""'::jsonb),
      'mensagem', public.ibnm_config_public_string(valor->'pix'->'mensagem', '""'::jsonb)
    ),
    'oferta', jsonb_build_object(
      'ativa', public.ibnm_config_public_boolean(valor->'oferta'->'ativa', 'true'::jsonb),
      'tipos', public.ibnm_config_public_string_array(valor->'oferta'->'tipos'),
      'texto', public.ibnm_config_public_string(valor->'oferta'->'texto', '""'::jsonb)
    ),
    'radio', jsonb_build_object(
      'ativa', public.ibnm_config_public_boolean(valor->'radio'->'ativa', 'false'::jsonb),
      'modo', public.ibnm_config_public_string(valor->'radio'->'modo', '"playlist"'::jsonb),
      'ao_vivo', public.ibnm_config_public_boolean(valor->'radio'->'ao_vivo', 'false'::jsonb),
      'nome', public.ibnm_config_public_string(valor->'radio'->'nome', '"Rádio IBNM"'::jsonb),
      'slogan', public.ibnm_config_public_string(valor->'radio'->'slogan', '""'::jsonb),
      'url', public.ibnm_config_public_string(valor->'radio'->'url', '""'::jsonb),
      'capa', public.ibnm_config_public_string(valor->'radio'->'capa', '""'::jsonb),
      'mensagem', public.ibnm_config_public_string(valor->'radio'->'mensagem', '""'::jsonb),
      'fuso', public.ibnm_config_public_string(valor->'radio'->'fuso', '"America/Fortaleza"'::jsonb),
      'playlist_padrao', public.ibnm_config_public_string(valor->'radio'->'playlist_padrao', '""'::jsonb)
    ),
    'aovivo', jsonb_build_object(
      'ativo', public.ibnm_config_public_boolean(valor->'aovivo'->'ativo', 'false'::jsonb),
      'youtube', public.ibnm_config_public_string(valor->'aovivo'->'youtube', '""'::jsonb),
      'titulo', public.ibnm_config_public_string(valor->'aovivo'->'titulo', '""'::jsonb),
      'texto', public.ibnm_config_public_string(valor->'aovivo'->'texto', '""'::jsonb)
    ),
    'congregacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nome', public.ibnm_config_public_string(c->'nome', '""'::jsonb),
        'endereco', public.ibnm_config_public_string(c->'endereco', '""'::jsonb),
        'horario', public.ibnm_config_public_string(c->'horario', '""'::jsonb)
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

revoke all on function public.ibnm_config_public_string(jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.ibnm_config_public_boolean(jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.ibnm_config_public_string_array(jsonb) from public, anon, authenticated;
revoke all on function public.ibnm_config_publica() from public;
revoke all on function public.ibnm_config_admin() from public, anon;
revoke all on function public.ibnm_salvar_config_igreja(jsonb) from public, anon;
grant execute on function public.ibnm_config_publica() to anon, authenticated;
grant execute on function public.ibnm_config_admin() to authenticated;
grant execute on function public.ibnm_salvar_config_igreja(jsonb) to authenticated;

-- The public and admin clients must use the guarded RPCs, never the raw JSON row.
revoke select on public.ibnm_config from anon, authenticated;

commit;

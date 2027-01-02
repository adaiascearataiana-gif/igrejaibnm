-- Synthetic security characterization for Rádio IBNM.
-- Run ONLY on disposable PostgreSQL after sql/tests/homologation-bootstrap.sql,
-- sql/01-base.sql, sql/02-radio.sql and sql/22-radio-config-public-allowlist.sql.
-- All marker data and telemetry rows are synthetic and rolled back.
\set ON_ERROR_STOP on
BEGIN;

-- Probe the current broad anon SELECT policy using a synthetic marker only.
UPDATE public.ibnm_config
SET valor = jsonb_set(coalesce(valor,'{}'::jsonb), '{__synthetic_private_marker}',
                      to_jsonb('radio-probe-only'::text), true)
WHERE chave='igreja';

-- Add canary fields inside public arrays and nested objects. The public RPC
-- must rebuild every nested shape from its documented allowlist.
UPDATE public.ibnm_config
SET valor = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(coalesce(valor,'{}'::jsonb), '{horarios}',
        '[{"dia":"Domingo","hora":"18:00","titulo":"Culto","__synthetic_private_marker":"nested-secret"}]'::jsonb, true),
      '{congregacoes}',
        '[{"nome":"Congregação teste","endereco":"Rua Teste","horario":"Domingo","__synthetic_private_marker":"nested-secret"}]'::jsonb, true),
    '{pix,__synthetic_private_marker}', '"nested-secret"'::jsonb, true),
  '{oferta,tipos}', '["Dízimo",{"__synthetic_private_marker":"nested-secret"}]'::jsonb, true)
WHERE chave='igreja';
-- Malformed scalar slots and array entries must not carry nested JSON.
UPDATE public.ibnm_config
SET valor = jsonb_set(
  jsonb_set(
    jsonb_set(coalesce(valor,'{}'::jsonb), '{pix,chave}',
      '{"value":"fake","__synthetic_private_marker":"scalar-secret"}'::jsonb, true),
    '{links,instagram}',
      '{"url":"https://example.invalid","__synthetic_private_marker":"scalar-secret"}'::jsonb, true),
  '{oferta,tipos}',
    '["Dízimo",{"__synthetic_private_marker":"array-secret"},"Missões"]'::jsonb, true)
WHERE chave='igreja';
UPDATE public.ibnm_config
SET valor = jsonb_set(
  jsonb_set(coalesce(valor,'{}'::jsonb), '{horarios}',
    '[{"dia":{"__synthetic_private_marker":"nested-secret"},"hora":"18:00","titulo":"Culto"}]'::jsonb, true),
  '{oferta,ativa}', 'false'::jsonb, true)
WHERE chave='igreja';

-- Create a principal, a legacy is_adm account, and an ordinary account.
-- The first profile is promoted by the base bootstrap trigger.
INSERT INTO auth.users (id,email,raw_user_meta_data,raw_app_meta_data)
VALUES
 ('00000000-0000-4000-8000-000000000123','radio-admin@example.invalid','{"nome":"Synthetic Radio Principal"}','{"provider":"email"}'),
 ('70000000-0000-4000-8000-000000000102','radio-legacy-admin@example.invalid','{"nome":"Synthetic Legacy Admin"}','{"provider":"email"}'),
 ('70000000-0000-4000-8000-000000000103','radio-user@example.invalid','{"nome":"Synthetic Radio User"}','{"provider":"email"}')
ON CONFLICT (id) DO NOTHING;

-- A principal may still encounter old accounts with is_adm=true.
-- This synthetic legacy admin must not inherit the principal-only config screen.
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000123',true);
UPDATE public.ibnm_perfis SET is_adm=true
WHERE id='70000000-0000-4000-8000-000000000102';

-- Seed the synthetic radio track before assuming the anon role.
INSERT INTO public.ibnm_radio_musicas(id,titulo,artista,duracao_seg,url,ativo)
VALUES ('70000000-0000-4000-8000-000000000001','Synthetic telemetry track','Synthetic test',60,
        'https://example.invalid/synthetic.mp3',true);

SET LOCAL ROLE anon;
DO $probe$
DECLARE config jsonb;
BEGIN
  IF has_table_privilege('anon','public.ibnm_config','SELECT') THEN
    RAISE EXCEPTION 'anon must not have direct SELECT on ibnm_config';
  END IF;
  config := public.ibnm_config_publica();
  IF config ? '__synthetic_private_marker' THEN
    RAISE EXCEPTION 'Public config RPC leaked a synthetic private marker';
  END IF;
  IF (config->'horarios'->0) ? '__synthetic_private_marker'
     OR (config->'congregacoes'->0) ? '__synthetic_private_marker'
     OR (config->'pix') ? '__synthetic_private_marker'
     OR (config->'pix'->'chave') ? '__synthetic_private_marker'
     OR (config->'links'->'instagram') ? '__synthetic_private_marker'
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(config->'oferta'->'tipos') x
                WHERE jsonb_typeof(x) <> 'string')
     OR ((config->'horarios'->0->'dia') ? '__synthetic_private_marker')
     OR config->'oferta'->'ativa' <> 'false'::jsonb THEN
    RAISE EXCEPTION 'Public config RPC leaked a nested synthetic private marker';
  END IF;
  IF config->>'nome' IS NULL OR NOT (config ? 'radio') OR NOT (config ? 'pix') THEN
    RAISE EXCEPTION 'Public config projection omitted fields required by the app';
  END IF;
  IF has_function_privilege('anon','public.ibnm_config_admin()','EXECUTE') THEN
    RAISE EXCEPTION 'anon must not execute the admin config RPC';
  END IF;
  IF has_function_privilege('anon','public.ibnm_salvar_config_igreja(jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'anon must not execute the admin save RPC';
  END IF;
  RAISE NOTICE 'PUBLIC CONFIG PASS: direct table SELECT denied; allowlisted RPC excludes arbitrary JSON keys';
END
$probe$;

RESET ROLE;

-- Admin settings screen uses the admin RPC; ordinary authenticated users must be denied.
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000123',true);
SET LOCAL ROLE authenticated;
DO $probe$
DECLARE config jsonb;
BEGIN
  IF has_table_privilege('authenticated','public.ibnm_config','SELECT') THEN
    RAISE EXCEPTION 'authenticated must not have direct SELECT on ibnm_config';
  END IF;
  config := public.ibnm_config_admin();
  IF config->>'__synthetic_private_marker' <> 'radio-probe-only' THEN
    RAISE EXCEPTION 'Admin RPC did not return the complete config to the synthetic principal';
  END IF;
  PERFORM public.ibnm_salvar_config_igreja('{"nome":"Synthetic Church Updated"}'::jsonb);
  config := public.ibnm_config_admin();
  IF config->>'nome' <> 'Synthetic Church Updated' THEN
    RAISE EXCEPTION 'Synthetic principal could not save church settings';
  END IF;
  RAISE NOTICE 'ADMIN CONFIG PASS: principal can read and save the complete config through protected RPCs';
END
$probe$;
RESET ROLE;

SELECT set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000102',true);
SET LOCAL ROLE authenticated;
DO $probe$
BEGIN
  IF NOT public.ibnm_is_adm() OR public.ibnm_e_principal() THEN
    RAISE EXCEPTION 'Synthetic legacy account must be is_adm but not principal';
  END IF;
  BEGIN
    PERFORM public.ibnm_config_admin();
    RAISE EXCEPTION 'Legacy is_adm account unexpectedly read principal-only config';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ADMIN CONFIG PASS: legacy is_adm without principal status denied';
  END;
  BEGIN
    PERFORM public.ibnm_salvar_config_igreja('{"nome":"Unauthorized Change"}'::jsonb);
    RAISE EXCEPTION 'Legacy is_adm account unexpectedly saved principal-only config';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ADMIN SAVE PASS: legacy is_adm without principal status denied';
  END;
END
$probe$;
RESET ROLE;

SELECT set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000103',true);
SET LOCAL ROLE authenticated;
DO $probe$
BEGIN
  BEGIN
    PERFORM public.ibnm_config_admin();
    RAISE EXCEPTION 'Ordinary authenticated user unexpectedly read admin config';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ADMIN CONFIG PASS: ordinary authenticated user denied';
  END;
END
$probe$;
RESET ROLE;

-- Verify telemetry RPC exposure and bounded synthetic abuse characteristics.
DO $probe$
BEGIN
  IF NOT has_function_privilege('anon','public.ibnm_radio_batida(text)','EXECUTE') THEN
    RAISE EXCEPTION 'Expected current anon EXECUTE grant on ibnm_radio_batida';
  END IF;
  IF NOT has_function_privilege('anon','public.ibnm_radio_contagem()','EXECUTE') THEN
    RAISE EXCEPTION 'Expected current anon EXECUTE grant on ibnm_radio_contagem';
  END IF;
  IF NOT has_function_privilege('anon','public.ibnm_radio_tocou(uuid,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Expected current anon EXECUTE grant on ibnm_radio_tocou(uuid,text)';
  END IF;
  IF has_table_privilege('anon','public.ibnm_radio_ouvintes','SELECT')
     OR has_table_privilege('anon','public.ibnm_radio_tocadas','SELECT') THEN
    RAISE EXCEPTION 'Telemetry base tables should remain inaccessible directly to anon';
  END IF;
END
$probe$;

DO $probe$
DECLARE i integer; n integer; ok boolean;
BEGIN
  IF public.ibnm_radio_batida('short') <> 0 THEN
    RAISE EXCEPTION 'Short heartbeat session must be rejected by current function';
  END IF;
  FOR i IN 1..12 LOOP
    n := public.ibnm_radio_batida('radio-probe-session-' || lpad(i::text,4,'0'));
  END LOOP;
  IF n < 12 THEN RAISE EXCEPTION 'Expected 12 bounded synthetic listener sessions, got %',n; END IF;

  IF public.ibnm_radio_tocou('70000000-0000-4000-8000-000000000001'::uuid,'short') THEN
    RAISE EXCEPTION 'Short play session must be rejected';
  END IF;
  FOR i IN 1..12 LOOP
    ok := public.ibnm_radio_tocou(
      '70000000-0000-4000-8000-000000000001'::uuid,
      'radio-probe-play-' || lpad(i::text,4,'0')
    );
    IF NOT ok THEN RAISE EXCEPTION 'Expected first play event for synthetic session %',i; END IF;
  END LOOP;
  IF public.ibnm_radio_tocou('70000000-0000-4000-8000-000000000001'::uuid,'radio-probe-play-0001') THEN
    RAISE EXCEPTION 'Duplicate same-session/same-track event inside 30s should be deduplicated';
  END IF;
  IF public.ibnm_radio_contagem() < 12 THEN
    RAISE EXCEPTION 'Expected aggregate listener count from synthetic sessions';
  END IF;
END
$probe$;

RESET ROLE;
DO $verify$
DECLARE listeners integer; plays integer;
BEGIN
  SELECT count(*) INTO listeners FROM public.ibnm_radio_ouvintes;
  SELECT count(*) INTO plays FROM public.ibnm_radio_tocadas;
  IF listeners <> 12 THEN RAISE EXCEPTION 'Expected 12 synthetic listener rows, got %',listeners; END IF;
  IF plays <> 12 THEN RAISE EXCEPTION 'Expected 12 synthetic play rows after deduplication, got %',plays; END IF;
  RAISE NOTICE 'CURRENT TELEMETRY CHARACTERIZED: 12 distinct session IDs accepted; no rate-limit guard is present in the inspected RPC definitions';
END
$verify$;

ROLLBACK;

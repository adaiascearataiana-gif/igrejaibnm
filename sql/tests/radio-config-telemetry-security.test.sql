-- Synthetic security characterization for Rádio IBNM.
-- Run ONLY on disposable PostgreSQL after sql/tests/homologation-bootstrap.sql,
-- sql/01-base.sql and sql/02-radio.sql. This test documents current permissions;
-- it does not alter policies, grants, credentials, or production data.
\set ON_ERROR_STOP on
BEGIN;

-- Probe the current broad anon SELECT policy using a synthetic marker only.
UPDATE public.ibnm_config
SET valor = jsonb_set(coalesce(valor,'{}'::jsonb), '{__synthetic_private_marker}',
                      to_jsonb('radio-probe-only'::text), true)
WHERE chave='igreja';
DO $probe$
BEGIN
  IF NOT FOUND THEN RAISE EXCEPTION 'Expected synthetic church config row'; END IF;
END
$probe$;

SET LOCAL ROLE anon;
DO $probe$
DECLARE marker text;
BEGIN
  SELECT valor->>'__synthetic_private_marker' INTO marker
  FROM public.ibnm_config WHERE chave='igreja';
  IF marker <> 'radio-probe-only' THEN
    RAISE EXCEPTION 'Expected to observe current whole-row anon config exposure; got %', marker;
  END IF;
  RAISE NOTICE 'KNOWN EXPOSURE CONFIRMED: anon can read arbitrary JSON keys from ibnm_config.valor';
END
$probe$;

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

DO $seed$
BEGIN
  INSERT INTO public.ibnm_radio_musicas(id,titulo,artista,duracao_seg,url,ativo)
  VALUES ('70000000-0000-4000-8000-000000000001','Synthetic telemetry track','Synthetic test',60,
          'https://example.invalid/synthetic.mp3',true);
END
$seed$;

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

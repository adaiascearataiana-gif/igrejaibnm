-- Rádio IBNM: telemetry + public RLS contract tests.
-- Runs only in ephemeral PostgreSQL CI. All fixtures are synthetic; transaction rolls back.
begin;

do $$
declare t text;
begin
  foreach t in array array[
    'ibnm_radio_musicas','ibnm_radio_playlists','ibnm_radio_playlist_itens',
    'ibnm_radio_grade','ibnm_radio_pedidos','ibnm_radio_ouvintes','ibnm_radio_tocadas'
  ] loop
    if not exists (
      select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=t and c.relrowsecurity
    ) then raise exception 'RLS not enabled on public.%', t; end if;
  end loop;
end $$;

do $$
begin
  if to_regprocedure('public.ibnm_radio_batida(text)') is null
     or to_regprocedure('public.ibnm_radio_contagem()') is null
     or to_regprocedure('public.ibnm_radio_tocou(uuid)') is null
     or to_regprocedure('public.ibnm_radio_tocou(uuid,text)') is null then
    raise exception 'Expected radio telemetry function is missing';
  end if;
  if not has_function_privilege('anon','public.ibnm_radio_batida(text)','EXECUTE')
     or not has_function_privilege('anon','public.ibnm_radio_contagem()','EXECUTE')
     or not has_function_privilege('anon','public.ibnm_radio_tocou(uuid)','EXECUTE') then
    raise exception 'Anonymous player telemetry grants differ from the documented public-player contract';
  end if;
end $$;

insert into public.ibnm_radio_musicas (id,titulo,artista,duracao_seg,url,ativo) values
 ('10000000-0000-4000-8000-000000000001','Synthetic active','Test',180,'https://audio.example.invalid/active.mp3',true),
 ('10000000-0000-4000-8000-000000000002','Synthetic inactive','Test',180,'https://audio.example.invalid/inactive.mp3',false);
insert into public.ibnm_radio_playlists (id,nome,ativa) values
 ('20000000-0000-4000-8000-000000000001','Synthetic active playlist',true),
 ('20000000-0000-4000-8000-000000000002','Synthetic inactive playlist',false);
insert into public.ibnm_radio_playlist_itens (id,playlist_id,musica_id,ordem) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',1),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002',1);

set local role anon;
do $$
declare n integer;
begin
  select count(*) into n from public.ibnm_radio_musicas;
  if n <> 1 then raise exception 'Anonymous role should see only active tracks; got %', n; end if;
  select count(*) into n from public.ibnm_radio_playlists;
  if n <> 1 then raise exception 'Anonymous role should see only active playlists; got %', n; end if;
  select count(*) into n from public.ibnm_radio_playlist_itens;
  if n <> 1 then raise exception 'Anonymous role should see only items joining active playlist and track; got %', n; end if;
  if public.ibnm_radio_batida('synthetic-listener-0001') < 1 then
    raise exception 'Synthetic heartbeat did not register';
  end if;
  if not public.ibnm_radio_tocou('10000000-0000-4000-8000-000000000001','synthetic-listener-0001') then
    raise exception 'First synthetic playback should be registered';
  end if;
  if public.ibnm_radio_tocou('10000000-0000-4000-8000-000000000001','synthetic-listener-0001') then
    raise exception 'Duplicate playback within 30 seconds should be suppressed';
  end if;
  if public.ibnm_radio_tocou('10000000-0000-4000-8000-000000000002','synthetic-listener-0001') then
    raise exception 'Inactive track playback should be rejected';
  end if;
end $$;
reset role;

do $$
begin
  if not exists (select 1 from public.ibnm_radio_ouvintes where sessao='synthetic-listener-0001') then
    raise exception 'Heartbeat telemetry row was not written';
  end if;
  if (select count(*) from public.ibnm_radio_tocadas where musica_id='10000000-0000-4000-8000-000000000001' and sessao='synthetic-listener-0001') <> 1 then
    raise exception 'Play telemetry row was not written for active track';
  end if;
  update public.ibnm_radio_ouvintes set visto_em=clock_timestamp()-interval '25 seconds' where sessao='synthetic-listener-0001';
  perform public.ibnm_radio_batida('synthetic-listener-0001');
  if (select visto_em <= clock_timestamp()-interval '10 seconds' from public.ibnm_radio_ouvintes where sessao='synthetic-listener-0001') then
    raise exception 'Heartbeat should refresh after the 20-second throttle window';
  end if;
  perform public.ibnm_radio_batida('synthetic-listener-0001');
  if (select count(*) from public.ibnm_radio_ouvintes where sessao='synthetic-listener-0001') <> 1 then
    raise exception 'Heartbeat upsert should keep one row per session';
  end if;
  perform public.ibnm_radio_batida('short');
  if exists (select 1 from public.ibnm_radio_ouvintes where sessao='short') then
    raise exception 'Invalid short heartbeat session was persisted';
  end if;
end $$;

rollback;

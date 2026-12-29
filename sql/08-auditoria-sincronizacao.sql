-- IBNM: auditoria de alterações administrativas, espaço pessoal e lembretes.
begin;
create table if not exists public.ibnm_auditoria (
  id bigint generated always as identity primary key,
  tabela text not null, operacao text not null, registro text,
  ator uuid, em timestamptz not null default now()
);
create index if not exists ibnm_auditoria_em on public.ibnm_auditoria (em desc, id desc);
alter table public.ibnm_auditoria enable row level security;
revoke all on public.ibnm_auditoria from anon, authenticated;
grant select on public.ibnm_auditoria to authenticated;
drop policy if exists ibnm_auditoria_leitura on public.ibnm_auditoria;
create policy ibnm_auditoria_leitura on public.ibnm_auditoria for select to authenticated using (public.ibnm_is_adm());

-- Registra apenas metadados. Não copia textos, contatos ou pedidos.
create or replace function public.ibnm_auditar_alteracao()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare linha jsonb; anterior jsonb;
begin
  if tg_op = 'DELETE' then linha := to_jsonb(old); else linha := to_jsonb(new); end if;
  if tg_table_name = 'ibnm_perfis' then
    if tg_op <> 'UPDATE' then return new; end if;
    anterior := to_jsonb(old);
    if linha->'is_adm' is not distinct from anterior->'is_adm' then return new; end if;
  end if;
  insert into public.ibnm_auditoria(tabela,operacao,registro,ator)
  values (tg_table_name,tg_op,coalesce(linha->>'id',linha->>'chave',linha->>'secao_id'),auth.uid());
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.ibnm_auditar_alteracao() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array[
    'ibnm_config','ibnm_devocionais','ibnm_palavras','ibnm_avisos','ibnm_eventos',
    'ibnm_sermoes','ibnm_cursos','ibnm_aulas','ibnm_grupos','ibnm_albuns','ibnm_fotos',
    'ibnm_escalas','ibnm_louvor','ibnm_setlists','ibnm_campanhas','ibnm_transparencia',
    'ibnm_radio_musicas','ibnm_radio_playlists','ibnm_radio_playlist_itens','ibnm_radio_grade',
    'ibnm_secao_adms','ibnm_secoes','ibnm_perfis'
  ] loop
    execute format('drop trigger if exists ibnm_auditar on public.%I',t);
    execute format('create trigger ibnm_auditar after insert or update or delete on public.%I for each row execute function public.ibnm_auditar_alteracao()',t);
  end loop;
end $$;

create table if not exists public.ibnm_espacos_pessoais (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dados jsonb not null default '{"atalhos":[],"eventos":[],"tarefas":{}}'::jsonb,
  versao bigint not null default 1,
  lembretes boolean not null default false,
  atualizado_em timestamptz not null default now(),
  check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 100000
    and jsonb_typeof(dados->'atalhos') = 'array'
    and jsonb_typeof(dados->'eventos') = 'array'
    and jsonb_typeof(dados->'tarefas') = 'object')
);
alter table public.ibnm_espacos_pessoais enable row level security;
revoke all on public.ibnm_espacos_pessoais from anon, authenticated;
grant select on public.ibnm_espacos_pessoais to authenticated;
drop policy if exists ibnm_espaco_proprio on public.ibnm_espacos_pessoais;
create policy ibnm_espaco_proprio on public.ibnm_espacos_pessoais for select to authenticated using (user_id = auth.uid());

-- Controle de versão evita sobrescrever alterações de outro aparelho.
create or replace function public.ibnm_salvar_espaco(p_dados jsonb, p_versao bigint)
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare v bigint;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if p_versao = 0 then
    insert into public.ibnm_espacos_pessoais(user_id,dados) values(auth.uid(),p_dados)
    on conflict do nothing returning versao into v;
  else
    update public.ibnm_espacos_pessoais set dados=p_dados, versao=versao+1, atualizado_em=now()
    where user_id=auth.uid() and versao=p_versao returning versao into v;
  end if;
  if v is null then raise exception 'Conflito de versão' using errcode='40001'; end if;
  return v;
end $$;
create or replace function public.ibnm_preferir_lembretes(p_ativo boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  update public.ibnm_espacos_pessoais set lembretes=p_ativo where user_id=auth.uid();
  if not found then raise exception 'Ative a sincronização primeiro'; end if;
end $$;
create or replace function public.ibnm_apagar_espaco()
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  delete from public.ibnm_espacos_pessoais where user_id=auth.uid();
end $$;
revoke all on function public.ibnm_salvar_espaco(jsonb,bigint), public.ibnm_preferir_lembretes(boolean), public.ibnm_apagar_espaco() from public, anon;
grant execute on function public.ibnm_salvar_espaco(jsonb,bigint), public.ibnm_preferir_lembretes(boolean), public.ibnm_apagar_espaco() to authenticated;

create table if not exists public.ibnm_lembretes_enviados (
  user_id uuid not null references auth.users(id) on delete cascade,
  evento_id uuid not null references public.ibnm_eventos(id) on delete cascade,
  ocorrencia date not null, primary key(user_id,evento_id,ocorrencia)
);
alter table public.ibnm_lembretes_enviados enable row level security;
revoke all on public.ibnm_lembretes_enviados from anon, authenticated;
-- Horário local da igreja. Somente pessoas que ativaram a opção recebem avisos na caixa.
create or replace function public.ibnm_gerar_lembretes()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; total integer := 0; inserido integer;
begin
  for r in
    select s.user_id,e.id,e.titulo,d::date as dia
    from public.ibnm_espacos_pessoais s
    join public.ibnm_eventos e on (s.dados->'eventos') ? e.id::text
    cross join lateral generate_series(
      (now() at time zone 'America/Fortaleza')::date,
      (now() at time zone 'America/Fortaleza')::date + 1, interval '1 day') d
    where s.lembretes and e.publicado and e.hora is not null
      and ((e.recorrente and e.dia_semana = extract(dow from d)::int)
        or (not coalesce(e.recorrente,false) and e.data=d::date))
      and ((d::date + e.hora) at time zone 'America/Fortaleza') > now()
      and ((d::date + e.hora) at time zone 'America/Fortaleza') <= now() + interval '24 hours'
  loop
    insert into public.ibnm_lembretes_enviados values(r.user_id,r.id,r.dia) on conflict do nothing;
    get diagnostics inserido = row_count;
    if inserido = 1 then
      insert into public.ibnm_caixa(user_id,titulo,corpo,link,icone)
      values(r.user_id,'Lembrete de evento',r.titulo,'/agenda/' || r.id,'📅');
      total := total + 1;
    end if;
  end loop;
  return total;
end $$;
revoke all on function public.ibnm_gerar_lembretes() from public, anon, authenticated;
select cron.schedule('ibnm-lembretes', '*/15 * * * *', 'select public.ibnm_gerar_lembretes()');

create or replace function public.ibnm_indicadores_gerais()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.ibnm_is_adm() then raise exception 'Acesso restrito' using errcode='42501'; end if;
  return jsonb_build_object(
    'contas', (select count(*) from public.ibnm_perfis),
    'novas_contas', (select count(*) from public.ibnm_perfis where criado_em >= now()-interval '7 days'),
    'eventos', (select count(*) from public.ibnm_eventos where publicado),
    'visitantes', (select count(*) from public.ibnm_pessoas where primeira_visita >= (now() at time zone 'America/Fortaleza')::date - 6),
    'radio_reproducoes', (select count(*) from public.ibnm_radio_tocadas where em >= now()-interval '7 days'),
    'radio_musicas', (select count(*) from public.ibnm_radio_musicas),
    'alteracoes', (select count(*) from public.ibnm_auditoria where em >= now()-interval '7 days')
  );
end $$;
revoke all on function public.ibnm_indicadores_gerais() from public, anon;
grant execute on function public.ibnm_indicadores_gerais() to authenticated;
commit;

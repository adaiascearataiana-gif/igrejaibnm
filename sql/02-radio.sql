-- ============================================================
--  RÁDIO IBNM  —  banco de dados da rádio online (versão 1.1)
--
--  Como usar:
--    Supabase  ->  SQL Editor  ->  New query  ->  cole tudo  ->  Run
--  Rode DEPOIS do 01-base.sql. Pode rodar quantas vezes quiser:
--  não apaga nada que já exista.
-- ============================================================

-- ------------------------------------------------------------
-- 1. MÚSICAS (biblioteca da rádio)
-- ------------------------------------------------------------
create table if not exists public.ibnm_radio_musicas (
  id            uuid primary key default gen_random_uuid(),
  titulo        text not null default '',
  artista       text not null default '',
  album         text not null default '',
  categoria     text not null default 'louvor',   -- louvor, adoracao, hino, infantil, pregacao, vinheta, aviso, outros
  duracao_seg   numeric(10,2) not null default 0, -- duração em segundos (medida no envio)
  url           text not null default '',         -- endereço do áudio
  arquivo       text not null default '',         -- caminho na pasta "radio" (vazio quando é link externo)
  capa          text not null default '',
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists ibnm_radio_musicas_ativo_idx on public.ibnm_radio_musicas (ativo);

drop trigger if exists ibnm_radio_musicas_toque on public.ibnm_radio_musicas;
create trigger ibnm_radio_musicas_toque before update on public.ibnm_radio_musicas
  for each row execute function public.ibnm_toque();

-- ------------------------------------------------------------
-- 2. PLAYLISTS (listas de músicas) e seus itens
-- ------------------------------------------------------------
create table if not exists public.ibnm_radio_playlists (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null default '',
  descricao     text not null default '',
  embaralhar    boolean not null default false,
  ativa         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists ibnm_radio_playlists_toque on public.ibnm_radio_playlists;
create trigger ibnm_radio_playlists_toque before update on public.ibnm_radio_playlists
  for each row execute function public.ibnm_toque();

create table if not exists public.ibnm_radio_playlist_itens (
  id          uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.ibnm_radio_playlists(id) on delete cascade,
  musica_id   uuid not null references public.ibnm_radio_musicas(id) on delete cascade,
  ordem       int not null default 0,
  criado_em   timestamptz not null default now()
);

create index if not exists ibnm_radio_itens_playlist_idx on public.ibnm_radio_playlist_itens (playlist_id, ordem);

-- ------------------------------------------------------------
-- 3. GRADE DE PROGRAMAÇÃO (o que toca em cada horário)
-- ------------------------------------------------------------
create table if not exists public.ibnm_radio_grade (
  id            uuid primary key default gen_random_uuid(),
  titulo        text not null default '',          -- nome do programa
  locutor       text not null default '',
  descricao     text not null default '',
  dia_semana    int check (dia_semana between 0 and 6),   -- 0 = domingo; vazio = todos os dias
  hora_ini      time not null,
  hora_fim      time not null,                     -- se for menor que o início, vai até depois da meia-noite
  playlist_id   uuid references public.ibnm_radio_playlists(id) on delete set null,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists ibnm_radio_grade_toque on public.ibnm_radio_grade;
create trigger ibnm_radio_grade_toque before update on public.ibnm_radio_grade
  for each row execute function public.ibnm_toque();

-- ------------------------------------------------------------
-- 4. PEDIDOS DE MÚSICA E DEDICATÓRIAS
-- ------------------------------------------------------------
create table if not exists public.ibnm_radio_pedidos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null default '',
  musica    text not null default '',
  mensagem  text not null default '',
  status    text not null default 'pendente' check (status in ('pendente','atendido','recusado')),
  criado_em timestamptz not null default now()
);

create index if not exists ibnm_radio_pedidos_status_idx on public.ibnm_radio_pedidos (status, criado_em desc);

-- ------------------------------------------------------------
-- 5. OUVINTES ONLINE e MÚSICAS TOCADAS (estatísticas)
-- ------------------------------------------------------------
create table if not exists public.ibnm_radio_ouvintes (
  sessao   text primary key,
  visto_em timestamptz not null default now()
);

create table if not exists public.ibnm_radio_tocadas (
  id        bigserial primary key,
  musica_id uuid not null references public.ibnm_radio_musicas(id) on delete cascade,
  em        timestamptz not null default now()
);

create index if not exists ibnm_radio_tocadas_em_idx on public.ibnm_radio_tocadas (em desc);

-- ------------------------------------------------------------
-- 6. FUNÇÕES (ouvintes, contagem e estatísticas)
-- ------------------------------------------------------------

-- "Estou ouvindo": registra o ouvinte e devolve quantos estão online agora.
create or replace function public.ibnm_radio_batida(p_sessao text)
returns int
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare n int;
begin
  if p_sessao is null or length(p_sessao) < 8 or length(p_sessao) > 64 then
    return 0;
  end if;
  insert into public.ibnm_radio_ouvintes (sessao, visto_em)
  values (p_sessao, clock_timestamp())
  on conflict (sessao) do update set visto_em = excluded.visto_em
  where public.ibnm_radio_ouvintes.visto_em < clock_timestamp() - interval '20 seconds';
  if random() < 0.05 then
    delete from public.ibnm_radio_ouvintes where visto_em < now() - interval '15 minutes';
  end if;
  select count(*) into n from public.ibnm_radio_ouvintes where visto_em > now() - interval '100 seconds';
  return n;
end;
$$;

-- Só conta quantos estão ouvindo (sem registrar ninguém).
create or replace function public.ibnm_radio_contagem()
returns int
language sql stable security definer
set search_path = public, pg_temp
as $$
  select count(*)::int from public.ibnm_radio_ouvintes where visto_em > now() - interval '100 seconds';
$$;

-- Marca que uma música começou a tocar para um ouvinte.
create or replace function public.ibnm_radio_tocou(p_musica uuid)
returns void
language sql security definer
set search_path = public, pg_temp
as $$
  insert into public.ibnm_radio_tocadas (musica_id)
  select m.id from public.ibnm_radio_musicas m where m.id = p_musica and m.ativo;
$$;

-- Registra início de faixa uma vez por sessão em janela de 30 segundos.
-- A sobrecarga mantém a RPC antiga compatível durante a migração gradual do player.
alter table public.ibnm_radio_tocadas add column if not exists sessao text;
create index if not exists ibnm_radio_tocadas_sessao_musica_em_idx
  on public.ibnm_radio_tocadas (sessao, musica_id, em desc)
  where sessao is not null;

create or replace function public.ibnm_radio_tocou(p_musica uuid, p_sessao text)
returns boolean
language plpgsql security definer
set search_path = public, pg_temp
as $radio$
declare v_agora timestamptz := clock_timestamp();
begin
  if p_sessao is null or length(p_sessao) < 8 or length(p_sessao) > 64 then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_sessao || ':' || p_musica::text, 0));
  if not exists (select 1 from public.ibnm_radio_musicas where id = p_musica and ativo) then
    return false;
  end if;
  if exists (
    select 1 from public.ibnm_radio_tocadas
    where sessao = p_sessao and musica_id = p_musica
      and em > v_agora - interval '30 seconds'
  ) then
    return false;
  end if;
  insert into public.ibnm_radio_tocadas (musica_id, sessao, em)
  values (p_musica, p_sessao, v_agora);
  return true;
end;
$radio$;

revoke all on function public.ibnm_radio_tocou(uuid,text) from public;
grant execute on function public.ibnm_radio_tocou(uuid,text) to anon, authenticated;

-- Números do painel (só administrador).
create or replace function public.ibnm_radio_stats()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare inicio_hoje timestamptz;
begin
  if not public.ibnm_is_adm() then
    raise exception 'permission denied';
  end if;
  inicio_hoje := date_trunc('day', now() at time zone 'America/Fortaleza') at time zone 'America/Fortaleza';
  return jsonb_build_object(
    'ouvintes_agora', (select count(*) from public.ibnm_radio_ouvintes where visto_em > now() - interval '100 seconds'),
    'reproducoes_hoje', (select count(*) from public.ibnm_radio_tocadas where em >= inicio_hoje),
    'reproducoes_7d', (select count(*) from public.ibnm_radio_tocadas where em >= now() - interval '7 days'),
    'pedidos_pendentes', (select count(*) from public.ibnm_radio_pedidos where status = 'pendente'),
    'musicas', (select count(*) from public.ibnm_radio_musicas),
    'playlists', (select count(*) from public.ibnm_radio_playlists),
    'top', (
      select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select m.titulo, m.artista, count(*) as total
        from public.ibnm_radio_tocadas x
        join public.ibnm_radio_musicas m on m.id = x.musica_id
        where x.em >= now() - interval '30 days'
        group by m.id, m.titulo, m.artista
        order by count(*) desc
        limit 10
      ) t
    )
  );
end;
$$;

revoke all on function public.ibnm_radio_batida(text) from public;
revoke all on function public.ibnm_radio_contagem() from public;
revoke all on function public.ibnm_radio_tocou(uuid) from public;
revoke all on function public.ibnm_radio_stats() from public, anon;
grant execute on function public.ibnm_radio_batida(text) to anon, authenticated;
grant execute on function public.ibnm_radio_contagem() to anon, authenticated;
grant execute on function public.ibnm_radio_tocou(uuid) to anon, authenticated;
grant execute on function public.ibnm_radio_stats() to authenticated;

-- ------------------------------------------------------------
-- 7. SEGURANÇA (RLS)
-- ------------------------------------------------------------
alter table public.ibnm_radio_musicas         enable row level security;
alter table public.ibnm_radio_playlists       enable row level security;
alter table public.ibnm_radio_playlist_itens  enable row level security;
alter table public.ibnm_radio_grade           enable row level security;
alter table public.ibnm_radio_pedidos         enable row level security;
alter table public.ibnm_radio_ouvintes        enable row level security;
alter table public.ibnm_radio_tocadas         enable row level security;

grant select on public.ibnm_radio_musicas, public.ibnm_radio_playlists,
                public.ibnm_radio_playlist_itens, public.ibnm_radio_grade to anon, authenticated;
grant insert, update, delete on public.ibnm_radio_musicas, public.ibnm_radio_playlists,
                public.ibnm_radio_playlist_itens, public.ibnm_radio_grade to authenticated;
grant select, insert, update, delete on public.ibnm_radio_pedidos to authenticated;

-- MÚSICAS
drop policy if exists ibnm_radio_musicas_ler on public.ibnm_radio_musicas;
create policy ibnm_radio_musicas_ler on public.ibnm_radio_musicas
  for select to anon, authenticated
  using (ativo = true or public.ibnm_is_adm());

drop policy if exists ibnm_radio_musicas_adm on public.ibnm_radio_musicas;
create policy ibnm_radio_musicas_adm on public.ibnm_radio_musicas
  for all to authenticated
  using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- PLAYLISTS
drop policy if exists ibnm_radio_playlists_ler on public.ibnm_radio_playlists;
create policy ibnm_radio_playlists_ler on public.ibnm_radio_playlists
  for select to anon, authenticated
  using (ativa = true or public.ibnm_is_adm());

drop policy if exists ibnm_radio_playlists_adm on public.ibnm_radio_playlists;
create policy ibnm_radio_playlists_adm on public.ibnm_radio_playlists
  for all to authenticated
  using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- ITENS DAS PLAYLISTS
drop policy if exists ibnm_radio_itens_ler on public.ibnm_radio_playlist_itens;
create policy ibnm_radio_itens_ler on public.ibnm_radio_playlist_itens
  for select to anon, authenticated
  using (
    exists (
      select 1
      from public.ibnm_radio_playlists p
      join public.ibnm_radio_musicas m on m.id = public.ibnm_radio_playlist_itens.musica_id
      where p.id = public.ibnm_radio_playlist_itens.playlist_id
        and p.ativa = true
        and m.ativo = true
    )
  );

drop policy if exists ibnm_radio_itens_adm on public.ibnm_radio_playlist_itens;
create policy ibnm_radio_itens_adm on public.ibnm_radio_playlist_itens
  for all to authenticated
  using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- GRADE
drop policy if exists ibnm_radio_grade_ler on public.ibnm_radio_grade;
create policy ibnm_radio_grade_ler on public.ibnm_radio_grade
  for select to anon, authenticated
  using (ativo = true or public.ibnm_is_adm());

drop policy if exists ibnm_radio_grade_adm on public.ibnm_radio_grade;
create policy ibnm_radio_grade_adm on public.ibnm_radio_grade
  for all to authenticated
  using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- PEDIDOS (cada membro vê os seus; o administrador vê todos)
drop policy if exists ibnm_radio_pedidos_criar on public.ibnm_radio_pedidos;
create policy ibnm_radio_pedidos_criar on public.ibnm_radio_pedidos
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists ibnm_radio_pedidos_ler on public.ibnm_radio_pedidos;
create policy ibnm_radio_pedidos_ler on public.ibnm_radio_pedidos
  for select to authenticated
  using (user_id = auth.uid() or public.ibnm_is_adm());

drop policy if exists ibnm_radio_pedidos_editar on public.ibnm_radio_pedidos;
create policy ibnm_radio_pedidos_editar on public.ibnm_radio_pedidos
  for update to authenticated
  using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

drop policy if exists ibnm_radio_pedidos_apagar on public.ibnm_radio_pedidos;
create policy ibnm_radio_pedidos_apagar on public.ibnm_radio_pedidos
  for delete to authenticated
  using (user_id = auth.uid() or public.ibnm_is_adm());

-- OUVINTES e TOCADAS: ninguém acessa direto (só pelas funções acima).

-- ------------------------------------------------------------
-- 8. ARQUIVOS DE ÁUDIO (pasta pública "radio")
--    Limite de 50 MB por arquivo (limite do plano gratuito).
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('radio', 'radio', true, 52428800)
on conflict (id) do nothing;

drop policy if exists ibnm_radio_storage_ler on storage.objects;
create policy ibnm_radio_storage_ler on storage.objects
  for select to public
  using (bucket_id = 'radio');

drop policy if exists ibnm_radio_storage_enviar on storage.objects;
create policy ibnm_radio_storage_enviar on storage.objects
  for insert to authenticated
  with check (bucket_id = 'radio' and public.ibnm_is_adm());

drop policy if exists ibnm_radio_storage_editar on storage.objects;
create policy ibnm_radio_storage_editar on storage.objects
  for update to authenticated
  using (bucket_id = 'radio' and public.ibnm_is_adm())
  with check (bucket_id = 'radio' and public.ibnm_is_adm());

drop policy if exists ibnm_radio_storage_apagar on storage.objects;
create policy ibnm_radio_storage_apagar on storage.objects
  for delete to authenticated
  using (bucket_id = 'radio' and public.ibnm_is_adm());

-- ------------------------------------------------------------
-- 9. CONFIGURAÇÃO DA RÁDIO (mantém o que já estava salvo)
--    A rádio continua DESLIGADA até o administrador ligar no painel.
-- ------------------------------------------------------------
update public.ibnm_config
set valor = jsonb_set(
  valor, '{radio}',
  jsonb_build_object(
    'ativa', false,
    'modo', 'automatica',
    'ao_vivo', false,
    'ao_vivo_titulo', '',
    'nome', 'Rádio IBNM',
    'slogan', 'Louvor e Palavra 24 horas',
    'url', '',
    'capa', '',
    'mensagem', 'Ouça a rádio da igreja onde estiver.',
    'fuso', 'America/Fortaleza',
    'playlist_padrao', ''
  ) || coalesce(valor->'radio', '{}'::jsonb)
)
where chave = 'igreja';

-- ------------------------------------------------------------
-- 10. PRONTO!
--    No app: Mais > Painel do administrador > Rádio.
-- ------------------------------------------------------------

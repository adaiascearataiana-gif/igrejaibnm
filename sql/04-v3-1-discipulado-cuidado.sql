-- ============================================================
-- IBNM 3.1 — Discipulado & hábito (A) e Cuidado & comunidade (C)
-- Todas as tabelas têm prefixo ibnm_ (o projeto é compartilhado com o MM IBNM).
-- ============================================================

-- ------------------------------------------------------------
-- 1. NOTAS DO CULTO — roteiro da mensagem com lacunas + anotações do membro
-- ------------------------------------------------------------
alter table public.ibnm_sermoes add column if not exists roteiro text not null default '';
alter table public.ibnm_sermoes add column if not exists evento_em timestamptz; -- quando a mensagem será pregada (para "notas de hoje")

create table if not exists public.ibnm_notas_culto (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sermao_id uuid not null references public.ibnm_sermoes(id) on delete cascade,
  respostas jsonb not null default '{}'::jsonb,  -- { "0": "graça", "1": "fé" }
  texto text not null default '',
  atualizado_em timestamptz not null default now(),
  unique (user_id, sermao_id)
);
alter table public.ibnm_notas_culto enable row level security;
grant select, insert, update, delete on public.ibnm_notas_culto to authenticated;
drop policy if exists ibnm_notas_culto_meu on public.ibnm_notas_culto;
create policy ibnm_notas_culto_meu on public.ibnm_notas_culto for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 2. JORNADA — atividade diária (sequência) e conquistas
-- ------------------------------------------------------------
create table if not exists public.ibnm_atividade (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dia date not null default current_date,
  tipo text not null,          -- biblia | devocional | oracao | culto | curso | notas
  qtd int not null default 1,
  primary key (user_id, dia, tipo)
);
alter table public.ibnm_atividade enable row level security;
grant select, insert, update, delete on public.ibnm_atividade to authenticated;
drop policy if exists ibnm_atividade_meu on public.ibnm_atividade;
create policy ibnm_atividade_meu on public.ibnm_atividade for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- registra (ou soma) a atividade do dia
create or replace function public.ibnm_registrar_atividade(p_tipo text)
returns void language sql security definer set search_path = public, pg_temp as $$
  insert into public.ibnm_atividade (user_id, dia, tipo, qtd) values (auth.uid(), current_date, p_tipo, 1)
  on conflict (user_id, dia, tipo) do update set qtd = public.ibnm_atividade.qtd + 1;
$$;
revoke all on function public.ibnm_registrar_atividade(text) from public, anon;
grant execute on function public.ibnm_registrar_atividade(text) to authenticated;

create table if not exists public.ibnm_conquistas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null,         -- seq3, seq7, seq30, seq100, cap10, cap100, dev30, curso1 ...
  ganha_em timestamptz not null default now(),
  primary key (user_id, chave)
);
alter table public.ibnm_conquistas enable row level security;
grant select, insert on public.ibnm_conquistas to authenticated;
drop policy if exists ibnm_conquistas_meu on public.ibnm_conquistas;
create policy ibnm_conquistas_meu on public.ibnm_conquistas for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 3. CURSOS / TRILHAS — aulas, progresso e certificado
-- ------------------------------------------------------------
create table if not exists public.ibnm_cursos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text not null default '',
  categoria text not null default 'discipulado',  -- batismo | membresia | discipulado | ebd | lideranca | outro
  imagem text not null default '',
  professor text not null default '',
  carga_horaria int not null default 0,
  certificado boolean not null default true,
  publico text not null default 'todos',          -- todos | membros
  ordem int not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.ibnm_aulas (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.ibnm_cursos(id) on delete cascade,
  titulo text not null,
  ordem int not null default 0,
  conteudo text not null default '',
  youtube text not null default '',
  arquivo text not null default '',
  duracao_min int not null default 0,
  quiz jsonb not null default '[]'::jsonb,        -- [{ "p": "Pergunta", "op": ["a","b","c"], "certa": 0 }]
  publicado boolean not null default true
);
create index if not exists ibnm_aulas_curso on public.ibnm_aulas (curso_id, ordem);
create table if not exists public.ibnm_progresso (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aula_id uuid not null references public.ibnm_aulas(id) on delete cascade,
  concluido_em timestamptz not null default now(),
  nota int,                                        -- acertos no quiz (0-100)
  primary key (user_id, aula_id)
);
alter table public.ibnm_cursos enable row level security;
alter table public.ibnm_aulas enable row level security;
alter table public.ibnm_progresso enable row level security;
grant select on public.ibnm_cursos, public.ibnm_aulas to anon, authenticated;
grant insert, update, delete on public.ibnm_cursos, public.ibnm_aulas to authenticated;
grant select, insert, update, delete on public.ibnm_progresso to authenticated;
drop policy if exists ibnm_cursos_ler on public.ibnm_cursos;
create policy ibnm_cursos_ler on public.ibnm_cursos for select to anon, authenticated using (ativo or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_cursos_adm on public.ibnm_cursos;
create policy ibnm_cursos_adm on public.ibnm_cursos for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_aulas_ler on public.ibnm_aulas;
create policy ibnm_aulas_ler on public.ibnm_aulas for select to anon, authenticated using (publicado or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_aulas_adm on public.ibnm_aulas;
create policy ibnm_aulas_adm on public.ibnm_aulas for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_progresso_meu on public.ibnm_progresso;
create policy ibnm_progresso_meu on public.ibnm_progresso for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_progresso_gravar on public.ibnm_progresso;
create policy ibnm_progresso_gravar on public.ibnm_progresso for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ibnm_progresso_editar on public.ibnm_progresso;
create policy ibnm_progresso_editar on public.ibnm_progresso for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ibnm_progresso_apagar on public.ibnm_progresso;
create policy ibnm_progresso_apagar on public.ibnm_progresso for delete to authenticated using (user_id = auth.uid());

-- número do certificado (sequencial por curso concluído)
create table if not exists public.ibnm_certificados (
  id uuid primary key default gen_random_uuid(),
  numero serial,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  curso_id uuid not null references public.ibnm_cursos(id) on delete cascade,
  nome text not null default '',
  emitido_em timestamptz not null default now(),
  unique (user_id, curso_id)
);
alter table public.ibnm_certificados enable row level security;
grant select, insert on public.ibnm_certificados to authenticated;
grant select on public.ibnm_certificados to anon; -- validação pública pelo número
drop policy if exists ibnm_certificados_ler on public.ibnm_certificados;
create policy ibnm_certificados_ler on public.ibnm_certificados for select to anon, authenticated using (true);
drop policy if exists ibnm_certificados_criar on public.ibnm_certificados;
create policy ibnm_certificados_criar on public.ibnm_certificados for insert to authenticated with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 4. CUIDADO PASTORAL — "Como você está hoje?"
-- ------------------------------------------------------------
create table if not exists public.ibnm_cuidado (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  telefone text not null default '',
  humor text not null,                 -- otimo | bem | mais_ou_menos | mal | dificil
  mensagem text not null default '',
  quer_contato boolean not null default false,
  status text not null default 'novo', -- novo | em_cuidado | atendido
  atendido_por text not null default '',
  observacao text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists ibnm_cuidado_status on public.ibnm_cuidado (status, criado_em desc);
alter table public.ibnm_cuidado enable row level security;
grant select, insert, update, delete on public.ibnm_cuidado to authenticated;
drop policy if exists ibnm_cuidado_meu on public.ibnm_cuidado;
create policy ibnm_cuidado_meu on public.ibnm_cuidado for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('secretaria'));
drop policy if exists ibnm_cuidado_criar on public.ibnm_cuidado;
create policy ibnm_cuidado_criar on public.ibnm_cuidado for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ibnm_cuidado_adm on public.ibnm_cuidado;
create policy ibnm_cuidado_adm on public.ibnm_cuidado for update to authenticated using (public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('secretaria')) with check (public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('secretaria'));
drop policy if exists ibnm_cuidado_apagar on public.ibnm_cuidado;
create policy ibnm_cuidado_apagar on public.ibnm_cuidado for delete to authenticated using (public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('secretaria'));

-- nova área do painel: Cuidado pastoral (quem recebe "como você está" e agendamentos)
insert into public.ibnm_secoes (chave, nome, icone, descricao, tipo, ordem) values
  ('cuidado', 'Cuidado pastoral', '💚', 'Como as pessoas estão, agendamentos com o pastor e voluntários', 'painel', 45)
on conflict (chave) do nothing;

-- quem sumiu: membros com conta e sem nenhuma atividade/presença nos últimos N dias
create or replace function public.ibnm_sem_atividade(p_dias int default 30)
returns table (id uuid, nome text, telefone text, foto text, ultima date)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, p.nome, p.telefone, p.foto_url, u.ultima
  from public.ibnm_perfis p
  left join lateral (
    select max(d) as ultima from (
      select max(a.dia) as d from public.ibnm_atividade a where a.user_id = p.id
      union all select max(pr.criado_em::date) from public.ibnm_presencas pr where pr.user_id = p.id
      union all select max(o.criado_em::date) from public.ibnm_ofertas o where o.user_id = p.id
    ) x
  ) u on true
  where (public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('secretaria'))
    and coalesce(p.situacao, 'membro') in ('membro', 'congregado')
    and (u.ultima is null or u.ultima < current_date - p_dias)
  order by u.ultima nulls first, p.nome;
$$;
revoke all on function public.ibnm_sem_atividade(int) from public, anon;
grant execute on function public.ibnm_sem_atividade(int) to authenticated;

-- ------------------------------------------------------------
-- 5. AGENDAMENTO COM O PASTOR
-- ------------------------------------------------------------
create table if not exists public.ibnm_agendamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  telefone text not null default '',
  assunto text not null default 'conversa',   -- conversa | aconselhamento | oracao | casamento | batismo | outro
  data date not null,
  periodo text not null default 'tarde',      -- manha | tarde | noite
  hora time,                                  -- definida pelo pastor ao confirmar
  mensagem text not null default '',
  status text not null default 'pendente',    -- pendente | confirmado | remarcado | cancelado | realizado
  resposta text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.ibnm_agendamentos enable row level security;
grant select, insert, update, delete on public.ibnm_agendamentos to authenticated;
drop policy if exists ibnm_agend_ler on public.ibnm_agendamentos;
create policy ibnm_agend_ler on public.ibnm_agendamentos for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado'));
drop policy if exists ibnm_agend_criar on public.ibnm_agendamentos;
create policy ibnm_agend_criar on public.ibnm_agendamentos for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ibnm_agend_editar on public.ibnm_agendamentos;
create policy ibnm_agend_editar on public.ibnm_agendamentos for update to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado')) with check (user_id = auth.uid() or public.ibnm_tem_secao('cuidado'));
drop policy if exists ibnm_agend_apagar on public.ibnm_agendamentos;
create policy ibnm_agend_apagar on public.ibnm_agendamentos for delete to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado'));

-- ------------------------------------------------------------
-- 6. QUERO SERVIR — voluntariado
-- ------------------------------------------------------------
create table if not exists public.ibnm_voluntarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  telefone text not null default '',
  areas text[] not null default '{}',         -- louvor, recepcao, kids, midia, intercessao, limpeza, cozinha, som, acao_social, ensino
  disponibilidade text not null default '',   -- "domingo manhã, quarta à noite"
  experiencia text not null default '',
  status text not null default 'novo',        -- novo | contatado | integrado
  observacao text not null default '',
  criado_em timestamptz not null default now()
);
alter table public.ibnm_voluntarios enable row level security;
grant select, insert, update, delete on public.ibnm_voluntarios to authenticated;
drop policy if exists ibnm_vol_ler on public.ibnm_voluntarios;
create policy ibnm_vol_ler on public.ibnm_voluntarios for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('ministerios'));
drop policy if exists ibnm_vol_criar on public.ibnm_voluntarios;
create policy ibnm_vol_criar on public.ibnm_voluntarios for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ibnm_vol_editar on public.ibnm_voluntarios;
create policy ibnm_vol_editar on public.ibnm_voluntarios for update to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado') or public.ibnm_tem_secao('ministerios')) with check (true);
drop policy if exists ibnm_vol_apagar on public.ibnm_voluntarios;
create policy ibnm_vol_apagar on public.ibnm_voluntarios for delete to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('cuidado'));

-- ------------------------------------------------------------
-- 7. MURAL DO GRUPO — recados entre membros do grupo
-- ------------------------------------------------------------
create table if not exists public.ibnm_grupo_posts (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.ibnm_grupos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  texto text not null,
  fixado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists ibnm_grupo_posts_grupo on public.ibnm_grupo_posts (grupo_id, criado_em desc);
alter table public.ibnm_grupo_posts enable row level security;
grant select, insert, update, delete on public.ibnm_grupo_posts to authenticated;
create or replace function public.ibnm_no_grupo(p_grupo uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.ibnm_grupo_membros m where m.grupo_id = p_grupo and m.user_id = auth.uid())
      or exists (select 1 from public.ibnm_grupos g where g.id = p_grupo and g.lider_id = auth.uid())
      or public.ibnm_tem_secao('comunidade');
$$;
grant execute on function public.ibnm_no_grupo(uuid) to authenticated;
drop policy if exists ibnm_gposts_ler on public.ibnm_grupo_posts;
create policy ibnm_gposts_ler on public.ibnm_grupo_posts for select to authenticated using (public.ibnm_no_grupo(grupo_id));
drop policy if exists ibnm_gposts_criar on public.ibnm_grupo_posts;
create policy ibnm_gposts_criar on public.ibnm_grupo_posts for insert to authenticated with check (user_id = auth.uid() and public.ibnm_no_grupo(grupo_id));
drop policy if exists ibnm_gposts_editar on public.ibnm_grupo_posts;
create policy ibnm_gposts_editar on public.ibnm_grupo_posts for update to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('comunidade') or exists (select 1 from public.ibnm_grupos g where g.id = grupo_id and g.lider_id = auth.uid()));
drop policy if exists ibnm_gposts_apagar on public.ibnm_grupo_posts;
create policy ibnm_gposts_apagar on public.ibnm_grupo_posts for delete to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('comunidade') or exists (select 1 from public.ibnm_grupos g where g.id = grupo_id and g.lider_id = auth.uid()));

-- ------------------------------------------------------------
-- 8. DIRETÓRIO DE MEMBROS (só quem autorizou em prefs.diretorio)
-- ------------------------------------------------------------
create or replace function public.ibnm_diretorio()
returns table (id uuid, nome text, foto text, telefone text, email text, ministerio text, bairro text, nascimento date)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, p.nome, p.foto_url, p.telefone,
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

-- ------------------------------------------------------------
-- 9. CAIXA PESSOAL — mensagens individuais (alguém orou por você, agendamento confirmado…)
--    + envio de push individual pela Edge Function via pg_net
-- ------------------------------------------------------------
create table if not exists public.ibnm_caixa (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  corpo text not null default '',
  link text not null default '/',
  icone text not null default '🔔',
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists ibnm_caixa_user on public.ibnm_caixa (user_id, criado_em desc);
alter table public.ibnm_caixa enable row level security;
grant select, update, delete on public.ibnm_caixa to authenticated;
drop policy if exists ibnm_caixa_meu on public.ibnm_caixa;
create policy ibnm_caixa_meu on public.ibnm_caixa for select to authenticated using (user_id = auth.uid());
drop policy if exists ibnm_caixa_marcar on public.ibnm_caixa;
create policy ibnm_caixa_marcar on public.ibnm_caixa for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ibnm_caixa_apagar on public.ibnm_caixa;
create policy ibnm_caixa_apagar on public.ibnm_caixa for delete to authenticated using (user_id = auth.uid());

-- chaves internas (URL do projeto e segredo compartilhado com a Edge Function)
create table if not exists public.ibnm_interno (chave text primary key, valor text not null);
alter table public.ibnm_interno enable row level security;
revoke all on public.ibnm_interno from public, anon, authenticated;

-- grava na caixa e dispara o push individual (não falha se o push não for possível)
create or replace function public.ibnm_notificar(p_user uuid, p_titulo text, p_corpo text, p_link text default '/', p_icone text default '🔔')
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_url text; v_seg text;
begin
  if p_user is null then return; end if;
  insert into public.ibnm_caixa (user_id, titulo, corpo, link, icone) values (p_user, p_titulo, p_corpo, p_link, p_icone) returning id into v_id;
  select valor into v_url from public.ibnm_interno where chave = 'url';
  select valor into v_seg from public.ibnm_interno where chave = 'segredo';
  if v_url is not null and v_seg is not null then
    perform net.http_post(
      url := v_url || '/functions/v1/ibnm-push',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-ibnm-interno', v_seg),
      body := jsonb_build_object('modo', 'caixa', 'id', v_id),
      timeout_milliseconds := 5000);
  end if;
exception when others then null;
end $$;
revoke all on function public.ibnm_notificar(uuid, text, text, text, text) from public, anon, authenticated;

-- alguém orou pelo meu pedido → avisa o autor (no máximo 1 aviso por hora por pedido)
create or replace function public.ibnm_tg_apoio() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_o record; v_nome text; v_recente boolean;
begin
  select o.user_id, o.pedido, o.apoios into v_o from public.ibnm_oracoes o where o.id = new.oracao_id;
  if v_o.user_id is null or v_o.user_id = new.user_id then return new; end if;
  select exists (select 1 from public.ibnm_caixa c where c.user_id = v_o.user_id and c.link = '/oracao?aba=meus&id=' || new.oracao_id and c.criado_em > now() - interval '1 hour') into v_recente;
  if v_recente then return new; end if;
  select coalesce(p.nome, 'Alguém') into v_nome from public.ibnm_perfis p where p.id = new.user_id;
  perform public.ibnm_notificar(v_o.user_id, '🙏 ' || split_part(v_nome, ' ', 1) || ' está orando por você',
    'Pelo seu pedido: "' || left(v_o.pedido, 80) || case when length(v_o.pedido) > 80 then '…' else '' end || '"',
    '/oracao?aba=meus&id=' || new.oracao_id, '🙏');
  return new;
end $$;
drop trigger if exists ibnm_tg_apoio on public.ibnm_oracao_apoios;
create trigger ibnm_tg_apoio after insert on public.ibnm_oracao_apoios for each row execute function public.ibnm_tg_apoio();

-- agendamento confirmado/remarcado/cancelado → avisa quem pediu
create or replace function public.ibnm_tg_agendamento() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status is distinct from old.status and new.status in ('confirmado', 'remarcado', 'cancelado') then
    perform public.ibnm_notificar(new.user_id,
      case new.status when 'confirmado' then '✅ Conversa confirmada' when 'remarcado' then '🔁 Conversa remarcada' else '❌ Conversa cancelada' end,
      to_char(new.data, 'DD/MM') || case when new.hora is not null then ' às ' || to_char(new.hora, 'HH24:MI') else ' (' || new.periodo || ')' end || case when new.resposta <> '' then ' — ' || new.resposta else '' end,
      '/pastor?aba=agenda', '💬');
  end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists ibnm_tg_agendamento on public.ibnm_agendamentos;
create trigger ibnm_tg_agendamento before update on public.ibnm_agendamentos for each row execute function public.ibnm_tg_agendamento();

-- novo "como você está" pedindo contato → avisa quem cuida (todos da área 'cuidado' + ADMs)
create or replace function public.ibnm_tg_cuidado() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare r record;
begin
  if new.quer_contato or new.humor in ('mal', 'dificil') then
    for r in
      select distinct u.user_id from (
        select a.user_id from public.ibnm_secao_adms a join public.ibnm_secoes s on s.id = a.secao_id where s.chave = 'cuidado'
        union select p.id from public.ibnm_perfis p where p.is_adm
      ) u where u.user_id <> new.user_id
    loop
      perform public.ibnm_notificar(r.user_id, '💚 Alguém precisa de cuidado', split_part(new.nome, ' ', 1) || ' disse que está ' ||
        case new.humor when 'otimo' then 'ótimo(a)' when 'bem' then 'bem' when 'mais_ou_menos' then 'mais ou menos' when 'mal' then 'mal' else 'passando por um momento difícil' end ||
        case when new.quer_contato then ' e pediu contato.' else '.' end, '/admin/cuidado', '💚');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists ibnm_tg_cuidado on public.ibnm_cuidado;
create trigger ibnm_tg_cuidado after insert on public.ibnm_cuidado for each row execute function public.ibnm_tg_cuidado();

-- função pública (para o app) que devolve quantas mensagens não lidas tenho
create or replace function public.ibnm_nao_lidas()
returns int language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.ibnm_caixa where user_id = auth.uid() and not lida;
$$;
grant execute on function public.ibnm_nao_lidas() to authenticated;

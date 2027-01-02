-- ============================================================
--  APP IGREJA BATISTA EM NOVA METRÓPOLE  —  versão 2.0
--  Comunidade, Bíblia, ministérios, secretaria, financeiro e notificações
--
--  Como usar: Supabase -> SQL Editor -> cole tudo -> Run
--  Pode rodar quantas vezes quiser (não apaga dados).
--  Depende do 01-base.sql (e aproveita as "seções" da v1.1 para permissões).
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 0. PERMISSÕES POR ÁREA (níveis de acesso)
--    ADM geral vê tudo. Um ADM pode dar a outra pessoa o acesso
--    a uma área específica (ex.: tesoureiro só no financeiro).
-- ------------------------------------------------------------
create table if not exists public.ibnm_secoes (
  id          uuid primary key default gen_random_uuid(),
  chave       text not null unique,
  nome        text not null default '',
  icone       text not null default '',
  descricao   text not null default '',
  tipo        text not null default 'painel',
  ordem       int  not null default 0,
  ativo       boolean not null default true,
  no_inicio   boolean not null default false,
  criado_por  uuid,
  criado_em   timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.ibnm_secao_adms (
  secao_id     uuid not null references public.ibnm_secoes(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  concedido_por uuid,
  criado_em    timestamptz not null default now(),
  primary key (secao_id, user_id)
);

create or replace function public.ibnm_tem_secao(p_chave text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.ibnm_is_adm() or exists (
    select 1 from public.ibnm_secao_adms a join public.ibnm_secoes s on s.id = a.secao_id
    where a.user_id = auth.uid() and s.chave = p_chave);
$$;

-- Autorização de publicação no bucket público.
-- Publicar arquivos gerais é restrito às áreas que administram conteúdo
-- público da igreja. Perfis e testemunhos pessoais seguem as exceções
-- específicas por pasta e usuário nas policies de Storage abaixo.
create or replace function public.ibnm_pode_publicar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and (
      public.ibnm_is_adm()
      or exists (
        select 1
        from public.ibnm_secao_adms a
        join public.ibnm_secoes s on s.id = a.secao_id
        where a.user_id = auth.uid()
          and s.ativo = true
          and s.chave in ('conteudo', 'comunidade', 'ministerios')
      )
    );
$$;
revoke all on function public.ibnm_pode_publicar() from public, anon;
grant execute on function public.ibnm_pode_publicar() to authenticated;

insert into public.ibnm_secoes (chave, nome, icone, descricao, tipo, ordem) values
  ('conteudo',   'Conteúdo',             '📝', 'Devocional, palavra pastoral, avisos e agenda', 'painel', 10),
  ('comunidade', 'Comunidade',           '🤝', 'Testemunhos, galeria, enquetes e grupos',       'painel', 20),
  ('ministerios','Ministérios e escalas','🎵', 'Ministérios, escalas e repertório do louvor',   'painel', 30),
  ('secretaria', 'Secretaria',           '🗂️', 'Pessoas, visitantes, inscrições, presença e documentos', 'painel', 40),
  ('financeiro', 'Financeiro',           '💰', 'Ofertas, campanhas e transparência',            'painel', 50),
  ('push',       'Notificações',         '🔔', 'Enviar notificações para os celulares',         'painel', 60),
  ('ebd',        'Escola Bíblica Dominical', '🏫', 'Salas, matrículas e chamada da EBD',        'ebd',    70)
on conflict (chave) do nothing;

-- quais áreas a pessoa logada administra (para o app montar o painel)
create or replace function public.ibnm_minhas_secoes()
returns text[] language sql stable security definer set search_path = public, pg_temp as $$
  select case when public.ibnm_is_adm() then array(select chave from public.ibnm_secoes order by ordem)
         else coalesce(array(select s.chave from public.ibnm_secao_adms a join public.ibnm_secoes s on s.id = a.secao_id
                             where a.user_id = auth.uid() order by s.ordem), '{}') end;
$$;
grant execute on function public.ibnm_minhas_secoes() to authenticated;

alter table public.ibnm_secoes enable row level security;
alter table public.ibnm_secao_adms enable row level security;
grant select on public.ibnm_secoes to anon, authenticated;
grant select, insert, update, delete on public.ibnm_secoes, public.ibnm_secao_adms to authenticated;
drop policy if exists ibnm_secoes_ler on public.ibnm_secoes;
create policy ibnm_secoes_ler on public.ibnm_secoes for select to anon, authenticated using (true);
drop policy if exists ibnm_secoes_adm on public.ibnm_secoes;
create policy ibnm_secoes_adm on public.ibnm_secoes for all to authenticated using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());
drop policy if exists ibnm_secao_adms_ler on public.ibnm_secao_adms;
create policy ibnm_secao_adms_ler on public.ibnm_secao_adms for select to authenticated using (user_id = auth.uid() or public.ibnm_is_adm());
drop policy if exists ibnm_secao_adms_adm on public.ibnm_secao_adms;
create policy ibnm_secao_adms_adm on public.ibnm_secao_adms for all to authenticated using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- conteúdo (devocional, palavra, avisos, agenda) pode ser editado por quem tem a área "conteudo"
drop policy if exists ibnm_devocionais_adm on public.ibnm_devocionais;
create policy ibnm_devocionais_adm on public.ibnm_devocionais for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_devocionais_ler on public.ibnm_devocionais;
create policy ibnm_devocionais_ler on public.ibnm_devocionais for select to anon, authenticated using ((publicado = true and data <= current_date) or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_palavras_adm on public.ibnm_palavras;
create policy ibnm_palavras_adm on public.ibnm_palavras for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_palavras_ler on public.ibnm_palavras;
create policy ibnm_palavras_ler on public.ibnm_palavras for select to anon, authenticated using ((publicado = true and data <= current_date) or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_avisos_adm on public.ibnm_avisos;
create policy ibnm_avisos_adm on public.ibnm_avisos for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_eventos_adm on public.ibnm_eventos;
create policy ibnm_eventos_adm on public.ibnm_eventos for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));

-- ------------------------------------------------------------
-- 1. PERFIS: cadastro completo, matrícula e preferências
-- ------------------------------------------------------------
alter table public.ibnm_perfis add column if not exists estado_civil text not null default '';
alter table public.ibnm_perfis add column if not exists conjuge text not null default '';
alter table public.ibnm_perfis add column if not exists profissao text not null default '';
alter table public.ibnm_perfis add column if not exists membro_desde date;
alter table public.ibnm_perfis add column if not exists situacao text not null default 'membro';
alter table public.ibnm_perfis add column if not exists grupo_id uuid;
alter table public.ibnm_perfis add column if not exists prefs jsonb not null default '{}'::jsonb;
alter table public.ibnm_perfis add column if not exists matricula int;
create sequence if not exists public.ibnm_matricula_seq start 1001;
update public.ibnm_perfis set matricula = nextval('public.ibnm_matricula_seq') where matricula is null;
alter table public.ibnm_perfis alter column matricula set default nextval('public.ibnm_matricula_seq');

-- a secretaria também vê e edita os perfis
drop policy if exists ibnm_perfis_ler on public.ibnm_perfis;
create policy ibnm_perfis_ler on public.ibnm_perfis for select to authenticated
  using (id = auth.uid() or public.ibnm_tem_secao('secretaria') or public.ibnm_tem_secao('ministerios'));
drop policy if exists ibnm_perfis_editar on public.ibnm_perfis;
create policy ibnm_perfis_editar on public.ibnm_perfis for update to authenticated
  using (id = auth.uid() or public.ibnm_tem_secao('secretaria')) with check (id = auth.uid() or public.ibnm_tem_secao('secretaria'));

-- lista pública (para membros) de nomes — usada em escalas e grupos, sem expor endereço
create or replace function public.ibnm_membros_resumo()
returns table (id uuid, nome text, foto text, ministerio text)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, p.nome, p.foto_url, p.ministerio from public.ibnm_perfis p where auth.uid() is not null order by p.nome;
$$;
revoke all on function public.ibnm_membros_resumo() from public, anon;
grant execute on function public.ibnm_membros_resumo() to authenticated;

-- ------------------------------------------------------------
-- 2. AVISOS com imagem, link e fixado
-- ------------------------------------------------------------
alter table public.ibnm_avisos add column if not exists imagem text not null default '';
alter table public.ibnm_avisos add column if not exists link text not null default '';
alter table public.ibnm_avisos add column if not exists fixado boolean not null default false;

-- ------------------------------------------------------------
-- 3. ORAÇÕES: "estou orando", anônimo e testemunho de resposta
-- ------------------------------------------------------------
alter table public.ibnm_oracoes add column if not exists anonimo boolean not null default false;
alter table public.ibnm_oracoes add column if not exists apoios int not null default 0;
alter table public.ibnm_oracoes add column if not exists testemunho text not null default '';

create table if not exists public.ibnm_oracao_apoios (
  oracao_id uuid not null references public.ibnm_oracoes(id) on delete cascade,
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (oracao_id, user_id)
);
create or replace function public.ibnm_oracao_conta_apoios() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.ibnm_oracoes o set apoios = (select count(*) from public.ibnm_oracao_apoios a where a.oracao_id = o.id)
   where o.id = coalesce(new.oracao_id, old.oracao_id);
  return null;
end; $$;
drop trigger if exists ibnm_oracao_apoios_trg on public.ibnm_oracao_apoios;
create trigger ibnm_oracao_apoios_trg after insert or delete on public.ibnm_oracao_apoios for each row execute function public.ibnm_oracao_conta_apoios();

-- pedidos públicos (não sigilosos) podem ser vistos por todos os membros
drop policy if exists ibnm_oracoes_ler on public.ibnm_oracoes;
create policy ibnm_oracoes_ler on public.ibnm_oracoes for select to authenticated
  using (user_id = auth.uid() or privado = false or public.ibnm_tem_secao('oracoes') or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_oracoes_editar on public.ibnm_oracoes;
create policy ibnm_oracoes_editar on public.ibnm_oracoes for update to authenticated
  using (user_id = auth.uid() or public.ibnm_tem_secao('oracoes') or public.ibnm_tem_secao('conteudo'))
  with check (user_id = auth.uid() or public.ibnm_tem_secao('oracoes') or public.ibnm_tem_secao('conteudo'));

alter table public.ibnm_oracao_apoios enable row level security;
grant select, insert, delete on public.ibnm_oracao_apoios to authenticated;
drop policy if exists ibnm_oracao_apoios_ler on public.ibnm_oracao_apoios;
create policy ibnm_oracao_apoios_ler on public.ibnm_oracao_apoios for select to authenticated using (true);
drop policy if exists ibnm_oracao_apoios_meu on public.ibnm_oracao_apoios;
create policy ibnm_oracao_apoios_meu on public.ibnm_oracao_apoios for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 4. TESTEMUNHOS (membro envia, a igreja aprova)
-- ------------------------------------------------------------
create table if not exists public.ibnm_testemunhos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null default '',
  titulo    text not null default '',
  texto     text not null default '',
  imagem    text not null default '',
  anonimo   boolean not null default false,
  status    text not null default 'pendente' check (status in ('pendente','aprovado','recusado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.ibnm_testemunhos enable row level security;
grant select, insert, update, delete on public.ibnm_testemunhos to authenticated;
drop policy if exists ibnm_testemunhos_ler on public.ibnm_testemunhos;
create policy ibnm_testemunhos_ler on public.ibnm_testemunhos for select to authenticated using (status = 'aprovado' or user_id = auth.uid() or public.ibnm_tem_secao('comunidade'));
drop policy if exists ibnm_testemunhos_criar on public.ibnm_testemunhos;
create policy ibnm_testemunhos_criar on public.ibnm_testemunhos for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ibnm_testemunhos_editar on public.ibnm_testemunhos;
create policy ibnm_testemunhos_editar on public.ibnm_testemunhos for update to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('comunidade')) with check (user_id = auth.uid() or public.ibnm_tem_secao('comunidade'));
drop policy if exists ibnm_testemunhos_apagar on public.ibnm_testemunhos;
create policy ibnm_testemunhos_apagar on public.ibnm_testemunhos for delete to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('comunidade'));

-- ------------------------------------------------------------
-- 5. GALERIA DE FOTOS
-- ------------------------------------------------------------
create table if not exists public.ibnm_albuns (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null default '',
  descricao text not null default '',
  data      date not null default current_date,
  capa      text not null default '',
  publicado boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.ibnm_fotos (
  id        uuid primary key default gen_random_uuid(),
  album_id  uuid not null references public.ibnm_albuns(id) on delete cascade,
  url       text not null,
  legenda   text not null default '',
  ordem     int not null default 0,
  criado_em timestamptz not null default now()
);
alter table public.ibnm_albuns enable row level security;
alter table public.ibnm_fotos enable row level security;
grant select on public.ibnm_albuns, public.ibnm_fotos to anon, authenticated;
grant insert, update, delete on public.ibnm_albuns, public.ibnm_fotos to authenticated;
drop policy if exists ibnm_albuns_ler on public.ibnm_albuns;
create policy ibnm_albuns_ler on public.ibnm_albuns for select to anon, authenticated using (publicado or public.ibnm_tem_secao('comunidade'));
drop policy if exists ibnm_albuns_adm on public.ibnm_albuns;
create policy ibnm_albuns_adm on public.ibnm_albuns for all to authenticated using (public.ibnm_tem_secao('comunidade')) with check (public.ibnm_tem_secao('comunidade'));
drop policy if exists ibnm_fotos_ler on public.ibnm_fotos;
create policy ibnm_fotos_ler on public.ibnm_fotos for select to anon, authenticated using (true);
drop policy if exists ibnm_fotos_adm on public.ibnm_fotos;
create policy ibnm_fotos_adm on public.ibnm_fotos for all to authenticated using (public.ibnm_tem_secao('comunidade')) with check (public.ibnm_tem_secao('comunidade'));

-- ------------------------------------------------------------
-- 6. GRUPOS: células, ministérios e pequenos grupos
-- ------------------------------------------------------------
create table if not exists public.ibnm_grupos (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null default '',
  tipo        text not null default 'celula' check (tipo in ('celula','ministerio','grupo')),
  descricao   text not null default '',
  lider_nome  text not null default '',
  lider_id    uuid references auth.users(id) on delete set null,
  whatsapp    text not null default '',
  dia_semana  int check (dia_semana between 0 and 6),
  hora        time,
  local       text not null default '',
  imagem      text not null default '',
  icone       text not null default '',
  ativo       boolean not null default true,
  ordem       int not null default 0,
  criado_em   timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_grupo_membros (
  grupo_id  uuid not null references public.ibnm_grupos(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  nome      text not null default '',
  papel     text not null default 'membro' check (papel in ('membro','lider','auxiliar')),
  criado_em timestamptz not null default now(),
  primary key (grupo_id, user_id)
);
create or replace function public.ibnm_lidera(p_grupo uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.ibnm_tem_secao('ministerios') or exists (select 1 from public.ibnm_grupos g where g.id = p_grupo and g.lider_id = auth.uid())
     or exists (select 1 from public.ibnm_grupo_membros m where m.grupo_id = p_grupo and m.user_id = auth.uid() and m.papel in ('lider','auxiliar'));
$$;
alter table public.ibnm_grupos enable row level security;
alter table public.ibnm_grupo_membros enable row level security;
grant select on public.ibnm_grupos to anon, authenticated;
grant insert, update, delete on public.ibnm_grupos to authenticated;
grant select, insert, update, delete on public.ibnm_grupo_membros to authenticated;
drop policy if exists ibnm_grupos_ler on public.ibnm_grupos;
create policy ibnm_grupos_ler on public.ibnm_grupos for select to anon, authenticated using (ativo or public.ibnm_tem_secao('ministerios'));
drop policy if exists ibnm_grupos_adm on public.ibnm_grupos;
create policy ibnm_grupos_adm on public.ibnm_grupos for all to authenticated using (public.ibnm_tem_secao('ministerios') or lider_id = auth.uid()) with check (public.ibnm_tem_secao('ministerios') or lider_id = auth.uid());
drop policy if exists ibnm_grupo_membros_ler on public.ibnm_grupo_membros;
create policy ibnm_grupo_membros_ler on public.ibnm_grupo_membros for select to authenticated using (true);
drop policy if exists ibnm_grupo_membros_entrar on public.ibnm_grupo_membros;
create policy ibnm_grupo_membros_entrar on public.ibnm_grupo_membros for insert to authenticated with check (user_id = auth.uid() or public.ibnm_lidera(grupo_id));
drop policy if exists ibnm_grupo_membros_sair on public.ibnm_grupo_membros;
create policy ibnm_grupo_membros_sair on public.ibnm_grupo_membros for delete to authenticated using (user_id = auth.uid() or public.ibnm_lidera(grupo_id));
drop policy if exists ibnm_grupo_membros_editar on public.ibnm_grupo_membros;
create policy ibnm_grupo_membros_editar on public.ibnm_grupo_membros for update to authenticated using (public.ibnm_lidera(grupo_id)) with check (public.ibnm_lidera(grupo_id));

-- ------------------------------------------------------------
-- 7. ENQUETES
-- ------------------------------------------------------------
create table if not exists public.ibnm_enquetes (
  id         uuid primary key default gen_random_uuid(),
  pergunta   text not null default '',
  opcoes     jsonb not null default '[]'::jsonb,
  ativa      boolean not null default true,
  encerra_em date,
  criado_em  timestamptz not null default now()
);
create table if not exists public.ibnm_enquete_votos (
  enquete_id uuid not null references public.ibnm_enquetes(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  opcao      int not null,
  criado_em  timestamptz not null default now(),
  primary key (enquete_id, user_id)
);
create or replace function public.ibnm_enquete_resultado(p_enquete uuid)
returns table (opcao int, votos bigint) language sql stable security definer set search_path = public, pg_temp as $$
  select v.opcao, count(*) from public.ibnm_enquete_votos v where v.enquete_id = p_enquete group by v.opcao;
$$;
grant execute on function public.ibnm_enquete_resultado(uuid) to anon, authenticated;
alter table public.ibnm_enquetes enable row level security;
alter table public.ibnm_enquete_votos enable row level security;
grant select on public.ibnm_enquetes to anon, authenticated;
grant insert, update, delete on public.ibnm_enquetes to authenticated;
grant select, insert, update, delete on public.ibnm_enquete_votos to authenticated;
drop policy if exists ibnm_enquetes_ler on public.ibnm_enquetes;
create policy ibnm_enquetes_ler on public.ibnm_enquetes for select to anon, authenticated using (true);
drop policy if exists ibnm_enquetes_adm on public.ibnm_enquetes;
create policy ibnm_enquetes_adm on public.ibnm_enquetes for all to authenticated using (public.ibnm_tem_secao('comunidade')) with check (public.ibnm_tem_secao('comunidade'));
drop policy if exists ibnm_enquete_votos_meu on public.ibnm_enquete_votos;
create policy ibnm_enquete_votos_meu on public.ibnm_enquete_votos for all to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('comunidade')) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 8. ESCALAS DE SERVIÇO
-- ------------------------------------------------------------
create table if not exists public.ibnm_escalas (
  id         uuid primary key default gen_random_uuid(),
  grupo_id   uuid references public.ibnm_grupos(id) on delete set null,
  titulo     text not null default '',
  data       date not null,
  hora       time,
  observacao text not null default '',
  publicado  boolean not null default true,
  criado_em  timestamptz not null default now()
);
create table if not exists public.ibnm_escala_pessoas (
  id          uuid primary key default gen_random_uuid(),
  escala_id   uuid not null references public.ibnm_escalas(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  nome        text not null default '',
  funcao      text not null default '',
  confirmado  boolean,
  pediu_troca boolean not null default false,
  criado_em   timestamptz not null default now()
);
create index if not exists ibnm_escalas_data_idx on public.ibnm_escalas (data);
create index if not exists ibnm_escala_pessoas_user_idx on public.ibnm_escala_pessoas (user_id);
alter table public.ibnm_escalas enable row level security;
alter table public.ibnm_escala_pessoas enable row level security;
grant select, insert, update, delete on public.ibnm_escalas, public.ibnm_escala_pessoas to authenticated;
drop policy if exists ibnm_escalas_ler on public.ibnm_escalas;
create policy ibnm_escalas_ler on public.ibnm_escalas for select to authenticated using (publicado or public.ibnm_lidera(grupo_id));
drop policy if exists ibnm_escalas_adm on public.ibnm_escalas;
create policy ibnm_escalas_adm on public.ibnm_escalas for all to authenticated using (public.ibnm_lidera(grupo_id)) with check (public.ibnm_lidera(grupo_id));
drop policy if exists ibnm_escala_pessoas_ler on public.ibnm_escala_pessoas;
create policy ibnm_escala_pessoas_ler on public.ibnm_escala_pessoas for select to authenticated using (true);
drop policy if exists ibnm_escala_pessoas_adm on public.ibnm_escala_pessoas;
create policy ibnm_escala_pessoas_adm on public.ibnm_escala_pessoas for all to authenticated
  using (public.ibnm_lidera((select e.grupo_id from public.ibnm_escalas e where e.id = escala_id)))
  with check (public.ibnm_lidera((select e.grupo_id from public.ibnm_escalas e where e.id = escala_id)));
drop policy if exists ibnm_escala_pessoas_confirmar on public.ibnm_escala_pessoas;
create policy ibnm_escala_pessoas_confirmar on public.ibnm_escala_pessoas for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 9. EVENTOS: inscrições, liturgia e check-in
-- ------------------------------------------------------------
alter table public.ibnm_eventos add column if not exists inscricao boolean not null default false;
alter table public.ibnm_eventos add column if not exists vagas int;
alter table public.ibnm_eventos add column if not exists valor numeric(12,2) not null default 0;
alter table public.ibnm_eventos add column if not exists inscricao_ate date;
alter table public.ibnm_eventos add column if not exists liturgia text not null default '';
alter table public.ibnm_eventos add column if not exists link text not null default '';

create table if not exists public.ibnm_inscricoes (
  id         uuid primary key default gen_random_uuid(),
  evento_id  uuid not null references public.ibnm_eventos(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome       text not null default '',
  telefone   text not null default '',
  qtd        int not null default 1 check (qtd between 1 and 10),
  status     text not null default 'inscrito' check (status in ('inscrito','pago','cancelado')),
  observacao text not null default '',
  criado_em  timestamptz not null default now(),
  unique (evento_id, user_id)
);
create or replace function public.ibnm_inscritos(p_evento uuid) returns int language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(sum(qtd), 0)::int from public.ibnm_inscricoes where evento_id = p_evento and status <> 'cancelado';
$$;
grant execute on function public.ibnm_inscritos(uuid) to anon, authenticated;
alter table public.ibnm_inscricoes enable row level security;
grant select, insert, update, delete on public.ibnm_inscricoes to authenticated;
drop policy if exists ibnm_inscricoes_ler on public.ibnm_inscricoes;
create policy ibnm_inscricoes_ler on public.ibnm_inscricoes for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('secretaria'));
drop policy if exists ibnm_inscricoes_meu on public.ibnm_inscricoes;
create policy ibnm_inscricoes_meu on public.ibnm_inscricoes for all to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('secretaria')) with check (user_id = auth.uid() or public.ibnm_tem_secao('secretaria'));

create table if not exists public.ibnm_checkin_codigos (
  codigo    text primary key,
  titulo    text not null default '',
  data      date not null default current_date,
  evento_id uuid references public.ibnm_eventos(id) on delete set null,
  criado_em timestamptz not null default now()
);
create table if not exists public.ibnm_presencas (
  id        uuid primary key default gen_random_uuid(),
  codigo    text not null references public.ibnm_checkin_codigos(codigo) on delete cascade,
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null default '',
  criado_em timestamptz not null default now(),
  unique (codigo, user_id)
);
create or replace function public.ibnm_fazer_checkin(p_codigo text)
returns json language plpgsql security definer set search_path = public, pg_temp as $$
declare c record; n text;
begin
  if auth.uid() is null then return json_build_object('ok', false, 'erro', 'Entre na sua conta para marcar presença.'); end if;
  select * into c from public.ibnm_checkin_codigos where codigo = upper(trim(p_codigo));
  if not found then return json_build_object('ok', false, 'erro', 'Código não encontrado.'); end if;
  if c.data <> current_date then return json_build_object('ok', false, 'erro', 'Este código é de outro dia.'); end if;
  select nome into n from public.ibnm_perfis where id = auth.uid();
  insert into public.ibnm_presencas (codigo, user_id, nome) values (c.codigo, auth.uid(), coalesce(n, ''))
    on conflict (codigo, user_id) do nothing;
  return json_build_object('ok', true, 'titulo', c.titulo);
end; $$;
grant execute on function public.ibnm_fazer_checkin(text) to authenticated;
alter table public.ibnm_checkin_codigos enable row level security;
alter table public.ibnm_presencas enable row level security;
grant select, insert, update, delete on public.ibnm_checkin_codigos, public.ibnm_presencas to authenticated;
drop policy if exists ibnm_checkin_codigos_adm on public.ibnm_checkin_codigos;
create policy ibnm_checkin_codigos_adm on public.ibnm_checkin_codigos for all to authenticated using (public.ibnm_tem_secao('secretaria')) with check (public.ibnm_tem_secao('secretaria'));
drop policy if exists ibnm_presencas_ler on public.ibnm_presencas;
create policy ibnm_presencas_ler on public.ibnm_presencas for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('secretaria'));
drop policy if exists ibnm_presencas_adm on public.ibnm_presencas;
create policy ibnm_presencas_adm on public.ibnm_presencas for all to authenticated using (public.ibnm_tem_secao('secretaria')) with check (public.ibnm_tem_secao('secretaria'));

-- ------------------------------------------------------------
-- 10. REPERTÓRIO DO LOUVOR
-- ------------------------------------------------------------
create table if not exists public.ibnm_louvor (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null default '',
  artista   text not null default '',
  tom       text not null default '',
  categoria text not null default '',
  letra     text not null default '',
  cifra     text not null default '',
  youtube   text not null default '',
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.ibnm_setlists (
  id        uuid primary key default gen_random_uuid(),
  data      date not null default current_date,
  titulo    text not null default '',
  itens     jsonb not null default '[]'::jsonb,   -- [{id, titulo, tom}]
  criado_em timestamptz not null default now()
);
alter table public.ibnm_louvor enable row level security;
alter table public.ibnm_setlists enable row level security;
grant select, insert, update, delete on public.ibnm_louvor, public.ibnm_setlists to authenticated;
drop policy if exists ibnm_louvor_ler on public.ibnm_louvor;
create policy ibnm_louvor_ler on public.ibnm_louvor for select to authenticated using (ativo or public.ibnm_tem_secao('ministerios'));
drop policy if exists ibnm_louvor_adm on public.ibnm_louvor;
create policy ibnm_louvor_adm on public.ibnm_louvor for all to authenticated using (public.ibnm_tem_secao('ministerios')) with check (public.ibnm_tem_secao('ministerios'));
drop policy if exists ibnm_setlists_ler on public.ibnm_setlists;
create policy ibnm_setlists_ler on public.ibnm_setlists for select to authenticated using (true);
drop policy if exists ibnm_setlists_adm on public.ibnm_setlists;
create policy ibnm_setlists_adm on public.ibnm_setlists for all to authenticated using (public.ibnm_tem_secao('ministerios')) with check (public.ibnm_tem_secao('ministerios'));

-- ------------------------------------------------------------
-- 11. SECRETARIA: pessoas (visitantes, congregados), discipulado e documentos
-- ------------------------------------------------------------
create table if not exists public.ibnm_pessoas (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null default '',
  telefone      text not null default '',
  email         text not null default '',
  nascimento    date,
  endereco      text not null default '',
  situacao      text not null default 'visitante' check (situacao in ('visitante','congregado','membro','afastado','novo_convertido')),
  como_conheceu text not null default '',
  primeira_visita date,
  responsavel   text not null default '',
  observacao    text not null default '',
  user_id       uuid references auth.users(id) on delete set null,
  etapas        jsonb not null default '{}'::jsonb,  -- discipulado: {"visita":true,"estudo1":true,...}
  criado_por    uuid,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.ibnm_pessoas enable row level security;
grant select, insert, update, delete on public.ibnm_pessoas to authenticated;
grant insert on public.ibnm_pessoas to anon;
drop policy if exists ibnm_pessoas_adm on public.ibnm_pessoas;
create policy ibnm_pessoas_adm on public.ibnm_pessoas for all to authenticated using (public.ibnm_tem_secao('secretaria')) with check (public.ibnm_tem_secao('secretaria'));
-- formulário de visitante (qualquer pessoa pode se cadastrar na recepção)
drop policy if exists ibnm_pessoas_visitante on public.ibnm_pessoas;
create policy ibnm_pessoas_visitante on public.ibnm_pessoas for insert to anon, authenticated with check (situacao = 'visitante');

create table if not exists public.ibnm_documentos (
  id        uuid primary key default gen_random_uuid(),
  tipo      text not null default 'carta' check (tipo in ('carta','certificado_batismo','certificado_apresentacao','declaracao')),
  nome      text not null default '',
  dados     jsonb not null default '{}'::jsonb,
  texto     text not null default '',
  criado_por uuid,
  criado_em timestamptz not null default now()
);
alter table public.ibnm_documentos enable row level security;
grant select, insert, update, delete on public.ibnm_documentos to authenticated;
drop policy if exists ibnm_documentos_adm on public.ibnm_documentos;
create policy ibnm_documentos_adm on public.ibnm_documentos for all to authenticated using (public.ibnm_tem_secao('secretaria')) with check (public.ibnm_tem_secao('secretaria'));

-- ------------------------------------------------------------
-- 12. FINANCEIRO: campanhas, transparência e ofertas por campanha
-- ------------------------------------------------------------
create table if not exists public.ibnm_campanhas (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null default '',
  descricao  text not null default '',
  meta       numeric(12,2) not null default 0,
  arrecadado numeric(12,2) not null default 0,
  imagem     text not null default '',
  inicio     date,
  fim        date,
  ativa      boolean not null default true,
  criado_em  timestamptz not null default now()
);
alter table public.ibnm_ofertas add column if not exists campanha_id uuid references public.ibnm_campanhas(id) on delete set null;
create or replace function public.ibnm_campanha_soma() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare cid uuid;
begin
  cid := coalesce(new.campanha_id, old.campanha_id);
  if cid is not null then
    update public.ibnm_campanhas c set arrecadado = coalesce((select sum(valor) from public.ibnm_ofertas o where o.campanha_id = c.id and o.status = 'confirmado'), 0) where c.id = cid;
  end if;
  if tg_op = 'UPDATE' and new.campanha_id is distinct from old.campanha_id and old.campanha_id is not null then
    update public.ibnm_campanhas c set arrecadado = coalesce((select sum(valor) from public.ibnm_ofertas o where o.campanha_id = c.id and o.status = 'confirmado'), 0) where c.id = old.campanha_id;
  end if;
  return null;
end; $$;
drop trigger if exists ibnm_campanha_soma_trg on public.ibnm_ofertas;
create trigger ibnm_campanha_soma_trg after insert or update or delete on public.ibnm_ofertas for each row execute function public.ibnm_campanha_soma();

create table if not exists public.ibnm_transparencia (
  id        uuid primary key default gen_random_uuid(),
  mes       date not null,            -- primeiro dia do mês
  entradas  numeric(12,2) not null default 0,
  saidas    numeric(12,2) not null default 0,
  descricao text not null default '',
  arquivo   text not null default '',
  publicado boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (mes)
);
alter table public.ibnm_campanhas enable row level security;
alter table public.ibnm_transparencia enable row level security;
grant select on public.ibnm_campanhas to anon, authenticated;
grant insert, update, delete on public.ibnm_campanhas to authenticated;
grant select, insert, update, delete on public.ibnm_transparencia to authenticated;
drop policy if exists ibnm_campanhas_ler on public.ibnm_campanhas;
create policy ibnm_campanhas_ler on public.ibnm_campanhas for select to anon, authenticated using (ativa or public.ibnm_tem_secao('financeiro'));
drop policy if exists ibnm_campanhas_adm on public.ibnm_campanhas;
create policy ibnm_campanhas_adm on public.ibnm_campanhas for all to authenticated using (public.ibnm_tem_secao('financeiro')) with check (public.ibnm_tem_secao('financeiro'));
drop policy if exists ibnm_transparencia_ler on public.ibnm_transparencia;
create policy ibnm_transparencia_ler on public.ibnm_transparencia for select to authenticated using (publicado or public.ibnm_tem_secao('financeiro'));
drop policy if exists ibnm_transparencia_adm on public.ibnm_transparencia;
create policy ibnm_transparencia_adm on public.ibnm_transparencia for all to authenticated using (public.ibnm_tem_secao('financeiro')) with check (public.ibnm_tem_secao('financeiro'));

-- o financeiro (tesoureiro) confirma ofertas
drop policy if exists ibnm_ofertas_ler on public.ibnm_ofertas;
create policy ibnm_ofertas_ler on public.ibnm_ofertas for select to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('financeiro') or public.ibnm_tem_secao('ofertas'));
drop policy if exists ibnm_ofertas_editar on public.ibnm_ofertas;
create policy ibnm_ofertas_editar on public.ibnm_ofertas for update to authenticated using (user_id = auth.uid() or public.ibnm_tem_secao('financeiro') or public.ibnm_tem_secao('ofertas')) with check (user_id = auth.uid() or public.ibnm_tem_secao('financeiro') or public.ibnm_tem_secao('ofertas'));

-- ------------------------------------------------------------
-- 13. BÍBLIA E DEVOCIONAL: anotações, favoritos e plano de leitura
-- ------------------------------------------------------------
create table if not exists public.ibnm_anotacoes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ref       text not null default '',      -- ex.: "jo 3" (capítulo), "dev:2026-01-01", "pal:<id>"
  titulo    text not null default '',
  texto     text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_favoritos (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ref       text not null,                 -- ex.: "jo 3:16"
  texto     text not null default '',
  criado_em timestamptz not null default now(),
  primary key (user_id, ref)
);
create table if not exists public.ibnm_leitura (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano     text not null,                 -- "nt90", "biblia365", "salmos", "devocional"
  dia       int not null,
  feito_em  date not null default current_date,
  primary key (user_id, plano, dia)
);
alter table public.ibnm_anotacoes enable row level security;
alter table public.ibnm_favoritos enable row level security;
alter table public.ibnm_leitura enable row level security;
grant select, insert, update, delete on public.ibnm_anotacoes, public.ibnm_favoritos, public.ibnm_leitura to authenticated;
drop policy if exists ibnm_anotacoes_meu on public.ibnm_anotacoes;
create policy ibnm_anotacoes_meu on public.ibnm_anotacoes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ibnm_favoritos_meu on public.ibnm_favoritos;
create policy ibnm_favoritos_meu on public.ibnm_favoritos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ibnm_leitura_meu on public.ibnm_leitura;
create policy ibnm_leitura_meu on public.ibnm_leitura for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ------------------------------------------------------------
-- 14. NOTIFICAÇÕES (push e central de novidades)
-- ------------------------------------------------------------
create table if not exists public.ibnm_push_assinaturas (
  endpoint  text primary key,
  user_id   uuid references auth.users(id) on delete cascade,
  sub       jsonb not null,
  prefs     jsonb not null default '{}'::jsonb,
  aparelho  text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_notificacoes (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null default '',
  corpo     text not null default '',
  link      text not null default '',
  icone     text not null default '🔔',
  publico   text not null default 'todos' check (publico in ('todos','membros')),
  enviados  int not null default 0,
  criado_por uuid,
  criado_em timestamptz not null default now()
);
alter table public.ibnm_push_assinaturas enable row level security;
alter table public.ibnm_notificacoes enable row level security;
grant select, insert, update, delete on public.ibnm_push_assinaturas to anon, authenticated;
grant select on public.ibnm_notificacoes to anon, authenticated;
grant insert, update, delete on public.ibnm_notificacoes to authenticated;
drop policy if exists ibnm_push_meu on public.ibnm_push_assinaturas;
create policy ibnm_push_meu on public.ibnm_push_assinaturas for all to anon, authenticated
  using (user_id is not distinct from auth.uid() or public.ibnm_tem_secao('push'))
  with check (user_id is not distinct from auth.uid());
drop policy if exists ibnm_notificacoes_ler on public.ibnm_notificacoes;
create policy ibnm_notificacoes_ler on public.ibnm_notificacoes for select to anon, authenticated using (publico = 'todos' or auth.uid() is not null);
drop policy if exists ibnm_notificacoes_adm on public.ibnm_notificacoes;
create policy ibnm_notificacoes_adm on public.ibnm_notificacoes for all to authenticated using (public.ibnm_tem_secao('push')) with check (public.ibnm_tem_secao('push'));

-- ------------------------------------------------------------
-- 15. REGISTRO DE ERROS DO APP (monitoramento simples)
-- ------------------------------------------------------------
create table if not exists public.ibnm_erros (
  id        bigserial primary key,
  user_id   uuid,
  mensagem  text not null default '',
  pilha     text not null default '',
  tela      text not null default '',
  versao    text not null default '',
  aparelho  text not null default '',
  criado_em timestamptz not null default now()
);
alter table public.ibnm_erros enable row level security;
grant insert on public.ibnm_erros to anon, authenticated;
grant select, delete on public.ibnm_erros to authenticated;
drop policy if exists ibnm_erros_inserir on public.ibnm_erros;
create policy ibnm_erros_inserir on public.ibnm_erros for insert to anon, authenticated with check (true);
drop policy if exists ibnm_erros_adm on public.ibnm_erros;
create policy ibnm_erros_adm on public.ibnm_erros for all to authenticated using (public.ibnm_is_adm()) with check (public.ibnm_is_adm());

-- ------------------------------------------------------------
-- 16. PAINEL: números gerais
-- ------------------------------------------------------------
create or replace function public.ibnm_dashboard()
returns json language sql stable security definer set search_path = public, pg_temp as $$
  select case when public.ibnm_is_adm() or public.ibnm_tem_secao('secretaria') or public.ibnm_tem_secao('financeiro') then json_build_object(
    'membros', (select count(*) from public.ibnm_perfis),
    'novos_mes', (select count(*) from public.ibnm_perfis where criado_em >= date_trunc('month', now())),
    'aniversariantes_mes', (select count(*) from public.ibnm_perfis where nascimento is not null and extract(month from nascimento) = extract(month from now())),
    'oracoes_abertas', (select count(*) from public.ibnm_oracoes where status = 'orando'),
    'ofertas_mes', (select coalesce(sum(valor),0) from public.ibnm_ofertas where status = 'confirmado' and criado_em >= date_trunc('month', now())),
    'ofertas_pendentes', (select count(*) from public.ibnm_ofertas where status = 'pendente'),
    'presencas_semana', (select count(*) from public.ibnm_presencas where criado_em >= now() - interval '7 days'),
    'push', (select count(*) from public.ibnm_push_assinaturas),
    'testemunhos_pendentes', (select count(*) from public.ibnm_testemunhos where status = 'pendente'),
    'inscricoes_abertas', (select count(*) from public.ibnm_inscricoes where status <> 'cancelado'),
    'visitantes', (select count(*) from public.ibnm_pessoas where situacao = 'visitante'),
    'erros_7d', (select count(*) from public.ibnm_erros where criado_em >= now() - interval '7 days')
  ) else '{}'::json end;
$$;
grant execute on function public.ibnm_dashboard() to authenticated;

-- ------------------------------------------------------------
-- 17. CONFIGURAÇÃO: transmissão ao vivo, pastor no WhatsApp, congregações
-- ------------------------------------------------------------
update public.ibnm_config set valor = valor
  || case when valor ? 'transmissao' then '{}'::jsonb else jsonb_build_object('transmissao', jsonb_build_object('ativa', false, 'url', '', 'titulo', 'Culto ao vivo', 'horario', '')) end
  || case when valor ? 'pastoral' then '{}'::jsonb else jsonb_build_object('pastoral', jsonb_build_object('whatsapp', '', 'texto', 'Precisa de uma conversa, oração ou aconselhamento? Fale com o pastor.')) end
  || case when valor ? 'congregacoes' then '{}'::jsonb else jsonb_build_object('congregacoes', '[]'::jsonb) end
  || case when valor ? 'rotulos' then '{}'::jsonb else jsonb_build_object('rotulos', '{}'::jsonb) end
  || case when valor ? 'privacidade' then '{}'::jsonb else jsonb_build_object('privacidade', 'Seus dados são usados apenas pela igreja para comunicação e cuidado pastoral. Você pode pedir a exclusão a qualquer momento pelo e-mail da igreja.') end
where chave = 'igreja';

-- ------------------------------------------------------------
-- 18. STORAGE: pasta pública para galeria/avisos (bucket já existe no 01)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('igreja-publico', 'igreja-publico', true, 15728640)
on conflict (id) do update set public = true;

-- fim da versão 2.0

-- ------------------------------------------------------------
-- 17. STORAGE — membros podem enviar foto do testemunho e do perfil
--     (pasta testemunhos/<uid>/ e perfis/<uid>/ no bucket igreja-publico)
-- ------------------------------------------------------------
drop policy if exists ibnm_storage_publico_enviar on storage.objects;
create policy ibnm_storage_publico_enviar on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'igreja-publico' and (
      public.ibnm_pode_publicar()
      or (split_part(name, '/', 1) in ('perfis', 'testemunhos') and split_part(name, '/', 2) = auth.uid()::text)
    )
  );
drop policy if exists ibnm_storage_publico_trocar on storage.objects;
create policy ibnm_storage_publico_trocar on storage.objects
  for update to authenticated
  using (bucket_id = 'igreja-publico' and (public.ibnm_pode_publicar() or (split_part(name, '/', 1) in ('perfis', 'testemunhos') and split_part(name, '/', 2) = auth.uid()::text)))
  with check (bucket_id = 'igreja-publico');

-- ------------------------------------------------------------
-- 18. (3.0) SERMÕES — biblioteca de mensagens (vídeo/áudio/notas)
-- ------------------------------------------------------------
create table if not exists public.ibnm_sermoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  serie text not null default '',
  pregador text not null default '',
  data date not null default current_date,
  youtube text not null default '',
  audio text not null default '',
  capa text not null default '',
  resumo text not null default '',
  texto_base text not null default '',
  notas text not null default '',
  perguntas text not null default '',
  duracao_min int not null default 0,
  visualizacoes int not null default 0,
  destaque boolean not null default false,
  publicado boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists ibnm_sermoes_data on public.ibnm_sermoes (data desc);
alter table public.ibnm_sermoes enable row level security;
grant select on public.ibnm_sermoes to anon, authenticated;
grant insert, update, delete on public.ibnm_sermoes to authenticated;
drop policy if exists ibnm_sermoes_ler on public.ibnm_sermoes;
create policy ibnm_sermoes_ler on public.ibnm_sermoes for select to anon, authenticated using (publicado or public.ibnm_tem_secao('conteudo'));
drop policy if exists ibnm_sermoes_adm on public.ibnm_sermoes;
create policy ibnm_sermoes_adm on public.ibnm_sermoes for all to authenticated using (public.ibnm_tem_secao('conteudo')) with check (public.ibnm_tem_secao('conteudo'));
create or replace function public.ibnm_sermao_visto(p_id uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  update public.ibnm_sermoes set visualizacoes = visualizacoes + 1 where id = p_id;
$$;
grant execute on function public.ibnm_sermao_visto(uuid) to anon, authenticated;

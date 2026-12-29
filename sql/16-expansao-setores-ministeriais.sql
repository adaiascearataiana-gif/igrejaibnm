-- IBNM 3.4 — expansão dos setores ministeriais e administrativos.
-- Migração 16: aditiva, isolada no namespace ibnm_ e protegida por RLS.
-- Aplicar somente após backup e homologação. Este arquivo NÃO foi executado.
begin;

-- Catálogo de acessos delegáveis ao ADM principal.
insert into public.ibnm_secoes (chave,nome,icone,descricao,tipo,ordem)
values
 ('area:acao-social','Ação Social','🤲','Projetos, atendimentos e distribuição de doações','recurso',801),
 ('area:patrimonio','Patrimônio','🏛️','Bens, localização, conservação e movimentações','recurso',802),
 ('area:infantil','Ministério Infantil','🧸','Turmas, crianças, responsáveis e frequência','recurso',803),
 ('area:missoes','Missões','🌍','Projetos missionários e ações evangelísticas','recurso',804),
 ('area:jovens','Ministério de Jovens','⚡','Atividades, encontros e acompanhamento','recurso',805),
 ('area:mulheres','Ministério de Mulheres','🌷','Atividades, encontros e projetos','recurso',806),
 ('area:homens','Ministério de Homens','🛠️','Atividades, encontros e projetos','recurso',807),
 ('area:familia','Famílias','🏠','Encontros e ações de fortalecimento familiar','recurso',808),
 ('area:evangelismo','Evangelismo','📣','Ações, visitas e campanhas evangelísticas','recurso',809),
 ('area:diaconia','Diaconia','🤝','Serviço, apoio e escalas diaconais','recurso',810),
 ('area:recepcao','Recepção e Acolhimento','👋','Equipes, visitantes e integração','recurso',811),
 ('area:comunicacao','Comunicação','📷','Comunicação institucional e produção de conteúdo','recurso',812),
 ('area:intercessao','Intercessão','🙏','Reuniões e atividades de intercessão','recurso',813)
on conflict (chave) do update set
 nome=excluded.nome, icone=excluded.icone, descricao=excluded.descricao,
 tipo='recurso', ativo=true, ordem=excluded.ordem;

-- Ação social: separar projetos, atendimentos e movimentação de doações.
create table if not exists public.ibnm_social_projetos (
 id uuid primary key default gen_random_uuid(),
 titulo text not null,
 descricao text not null default '',
 responsavel text not null default '',
 inicio date,
 fim date,
 status text not null default 'planejado' check(status in ('planejado','ativo','pausado','concluido','cancelado')),
 publico_alvo text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_social_atendimentos (
 id uuid primary key default gen_random_uuid(),
 projeto_id uuid references public.ibnm_social_projetos(id) on delete set null,
 nome_referencia text not null,
 telefone text not null default '',
 bairro text not null default '',
 data_atendimento date not null default current_date,
 tipo_apoio text not null default '',
 descricao_apoio text not null default '',
 quantidade numeric(12,2),
 unidade text not null default '',
 retorno_necessario boolean not null default false,
 status text not null default 'realizado' check(status in ('solicitado','agendado','realizado','encaminhado','cancelado')),
 responsavel text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_social_doacoes (
 id uuid primary key default gen_random_uuid(),
 item text not null,
 categoria text not null default 'outros',
 quantidade_recebida numeric(12,2) not null default 0 check(quantidade_recebida >= 0),
 quantidade_distribuida numeric(12,2) not null default 0 check(quantidade_distribuida >= 0 and quantidade_distribuida <= quantidade_recebida),
 unidade text not null default 'unidade',
 origem text not null default '',
 data_entrada date not null default current_date,
 validade date,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Patrimônio: inventário e histórico de movimentações.
create table if not exists public.ibnm_patrimonio_bens (
 id uuid primary key default gen_random_uuid(),
 codigo text not null unique,
 nome text not null,
 categoria text not null default 'outros',
 descricao text not null default '',
 localizacao text not null default '',
 responsavel text not null default '',
 data_aquisicao date,
 valor_aquisicao numeric(12,2),
 estado text not null default 'bom' check(estado in ('novo','bom','regular','manutencao','inservivel','baixado')),
 numero_serie text not null default '',
 observacao text not null default '',
 ativo boolean not null default true,
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_patrimonio_movimentacoes (
 id uuid primary key default gen_random_uuid(),
 bem_id uuid not null references public.ibnm_patrimonio_bens(id) on delete restrict,
 tipo text not null check(tipo in ('entrada','transferencia','emprestimo','devolucao','manutencao','baixa')),
 data_movimentacao date not null default current_date,
 origem text not null default '',
 destino text not null default '',
 responsavel text not null default '',
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now()
);

-- Ministério infantil: dados de crianças e responsáveis são restritos a esta área.
create table if not exists public.ibnm_infantil_turmas (
 id uuid primary key default gen_random_uuid(),
 nome text not null,
 faixa_etaria text not null default '',
 sala text not null default '',
 professor text not null default '',
 auxiliar text not null default '',
 capacidade integer check(capacidade is null or capacidade >= 0),
 ativa boolean not null default true,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_infantil_criancas (
 id uuid primary key default gen_random_uuid(),
 nome text not null,
 nascimento date,
 turma_id uuid references public.ibnm_infantil_turmas(id) on delete set null,
 responsavel_nome text not null,
 responsavel_parentesco text not null default '',
 responsavel_telefone text not null,
 contato_emergencia text not null default '',
 telefone_emergencia text not null default '',
 autorizacao_imagem boolean not null default false,
 autorizacao_saida boolean not null default false,
 ativo boolean not null default true,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_infantil_frequencia (
 id uuid primary key default gen_random_uuid(),
 crianca_id uuid not null references public.ibnm_infantil_criancas(id) on delete restrict,
 turma_id uuid references public.ibnm_infantil_turmas(id) on delete set null,
 data_aula date not null default current_date,
 presente boolean not null default true,
 responsavel_entrega text not null default '',
 responsavel_retirada text not null default '',
 observacao text not null default '',
 registrado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 unique(crianca_id,data_aula)
);
create table if not exists public.ibnm_infantil_autorizacoes (
 id uuid primary key default gen_random_uuid(),
 crianca_id uuid not null references public.ibnm_infantil_criancas(id) on delete restrict,
 tipo text not null check(tipo in ('imagem','saida','passeio','atendimento','outro')),
 autorizado boolean not null default false,
 responsavel_nome text not null,
 documento_referencia text not null default '',
 validade date,
 observacao text not null default '',
 registrado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now()
);

-- Áreas ministeriais com estrutura comum, mas permissões independentes.
create table if not exists public.ibnm_ministerios_atividades (
 id uuid primary key default gen_random_uuid(),
 area text not null check(area in ('missoes','jovens','mulheres','homens','familia','evangelismo','diaconia','recepcao','comunicacao','intercessao')),
 titulo text not null,
 descricao text not null default '',
 data date,
 hora time,
 local text not null default '',
 responsavel text not null default '',
 status text not null default 'planejado' check(status in ('planejado','confirmado','realizado','cancelado')),
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

create index if not exists ibnm_social_atendimentos_projeto_idx on public.ibnm_social_atendimentos(projeto_id);
create index if not exists ibnm_social_atendimentos_data_idx on public.ibnm_social_atendimentos(data_atendimento desc);
create index if not exists ibnm_social_doacoes_item_idx on public.ibnm_social_doacoes(item);
create index if not exists ibnm_patrimonio_bens_local_idx on public.ibnm_patrimonio_bens(localizacao);
create index if not exists ibnm_patrimonio_mov_bem_idx on public.ibnm_patrimonio_movimentacoes(bem_id,data_movimentacao desc);
create index if not exists ibnm_infantil_turmas_nome_idx on public.ibnm_infantil_turmas(nome);
create index if not exists ibnm_infantil_criancas_turma_idx on public.ibnm_infantil_criancas(turma_id,ativo);
create index if not exists ibnm_infantil_frequencia_data_idx on public.ibnm_infantil_frequencia(data_aula desc,turma_id);
create index if not exists ibnm_ministerios_atividades_area_data_idx on public.ibnm_ministerios_atividades(area,data desc);

-- RLS obrigatório. O principal (ADM global) tem acesso total via ibnm_tem_secao();
-- secundários só recebem a chave de cada área na tela Gestão de acessos.
do $$
declare r record; t text;
begin
 for r in select * from (values
  ('acao-social','ibnm_social_projetos'),('acao-social','ibnm_social_atendimentos'),('acao-social','ibnm_social_doacoes'),
  ('patrimonio','ibnm_patrimonio_bens'),('patrimonio','ibnm_patrimonio_movimentacoes'),
  ('infantil','ibnm_infantil_turmas'),('infantil','ibnm_infantil_criancas'),('infantil','ibnm_infantil_frequencia'),('infantil','ibnm_infantil_autorizacoes'),
  ('missoes','ibnm_ministerios_atividades'),('jovens','ibnm_ministerios_atividades'),('mulheres','ibnm_ministerios_atividades'),
  ('homens','ibnm_ministerios_atividades'),('familia','ibnm_ministerios_atividades'),('evangelismo','ibnm_ministerios_atividades'),
  ('diaconia','ibnm_ministerios_atividades'),('recepcao','ibnm_ministerios_atividades'),('comunicacao','ibnm_ministerios_atividades'),
  ('intercessao','ibnm_ministerios_atividades')
 ) as x(area,tabela)
 loop
   execute format('alter table public.%I enable row level security',r.tabela);
   execute format('revoke all on table public.%I from anon, authenticated',r.tabela);
   execute format('grant select,insert,update,delete on table public.%I to authenticated',r.tabela);
   t := 'ibnm_'||replace(r.area,'-','_')||'_acesso';
   if r.tabela='ibnm_ministerios_atividades' then
     t := 'ibnm_ministerios_atividades_acesso';
     execute format('drop policy if exists %I on public.%I',t,r.tabela);
     execute format('create policy %I on public.%I for all to authenticated using (public.ibnm_tem_secao(''area:'' || area)) with check (public.ibnm_tem_secao(''area:'' || area))',t,r.tabela);
   else
     execute format('drop policy if exists %I on public.%I',t,r.tabela);
     execute format('create policy %I on public.%I for all to authenticated using (public.ibnm_tem_secao(%L)) with check (public.ibnm_tem_secao(%L))',t,r.tabela,'area:'||r.area,'area:'||r.area);
   end if;
 end loop;
end $$;

-- Atualiza automaticamente os campos de modificação.
do $$
declare t text;
begin
 foreach t in array array[
  'ibnm_social_projetos','ibnm_social_atendimentos','ibnm_social_doacoes',
  'ibnm_patrimonio_bens','ibnm_infantil_turmas','ibnm_infantil_criancas',
  'ibnm_ministerios_atividades'
 ] loop
   execute format('drop trigger if exists ibnm_toque on public.%I',t);
   execute format('create trigger ibnm_toque before update on public.%I for each row execute function public.ibnm_toque()',t);
 end loop;
end $$;

-- Auditoria: registra operações sem copiar conteúdo pessoal para os logs.
do $$
declare t text;
begin
 foreach t in array array[
  'ibnm_social_projetos','ibnm_social_atendimentos','ibnm_social_doacoes',
  'ibnm_patrimonio_bens','ibnm_patrimonio_movimentacoes',
  'ibnm_infantil_turmas','ibnm_infantil_criancas','ibnm_infantil_frequencia','ibnm_infantil_autorizacoes',
  'ibnm_ministerios_atividades'
 ] loop
   execute format('drop trigger if exists ibnm_auditar on public.%I',t);
   execute format('create trigger ibnm_auditar after insert or update or delete on public.%I for each row execute function public.ibnm_auditar_alteracao()',t);
 end loop;
end $$;

commit;

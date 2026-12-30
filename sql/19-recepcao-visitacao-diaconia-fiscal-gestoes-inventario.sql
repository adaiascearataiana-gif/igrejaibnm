-- IBNM 3.5 — recepção, visitação, diaconia, setor fiscal,
-- gestão própria de homens/mulheres e conferência do inventário.
-- Migração 19: aditiva, isolada no namespace ibnm_. Não aplicar sem homologação.
begin;

insert into public.ibnm_secoes (chave,nome,icone,descricao,tipo,ordem)
values
 ('area:visitacao','Visitação e cuidado','🏠','Agenda e acompanhamento reservado de visitas','recurso',920),
 ('area:fiscal','Conselho Fiscal','🧾','Prestação de contas, pareceres e documentos de conferência','recurso',921)
on conflict (chave) do update set nome=excluded.nome,icone=excluded.icone,
 descricao=excluded.descricao,tipo='recurso',ativo=true,ordem=excluded.ordem;

-- Recepção: visitantes, consentimento de contato e escalas de acolhimento.
create table if not exists public.ibnm_recepcao_visitantes (
 id uuid primary key default gen_random_uuid(),
 nome text not null,
 data_primeira_visita date not null default current_date,
 telefone text not null default '',
 email text not null default '',
 bairro text not null default '',
 como_conheceu text not null default '',
 consentimento_contato boolean not null default false,
 status text not null default 'novo' check(status in ('novo','contato_realizado','retornou','integrado','sem_contato')),
 responsavel text not null default '',
 proxima_acao date,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 check (consentimento_contato or (btrim(telefone)='' and btrim(email)=''))
);
create table if not exists public.ibnm_recepcao_escalas (
 id uuid primary key default gen_random_uuid(),
 data date not null,
 hora_inicio time,
 hora_fim time,
 equipe text not null default '',
 funcao text not null default 'acolhimento',
 responsavel text not null,
 status text not null default 'planejada' check(status in ('planejada','confirmada','realizada','cancelada')),
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Visitação: registros operacionais mínimos; evitar diagnóstico ou detalhes íntimos.
create table if not exists public.ibnm_visitacoes (
 id uuid primary key default gen_random_uuid(),
 pessoa_referencia text not null,
 tipo text not null default 'domiciliar' check(tipo in ('domiciliar','hospitalar','telefone','online','outro')),
 solicitada_em date not null default current_date,
 agendada_para date,
 responsavel text not null default '',
 equipe text not null default '',
 status text not null default 'solicitada' check(status in ('solicitada','agendada','realizada','retorno','cancelada')),
 resumo text not null default '',
 proxima_acao text not null default '',
 retorno_em date,
 observacao_restrita text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Diaconia: escalas de serviço e solicitações de apoio.
create table if not exists public.ibnm_diaconia_escalas (
 id uuid primary key default gen_random_uuid(),
 data date not null,
 culto_evento text not null default '',
 horario text not null default '',
 diacono text not null,
 funcao text not null default 'apoio',
 setor text not null default '',
 status text not null default 'planejada' check(status in ('planejada','confirmada','realizada','substituida','cancelada')),
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_diaconia_atendimentos (
 id uuid primary key default gen_random_uuid(),
 solicitado_em date not null default current_date,
 nome_referencia text not null,
 tipo_apoio text not null default 'outro',
 prioridade text not null default 'normal' check(prioridade in ('baixa','normal','alta','urgente')),
 descricao_necessidade text not null default '',
 responsavel text not null default '',
 status text not null default 'recebido' check(status in ('recebido','em_atendimento','encaminhado','concluido','cancelado')),
 retorno_em date,
 observacao_restrita text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Conselho Fiscal: acompanhamento e pareceres; não substitui a contabilidade oficial.
create table if not exists public.ibnm_fiscal_prestacoes (
 id uuid primary key default gen_random_uuid(),
 competencia text not null,
 periodo_inicio date not null,
 periodo_fim date not null,
 receitas numeric(14,2) not null default 0 check(receitas >= 0),
 despesas numeric(14,2) not null default 0 check(despesas >= 0),
 saldo numeric(14,2) generated always as (receitas - despesas) stored,
 status text not null default 'em_elaboracao' check(status in ('em_elaboracao','enviada','em_analise','aprovada','com_ressalvas','arquivada')),
 responsavel text not null default '',
 documentos_url text not null default '',
 enviado_em date,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 check(periodo_fim >= periodo_inicio)
);
create table if not exists public.ibnm_fiscal_pareceres (
 id uuid primary key default gen_random_uuid(),
 competencia text not null,
 data_parecer date not null default current_date,
 conselheiro text not null,
 resultado text not null default 'pendente' check(resultado in ('pendente','favoravel','favoravel_ressalvas','desfavoravel')),
 parecer text not null default '',
 recomendacoes text not null default '',
 documento_url text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Gestão com identidade própria para Homens e Mulheres: agendas, formação,
-- discipulado, mentoria, encontros, projetos, ações e planejamento da gestão.
create table if not exists public.ibnm_ministerios_gestao (
 id uuid primary key default gen_random_uuid(),
 area text not null check(area in ('homens','mulheres')),
 tipo_registro text not null,
 titulo text not null,
 descricao text not null default '',
 data date,
 local text not null default '',
 coordenador text not null default '',
 publico_alvo text not null default '',
 participantes_previstos integer check(participantes_previstos is null or participantes_previstos >= 0),
 participantes_presentes integer check(participantes_presentes is null or participantes_presentes >= 0),
 orcamento numeric(12,2) not null default 0 check(orcamento >= 0),
 status text not null default 'planejado' check(status in ('planejado','confirmado','realizado','cancelado')),
 resultado text not null default '',
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);

-- Composição formal das diretorias por mandato, separada por ministério.
create table if not exists public.ibnm_ministerios_diretoria_membros (
 id uuid primary key default gen_random_uuid(),
 area text not null check(area in ('homens','mulheres')),
 nome_gestao text not null,
 cargo text not null,
 nome text not null,
 inicio_mandato date,
 fim_mandato date,
 situacao text not null default 'titular' check(situacao in ('titular','substituto','afastado','encerrado')),
 responsabilidades text not null default '',
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 check(fim_mandato is null or inicio_mandato is null or fim_mandato>=inicio_mandato)
);

-- Inventário físico: conferências cíclicas, divergências e estado encontrado.
create table if not exists public.ibnm_patrimonio_conferencias (
 id uuid primary key default gen_random_uuid(),
 bem_id uuid not null references public.ibnm_patrimonio_bens(id) on delete restrict,
 data_conferencia date not null default current_date,
 responsavel text not null,
 local_encontrado text not null default '',
 estado_encontrado text not null default 'bom' check(estado_encontrado in ('novo','bom','regular','manutencao','inservivel','nao_localizado')),
 divergencia boolean not null default false,
 descricao_divergencia text not null default '',
 foto_url text not null default '',
 conferido boolean not null default true,
 observacao text not null default '',
 criado_por uuid references auth.users(id) on delete set null default auth.uid(),
 criado_em timestamptz not null default now()
);

create index if not exists ibnm_recepcao_visitantes_data_idx on public.ibnm_recepcao_visitantes(data_primeira_visita desc);
create index if not exists ibnm_recepcao_escalas_data_idx on public.ibnm_recepcao_escalas(data desc);
create index if not exists ibnm_visitacoes_agenda_idx on public.ibnm_visitacoes(agendada_para,status);
create index if not exists ibnm_diaconia_escalas_data_idx on public.ibnm_diaconia_escalas(data desc);
create index if not exists ibnm_diaconia_atendimentos_status_idx on public.ibnm_diaconia_atendimentos(status,prioridade);
create index if not exists ibnm_fiscal_prestacoes_periodo_idx on public.ibnm_fiscal_prestacoes(periodo_inicio desc);
create index if not exists ibnm_fiscal_pareceres_competencia_idx on public.ibnm_fiscal_pareceres(competencia);
create index if not exists ibnm_ministerios_diretoria_area_idx on public.ibnm_ministerios_diretoria_membros(area,nome_gestao,cargo);
create index if not exists ibnm_ministerios_gestao_area_data_idx on public.ibnm_ministerios_gestao(area,data desc);
create index if not exists ibnm_patrimonio_conferencias_bem_idx on public.ibnm_patrimonio_conferencias(bem_id,data_conferencia desc);

-- RLS e privilégio mínimo. As tabelas compartilhadas por setor filtram
-- explicitamente a área da linha; dados pastorais/diaconais ficam separados.
do $$
declare r record;
begin
 for r in select * from (values
  ('recepcao','ibnm_recepcao_visitantes'),
  ('recepcao','ibnm_recepcao_escalas'),
  ('visitacao','ibnm_visitacoes'),
  ('diaconia','ibnm_diaconia_escalas'),
  ('diaconia','ibnm_diaconia_atendimentos'),
  ('fiscal','ibnm_fiscal_prestacoes'),
  ('fiscal','ibnm_fiscal_pareceres'),
  ('patrimonio','ibnm_patrimonio_conferencias')
 ) as x(area,tabela)
 loop
  execute format('alter table public.%I enable row level security',r.tabela);
  execute format('revoke all on table public.%I from anon,authenticated',r.tabela);
  execute format('grant select,insert,update,delete on table public.%I to authenticated',r.tabela);
  execute format('drop policy if exists %I on public.%I', 'ibnm_'||r.area||'_acesso',r.tabela);
  execute format('create policy %I on public.%I for all to authenticated using (public.ibnm_tem_secao(%L)) with check (public.ibnm_tem_secao(%L))',
    'ibnm_'||r.area||'_acesso',r.tabela,'area:'||r.area,'area:'||r.area);
 end loop;
 alter table public.ibnm_ministerios_diretoria_membros enable row level security;
 revoke all on table public.ibnm_ministerios_diretoria_membros from anon,authenticated;
 grant select,insert,update,delete on table public.ibnm_ministerios_diretoria_membros to authenticated;
 drop policy if exists ibnm_ministerios_diretoria_acesso on public.ibnm_ministerios_diretoria_membros;
 create policy ibnm_ministerios_diretoria_acesso on public.ibnm_ministerios_diretoria_membros for all to authenticated
  using (public.ibnm_tem_secao('area:'||area)) with check (public.ibnm_tem_secao('area:'||area));
 alter table public.ibnm_ministerios_gestao enable row level security;
 revoke all on table public.ibnm_ministerios_gestao from anon,authenticated;
 grant select,insert,update,delete on table public.ibnm_ministerios_gestao to authenticated;
 drop policy if exists ibnm_ministerios_gestao_acesso on public.ibnm_ministerios_gestao;
 create policy ibnm_ministerios_gestao_acesso on public.ibnm_ministerios_gestao for all to authenticated
  using (public.ibnm_tem_secao('area:'||area))
  with check (public.ibnm_tem_secao('area:'||area));
end $$;

-- Atualiza automaticamente o timestamp em todas as tabelas que o possuem.
do $$
declare t text;
begin
 foreach t in array array[
  'ibnm_recepcao_visitantes','ibnm_recepcao_escalas','ibnm_visitacoes',
  'ibnm_diaconia_escalas','ibnm_diaconia_atendimentos',
  'ibnm_fiscal_prestacoes','ibnm_fiscal_pareceres',
  'ibnm_ministerios_gestao','ibnm_ministerios_diretoria_membros'
 ] loop
  execute format('drop trigger if exists ibnm_toque on public.%I',t);
  execute format('create trigger ibnm_toque before update on public.%I for each row execute function public.ibnm_toque()',t);
 end loop;
end $$;

-- Auditoria sem replicar o conteúdo dos registros no log.
do $$
declare t text;
begin
 foreach t in array array[
  'ibnm_recepcao_visitantes','ibnm_recepcao_escalas','ibnm_visitacoes',
  'ibnm_diaconia_escalas','ibnm_diaconia_atendimentos',
  'ibnm_fiscal_prestacoes','ibnm_fiscal_pareceres',
  'ibnm_ministerios_gestao','ibnm_ministerios_diretoria_membros','ibnm_patrimonio_conferencias'
 ] loop
  execute format('drop trigger if exists ibnm_auditar on public.%I',t);
  execute format('create trigger ibnm_auditar after insert or update or delete on public.%I for each row execute function public.ibnm_auditar_alteracao()',t);
 end loop;
end $$;

-- Indicadores adicionais são SECURITY INVOKER e continuam sujeitos à RLS.
create or replace function public.ibnm_secretaria_indicadores()
returns jsonb language sql stable security invoker
set search_path=public,pg_temp as $$
 select jsonb_build_object(
  'social_projetos',(select count(*) from public.ibnm_social_projetos),
  'social_atendimentos_7d',(select count(*) from public.ibnm_social_atendimentos where data_atendimento>=current_date-6 and status<>'cancelado'),
  'social_doacoes',(select count(*) from public.ibnm_social_doacoes),
  'patrimonio_bens',(select count(*) from public.ibnm_patrimonio_bens where ativo),
  'patrimonio_manutencao',(select count(*) from public.ibnm_patrimonio_bens where ativo and estado='manutencao'),
  'patrimonio_conferencias_30d',(select count(*) from public.ibnm_patrimonio_conferencias where data_conferencia>=current_date-29),
  'infantil_turmas_ativas',(select count(*) from public.ibnm_infantil_turmas where ativa),
  'infantil_criancas_ativas',(select count(*) from public.ibnm_infantil_criancas where ativo),
  'infantil_presencas_30d',(select count(*) from public.ibnm_infantil_frequencia where presente and data_aula>=current_date-29),
  'assembleias_proximas_30d',(select count(*) from public.ibnm_secretaria_assembleias where data between current_date and current_date+30 and status<>'cancelada'),
  'atas_pendentes',(select count(*) from public.ibnm_secretaria_atas where status<>'aprovada'),
  'documentos_emitidos',(select count(*) from public.ibnm_secretaria_documentos_emitidos where status='emitido'),
  'protocolos_pendentes',(select count(*) from public.ibnm_secretaria_protocolos where status not in ('concluido','arquivado')),
  'processos_pendentes',(select count(*) from public.ibnm_secretaria_processos where status not in ('concluido','indeferido','cancelado')),
  'familias_ativas',(select count(*) from public.ibnm_secretaria_familias where ativa),
  'revistas_estoque_baixo',(select count(*) from public.ibnm_ebd_revistas where ativa and estoque_atual<=estoque_minimo),
  'revistas_movimentacoes_30d',(select count(*) from public.ibnm_ebd_revista_movimentacoes where data_movimentacao>=current_date-29),
  'ministerios_atividades_30d',(select count(*) from public.ibnm_ministerios_atividades where data>=current_date-29 and status<>'cancelado'),
  'homens_gestao_30d',(select count(*) from public.ibnm_ministerios_gestao where area='homens' and data>=current_date-29),
  'mulheres_gestao_30d',(select count(*) from public.ibnm_ministerios_gestao where area='mulheres' and data>=current_date-29),
  'recepcao_visitantes_30d',(select count(*) from public.ibnm_recepcao_visitantes where data_primeira_visita>=current_date-29),
  'recepcao_escalas_30d',(select count(*) from public.ibnm_recepcao_escalas where data>=current_date-29),
  'visitacoes_pendentes',(select count(*) from public.ibnm_visitacoes where status in ('solicitada','agendada','retorno')),
  'diaconia_escalas_30d',(select count(*) from public.ibnm_diaconia_escalas where data>=current_date-29),
  'diaconia_atendimentos_pendentes',(select count(*) from public.ibnm_diaconia_atendimentos where status not in ('concluido','cancelado')),
  'fiscal_prestacoes_analise',(select count(*) from public.ibnm_fiscal_prestacoes where status in ('enviada','em_analise','com_ressalvas')),
  'fiscal_pareceres_pendentes',(select count(*) from public.ibnm_fiscal_pareceres where resultado='pendente')
 );
$$;
revoke all on function public.ibnm_secretaria_indicadores() from public,anon;
grant execute on function public.ibnm_secretaria_indicadores() to authenticated;

commit;

-- IBNM 3.4 — indicadores agregados por área.
-- Depende das migrações 16 e 17. Não executa alterações em registros.
-- SECURITY INVOKER + RLS: cada usuário só conta linhas que já pode consultar.
begin;

create or replace function public.ibnm_secretaria_indicadores()
returns jsonb
language sql
stable
security invoker
set search_path=public,pg_temp
as $$
 select jsonb_build_object(
  'social_projetos', (select count(*) from public.ibnm_social_projetos),
  'social_atendimentos_7d', (select count(*) from public.ibnm_social_atendimentos where data_atendimento >= current_date - 6 and status <> 'cancelado'),
  'social_doacoes', (select count(*) from public.ibnm_social_doacoes),
  'patrimonio_bens', (select count(*) from public.ibnm_patrimonio_bens where ativo),
  'patrimonio_manutencao', (select count(*) from public.ibnm_patrimonio_bens where ativo and estado = 'manutencao'),
  'infantil_turmas_ativas', (select count(*) from public.ibnm_infantil_turmas where ativa),
  'infantil_criancas_ativas', (select count(*) from public.ibnm_infantil_criancas where ativo),
  'infantil_presencas_30d', (select count(*) from public.ibnm_infantil_frequencia where presente and data_aula >= current_date - 29),
  'assembleias_proximas_30d', (select count(*) from public.ibnm_secretaria_assembleias where data between current_date and current_date + 30 and status <> 'cancelada'),
  'atas_pendentes', (select count(*) from public.ibnm_secretaria_atas where status <> 'aprovada'),
  'documentos_emitidos', (select count(*) from public.ibnm_secretaria_documentos_emitidos where status = 'emitido'),
  'protocolos_pendentes', (select count(*) from public.ibnm_secretaria_protocolos where status not in ('concluido','arquivado')),
  'processos_pendentes', (select count(*) from public.ibnm_secretaria_processos where status not in ('concluido','indeferido','cancelado')),
  'familias_ativas', (select count(*) from public.ibnm_secretaria_familias where ativa),
  'revistas_estoque_baixo', (select count(*) from public.ibnm_ebd_revistas where ativa and estoque_atual <= estoque_minimo),
  'revistas_movimentacoes_30d', (select count(*) from public.ibnm_ebd_revista_movimentacoes where data_movimentacao >= current_date - 29),
  'ministerios_atividades_30d', (select count(*) from public.ibnm_ministerios_atividades where data >= current_date - 29 and status <> 'cancelado')
 );
$$;

revoke all on function public.ibnm_secretaria_indicadores() from public,anon;
grant execute on function public.ibnm_secretaria_indicadores() to authenticated;

commit;

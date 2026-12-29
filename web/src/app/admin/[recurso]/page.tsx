'use client';
import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { recursoPorChave } from '@/lib/admin-recursos';
import { Crud } from '@/components/admin/Crud';
import { Cabecalho, Vazio } from '@/components/ui';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { usePodeRecurso } from '@/components/admin/permissao';

type Opcao = { id: string; nome: string; codigo?: string };

export default function PaginaRecurso() {
  const { recurso } = useParams<{ recurso: string }>();
  const base = recursoPorChave(recurso);
  const podeRecurso = usePodeRecurso();
  const chave = base?.chave || '';

  const { dados: playlists } = useDados<Opcao[]>(chave === 'radio-grade' ? 'adm.playlists-op' : null,
    async () => (await supabase().from('ibnm_radio_playlists').select('id,nome').order('nome')).data || []);
  const { dados: turmas } = useDados<Opcao[]>(['infantil-criancas','infantil-frequencia'].includes(chave) ? 'adm.infantil.turmas-op' : null,
    async () => (await supabase().from('ibnm_infantil_turmas').select('id,nome').eq('ativa', true).order('nome')).data || []);
  const { dados: criancas } = useDados<Opcao[]>(['infantil-frequencia','infantil-autorizacoes'].includes(chave) ? 'adm.infantil.criancas-op' : null,
    async () => (await supabase().from('ibnm_infantil_criancas').select('id,nome').eq('ativo', true).order('nome')).data || []);
  const { dados: bens } = useDados<Opcao[]>(chave === 'patrimonio-movimentacoes' ? 'adm.patrimonio.bens-op' : null,
    async () => (await supabase().from('ibnm_patrimonio_bens').select('id,nome,codigo').eq('ativo', true).order('nome')).data || []);
  const { dados: projetos } = useDados<Opcao[]>(chave === 'social-atendimentos' ? 'adm.social.projetos-op' : null,
    async () => (await supabase().from('ibnm_social_projetos').select('id,titulo').order('titulo')).data?.map((p) => ({ id: p.id, nome: p.titulo })) || []);

  const { dados: assembleias } = useDados<Opcao[]>(['atas','presencas-assembleia','deliberacoes-assembleia'].includes(chave) ? 'adm.secretaria.assembleias-op' : null,
    async () => (await supabase().from('ibnm_secretaria_assembleias').select('id,titulo').order('data', { ascending: false })).data || []);
  const { dados: familias } = useDados<Opcao[]>(chave === 'familia-membros' ? 'adm.secretaria.familias-op' : null,
    async () => (await supabase().from('ibnm_secretaria_familias').select('id,nome').eq('ativa', true).order('nome')).data || []);
  const { dados: revistas } = useDados<Opcao[]>(chave === 'revistas-movimentacoes' ? 'adm.ebd.revistas-op' : null,
    async () => (await supabase().from('ibnm_ebd_revistas').select('id,titulo').eq('ativa', true).order('titulo')).data?.map((x) => ({ id: x.id, nome: x.titulo })) || []);

  const { dados: assembleias } = useDados<Opcao[]>(['atas','presencas-assembleia','deliberacoes-assembleia'].includes(chave) ? 'adm.secretaria.assembleias-op' : null,
    async () => (await supabase().from('ibnm_secretaria_assembleias').select('id,titulo').order('data', { ascending: false })).data || []);
  const { dados: familias } = useDados<Opcao[]>(chave === 'familia-membros' ? 'adm.secretaria.familias-op' : null,
    async () => (await supabase().from('ibnm_secretaria_familias').select('id,nome').eq('ativa', true).order('nome')).data || []);
  const { dados: revistas } = useDados<Opcao[]>(chave === 'revistas-movimentacoes' ? 'adm.ebd.revistas-op' : null,
    async () => (await supabase().from('ibnm_ebd_revistas').select('id,titulo').eq('ativa', true).order('titulo')).data?.map((x) => ({ id: x.id, nome: x.titulo })) || []);

  const R = useMemo(() => {
    if (!base) return null;
    const opcoes: Record<string, { v: string; t: string }[]> = {
      playlist_id: (playlists || []).map((p) => ({ v: p.id, t: p.nome })),
      turma_id: [{ v: '', t: 'Sem turma vinculada' }, ...(turmas || []).map((p) => ({ v: p.id, t: p.nome }))],
      crianca_id: (criancas || []).map((p) => ({ v: p.id, t: p.nome })),
      bem_id: (bens || []).map((p) => ({ v: p.id, t: `${p.codigo || ''} · ${p.nome}` })),
      projeto_id: [{ v: '', t: 'Sem projeto' }, ...(projetos || []).map((p) => ({ v: p.id, t: p.nome }))],
      assembleia_id: (assembleias || []).map((p) => ({ v: p.id, t: p.nome })),
      familia_id: (familias || []).map((p) => ({ v: p.id, t: p.nome })),
      revista_id: (revistas || []).map((p) => ({ v: p.id, t: p.nome })),
      assembleia_id: (assembleias || []).map((p) => ({ v: p.id, t: p.nome })),
      familia_id: (familias || []).map((p) => ({ v: p.id, t: p.nome })),
      revista_id: (revistas || []).map((p) => ({ v: p.id, t: p.nome })),
    };
    const campos = base.campos.map((c) => opcoes[c.k] ? { ...c, op: opcoes[c.k] } : c);
    return { ...base, campos };
  }, [base, playlists, turmas, criancas, bens, projetos, assembleias, familias, revistas]);

  if (!R) return <Vazio icone="🤔" titulo="Área não encontrada" />;
  if (!podeRecurso(R.chave, R.secao)) return <Vazio icone="🔒" titulo="Sem permissão" texto="Você não administra esta área." />;
  return <div><Cabecalho titulo={`${R.icone} ${R.plural || R.titulo + 's'}`} sub={R.descricao} voltar={false} /><Crud key={R.chave} recurso={R} /></div>;
}

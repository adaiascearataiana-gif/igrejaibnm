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

  const R = useMemo(() => {
    if (!base) return null;
    const opcoes: Record<string, { v: string; t: string }[]> = {
      playlist_id: (playlists || []).map((p) => ({ v: p.id, t: p.nome })),
      turma_id: [{ v: '', t: 'Sem turma vinculada' }, ...(turmas || []).map((p) => ({ v: p.id, t: p.nome }))],
      crianca_id: (criancas || []).map((p) => ({ v: p.id, t: p.nome })),
      bem_id: (bens || []).map((p) => ({ v: p.id, t: `${p.codigo || ''} · ${p.nome}` })),
      projeto_id: [{ v: '', t: 'Sem projeto' }, ...(projetos || []).map((p) => ({ v: p.id, t: p.nome }))],
    };
    const campos = base.campos.map((c) => opcoes[c.k] ? { ...c, op: opcoes[c.k] } : c);
    if (base.chave === 'radio-grade' && !campos.some((c) => c.k === 'playlist_id' && c.op?.length)) return { ...base, campos };
    return { ...base, campos };
  }, [base, playlists, turmas, criancas, bens, projetos]);

  if (!R) return <Vazio icone="🤔" titulo="Área não encontrada" />;
  if (!podeRecurso(R.chave, R.secao)) return <Vazio icone="🔒" titulo="Sem permissão" texto="Você não administra esta área." />;
  return <div><Cabecalho titulo={`${R.icone} ${R.plural || R.titulo + 's'}`} sub={R.descricao} voltar={false} /><Crud key={R.chave} recurso={R} /></div>;
}

'use client';
import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { recursoPorChave } from '@/lib/admin-recursos';
import { Crud } from '@/components/admin/Crud';
import { Cabecalho, Vazio } from '@/components/ui';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { usePodeRecurso } from '@/components/admin/permissao';

export default function PaginaRecurso() {
  const { recurso } = useParams<{ recurso: string }>(); const base = recursoPorChave(recurso); const podeRecurso = usePodeRecurso();
  const { dados: playlists } = useDados(base?.chave === 'radio-grade' ? 'adm.playlists-op' : null, async () => (await supabase().from('ibnm_radio_playlists').select('id,nome').order('nome')).data || []);
  const R = useMemo(() => {
    if (!base) return null;
    if (base.chave === 'radio-grade') return { ...base, campos: base.campos.map((c) => (c.k === 'playlist_id' ? { ...c, op: (playlists || []).map((p) => ({ v: p.id as string, t: p.nome as string })), padrao: playlists?.[0]?.id } : c)) };
    return base;
  }, [base, playlists]);
  if (!R) return <Vazio icone="🤔" titulo="Área não encontrada" />;
  if (!podeRecurso(R.chave, R.secao)) return <Vazio icone="🔒" titulo="Sem permissão" texto="Você não administra esta área." />;
  return (<div><Cabecalho titulo={`${R.icone} ${R.plural || R.titulo + 's'}`} sub={R.descricao} voltar={false} /><Crud key={R.chave} recurso={R} /></div>);
}

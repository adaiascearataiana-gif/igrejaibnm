'use client';
import { useParams } from 'next/navigation';
import { Trash2, Crown, Shield } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import { Cabecalho, Esqueleto, Avatar } from '@/components/ui';

type M = { grupo_id: string; user_id: string; nome: string; papel: string; criado_em: string; perfil?: { foto_url: string | null; telefone: string } | null };
export default function PaginaGrupoAdm() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast();
  const { dados, carregando, recarregar } = useDados(`adm.grupo.${id}`, async () => {
    const sb = supabase(); const [g, m] = await Promise.all([sb.from('ibnm_grupos').select('*').eq('id', id).maybeSingle(), sb.from('ibnm_grupo_membros').select('*').eq('grupo_id', id).order('criado_em')]);
    const ids = (m.data || []).map((x) => x.user_id); const perfis = ids.length ? (await sb.from('ibnm_perfis').select('id,foto_url,telefone').in('id', ids)).data || [] : [];
    return { grupo: g.data, membros: (m.data || []).map((x) => ({ ...x, perfil: perfis.find((p) => p.id === x.user_id) || null })) as M[] };
  });
  const papel = async (m: M, p: string) => { const { error } = await supabase().from('ibnm_grupo_membros').update({ papel: p }).eq('grupo_id', id).eq('user_id', m.user_id); if (error) toast(mensagemErro(error), 'erro'); else recarregar(); };
  const remover = async (m: M) => { if (!confirm(`Remover ${m.nome} do grupo?`)) return; const { error } = await supabase().from('ibnm_grupo_membros').delete().eq('grupo_id', id).eq('user_id', m.user_id); if (error) toast(mensagemErro(error), 'erro'); else recarregar(); };
  if (carregando && !dados) return <Esqueleto n={4} altura={56} />;
  if (!dados?.grupo) return <p className="suave">Grupo não encontrado.</p>;
  const tels = dados.membros.map((m) => m.perfil?.telefone).filter(Boolean);
  return (
    <div>
      <Cabecalho titulo={`${dados.grupo.icone || '👥'} ${dados.grupo.nome}`} sub={`${dados.membros.length} participantes · líder: ${dados.grupo.lider_nome || '—'}`} voltar={false} />
      {tels.length > 0 && <button className="btn btn-sec btn-sm mb-3" onClick={() => { navigator.clipboard.writeText(tels.join(', ')); toast('Telefones copiados!'); }}>Copiar {tels.length} telefone(s)</button>}
      {!dados.membros.length ? <p className="suave text-sm text-center py-8">Ninguém entrou ainda.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{dados.membros.map((m) => (
        <div key={m.user_id} className="flex items-center gap-3 px-4 py-3"><Avatar nome={m.nome} foto={m.perfil?.foto_url || undefined} tamanho={36} /><div className="flex-1 min-w-0"><b className="font-semibold text-sm block truncate">{m.nome}</b><small className="suave text-xs">{m.papel} · entrou {tempoRelativo(m.criado_em)}</small></div>
          {m.papel !== 'lider' ? <button className="btn btn-icone btn-fantasma" title="Tornar líder" onClick={() => papel(m, 'lider')}><Crown size={15} /></button> : <button className="btn btn-icone btn-fantasma text-acento" title="Voltar a membro" onClick={() => papel(m, 'membro')}><Crown size={15} /></button>}
          {m.papel === 'membro' && <button className="btn btn-icone btn-fantasma" title="Tornar auxiliar" onClick={() => papel(m, 'auxiliar')}><Shield size={15} /></button>}
          <button className="btn btn-icone btn-fantasma text-perigo" onClick={() => remover(m)} aria-label="Remover"><Trash2 size={14} /></button></div>))}</div>}
    </div>
  );
}

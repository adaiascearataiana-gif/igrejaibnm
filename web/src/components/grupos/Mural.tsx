'use client';
/* Mural do grupo: recados entre os participantes (RLS: só quem está no grupo lê/escreve). */
import { useState } from 'react';
import { Pin, Send, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import type { GrupoPost } from '@/lib/tipos';
import { Avatar, Esqueleto } from '@/components/ui';

export function MuralGrupo({ grupoId, souLider }: { grupoId: string; souLider: boolean }) {
  const { perfil, ehAdm } = useAuth(); const { toast } = useToast();
  const [texto, setTexto] = useState(''); const [ocupado, setOcupado] = useState(false);
  const { dados, recarregar } = useDados<GrupoPost[]>(`grupo.${grupoId}.mural`, async () => { const { data, error } = await supabase().from('ibnm_grupo_posts').select('*').eq('grupo_id', grupoId).order('fixado', { ascending: false }).order('criado_em', { ascending: false }).limit(60); if (error) throw error; return (data || []) as GrupoPost[]; });
  const enviar = async () => {
    if (texto.trim().length < 2 || !perfil) return;
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_grupo_posts').insert({ grupo_id: grupoId, nome: perfil.nome, texto: texto.trim() }); if (error) throw error; setTexto(''); recarregar(); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const apagar = async (id: string) => { if (!confirm('Apagar este recado?')) return; await supabase().from('ibnm_grupo_posts').delete().eq('id', id); recarregar(); };
  const fixar = async (p: GrupoPost) => { await supabase().from('ibnm_grupo_posts').update({ fixado: !p.fixado }).eq('id', p.id); recarregar(); };
  const podeGerir = souLider || ehAdm;
  return (
    <section className="mt-7">
      <p className="rotulo mb-2">Mural do grupo</p>
      <div className="cartao p-3 flex gap-2 items-end">
        <textarea className="entrada flex-1 !min-h-0" rows={2} placeholder="Deixe um recado para o grupo…" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="btn btn-prim btn-icone" disabled={ocupado || texto.trim().length < 2} onClick={enviar} aria-label="Enviar"><Send size={18} /></button>
      </div>
      {!dados ? <Esqueleto n={2} altura={70} /> : !dados.length ? <p className="suave text-sm text-center mt-4">Nenhum recado ainda. Seja o primeiro! 👋</p> : (
        <div className="space-y-2 mt-3">
          {dados.map((p) => <div key={p.id} className={`cartao p-3 ${p.fixado ? 'border-l-4 border-l-acento' : ''}`}>
            <div className="flex items-center gap-2"><Avatar nome={p.nome} tamanho={28} /><b className="font-semibold text-sm flex-1 truncate">{p.nome}</b><small className="suave text-xs">{tempoRelativo(p.criado_em)}</small>
              {podeGerir && <button className="btn btn-fantasma btn-icone btn-xs" onClick={() => fixar(p)} aria-label="Fixar"><Pin size={14} className={p.fixado ? 'text-acento' : ''} /></button>}
              {(podeGerir || p.user_id === perfil?.id) && <button className="btn btn-fantasma btn-icone btn-xs" onClick={() => apagar(p.id)} aria-label="Apagar"><Trash2 size={14} /></button>}
            </div>
            <p className="text-[15px] mt-2 whitespace-pre-wrap">{p.texto}</p>
          </div>)}
        </div>
      )}
    </section>
  );
}

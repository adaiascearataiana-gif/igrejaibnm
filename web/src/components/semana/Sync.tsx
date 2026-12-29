'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cloud, Bell } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { mensagemErro } from '@/lib/supabase';
import { erroSync, eventoErroSync, sincronizar, apagarSync, ativarSync, desativarSync, definirLembretes, estadoSync, eventoSync, resolverSync } from '@/lib/sincronizacao-espaco';

export function Sync() {
  const { sessao, pronto } = useAuth();
  const { toast } = useToast();
  const id = sessao?.user.id || null;
  const [estado, setEstado] = useState<ReturnType<typeof estadoSync>>(null);
  const [falha, setFalha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const atualizar = () => { setEstado(estadoSync(id)); setFalha(erroSync(id)); };
    atualizar();
    window.addEventListener(eventoSync, atualizar);
    window.addEventListener(eventoErroSync, atualizar);
    return () => { window.removeEventListener(eventoSync, atualizar); window.removeEventListener(eventoErroSync, atualizar); };
  }, [id]);
  async function executar(fn: () => Promise<void> | void, msg: string) {
    setOcupado(true);
    try { await fn(); toast(msg); setEstado(estadoSync(id)); }
    catch (e) { toast(mensagemErro(e), 'erro'); }
    finally { setOcupado(false); }
  }
  return <section className="cartao p-4 mt-5 space-y-3">
    <div className="flex items-center gap-2"><Cloud size={20} className="text-acento" /><h2 className="titulo text-lg">Seus aparelhos</h2></div>
    {!pronto ? <p className="suave text-sm">Carregando conta…</p> : !id ? <>
      <p className="suave text-sm">Entre para sincronizar seus atalhos, eventos e práticas entre aparelhos.</p>
      <Link href="/entrar" className="btn btn-sec btn-sm">Entrar na conta</Link>
    </> : !estado ? <>
      <p className="suave text-sm">A sincronização é opcional. Se já houver uma versão na conta, ela será carregada neste aparelho.</p>
      <button disabled={ocupado} className="btn btn-prim btn-sm" onClick={() => executar(() => ativarSync(id), 'Sincronização ativada.')}>Ativar sincronização</button>
    </> : <>
      {estado.conflito ? <div className="space-y-2"><p>Há alterações diferentes em dois aparelhos. Escolha qual versão manter.</p>
        <div className="flex flex-wrap gap-2">
          <button disabled={ocupado} className="btn btn-sec btn-sm" onClick={() => executar(() => resolverSync(id, false), 'Versão da conta carregada.')}>Usar versão da conta</button>
          <button disabled={ocupado} className="btn btn-sec btn-sm" onClick={() => executar(() => resolverSync(id, true), 'Versão deste aparelho salva.')}>Manter deste aparelho</button>
        </div></div> : <p className="suave text-sm">Sincronização ativa. Alterações são enviadas quando houver conexão.</p>}
      {falha && <div><p role="status" className="suave text-sm">{falha}</p>
        <button className="btn btn-sec btn-sm mt-2" disabled={ocupado} onClick={()=>executar(()=>sincronizar(id),'Sincronização verificada.')}>Tentar novamente</button></div>}
      <label className="flex items-center gap-2 text-sm"><Bell size={17} /><input type="checkbox" disabled={ocupado} checked={estado.lembretes} onChange={(e) => executar(() => definirLembretes(id, e.target.checked), 'Preferência atualizada.')} /> Lembrar eventos salvos na caixa do app</label>
      <button disabled={ocupado} className="btn btn-fantasma btn-sm" onClick={() => {
        if (!window.confirm('Desativar neste aparelho? Alterações ainda não sincronizadas serão descartadas.')) return;
        executar(async () => {
        if (estado.lembretes) await definirLembretes(id, false);
        desativarSync(id);
      }, 'Sincronização desativada neste aparelho. A cópia da conta foi mantida.');
      }}>Desativar neste aparelho</button>
      <button disabled={ocupado} className="btn btn-fantasma btn-sm text-perigo" onClick={() => {
        if (window.confirm('Apagar a cópia da conta e deste aparelho? Esta ação não pode ser desfeita.')) executar(() => apagarSync(id), 'Cópia da conta apagada.');
      }}>Apagar cópia da conta</button>
    </>}
  </section>;
}

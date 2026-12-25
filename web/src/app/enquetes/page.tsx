'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { hojeISO, dataLonga } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

type Enq = { id: string; pergunta: string; opcoes: string[]; ativa: boolean; encerra_em: string | null; meu: number | null; resultado: Record<number, number>; total: number };
export default function PaginaEnquetes() {
  const { logado, perfil } = useAuth(); const { toast } = useToast(); const router = useRouter(); const [votando, setVotando] = useState<string | null>(null);
  const { dados, carregando, recarregar } = useDados<Enq[]>(`enquetes.${perfil?.id || 'anon'}`, async () => {
    const sb = supabase(); const { data, error } = await sb.from('ibnm_enquetes').select('*').eq('ativa', true).or(`encerra_em.is.null,encerra_em.gte.${hojeISO()}`).order('criado_em', { ascending: false }); if (error) throw error;
    const ids = (data || []).map((e) => e.id); if (!ids.length) return [];
    const meus = logado ? (await sb.from('ibnm_enquete_votos').select('enquete_id,opcao').in('enquete_id', ids)).data || [] : [];
    const res = await Promise.all(ids.map((id) => sb.rpc('ibnm_enquete_resultado', { p_enquete: id }).then((r) => r.data || [])));
    return (data || []).map((e, i) => { const r: Record<number, number> = {}; let total = 0; (res[i] as { opcao: number; votos: number }[]).forEach((x) => { r[x.opcao] = Number(x.votos); total += Number(x.votos); }); return { ...e, opcoes: Array.isArray(e.opcoes) ? e.opcoes : [], meu: meus.find((m) => m.enquete_id === e.id)?.opcao ?? null, resultado: r, total }; });
  }, [logado]);
  const votar = async (e: Enq, i: number) => {
    if (!logado) { router.push('/entrar?voltar=/enquetes'); return; }
    setVotando(e.id);
    try { const { error } = await supabase().from('ibnm_enquete_votos').upsert({ enquete_id: e.id, user_id: perfil!.id, opcao: i }); if (error) throw error; toast('Voto registrado!'); recarregar(); }
    catch (err) { toast(mensagemErro(err), 'erro'); } finally { setVotando(null); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Enquetes" sub="Sua opinião ajuda a igreja a decidir" />
      {carregando && !dados ? <Esqueleto n={2} altura={180} /> : !dados?.length ? <Vazio icone="📊" titulo="Nenhuma enquete aberta" /> : (
        <div className="space-y-4">{dados.map((e) => (
          <div key={e.id} className="cartao p-5">
            <h3 className="titulo text-xl">{e.pergunta}</h3>
            {e.encerra_em && <small className="suave text-xs">Até {dataLonga(e.encerra_em)}</small>}
            <div className="space-y-2 mt-4">{e.opcoes.map((op, i) => { const n = e.resultado[i] || 0; const pct = e.total ? Math.round((n / e.total) * 100) : 0; const votei = e.meu === i; return (
              <button key={i} disabled={votando === e.id} onClick={() => votar(e, i)} className={`relative w-full text-left rounded-2xl overflow-hidden border px-4 py-3 ${votei ? 'border-acento' : 'border-borda'}`}>
                {e.meu !== null && <span className="absolute inset-y-0 left-0 bg-acento-suave" style={{ width: pct + '%' }} />}
                <span className="relative flex items-center justify-between gap-2"><span className="font-semibold text-sm flex items-center gap-2">{votei && <Check size={16} className="text-acento" />}{op}</span>{e.meu !== null && <span className="text-xs suave">{pct}% · {n}</span>}</span>
              </button>); })}</div>
            <p className="suave text-xs mt-3">{e.total} voto{e.total === 1 ? '' : 's'}{e.meu !== null ? ' · você já votou (toque para mudar)' : logado ? ' · toque numa opção para votar' : ' · entre para votar'}</p>
          </div>
        ))}</div>
      )}
    </div>
  );
}

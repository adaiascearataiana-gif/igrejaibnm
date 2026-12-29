'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Cabecalho, Vazio } from '@/components/ui';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { usePodeRecurso } from '@/components/admin/permissao';

type Ata = {
  id: string; numero: number; ano: number; titulo: string; texto: string;
  status: string; aprovada_em: string | null;
  ibnm_secretaria_assembleias?: { titulo?: string; data?: string; local?: string; presidente?: string; secretario?: string } | null;
};
const dataBR = (valor?: string | null) => valor ? new Date(`${valor.slice(0,10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';

export default function ImprimirAta() {
  const { id } = useParams<{ id: string }>();
  const pode = usePodeRecurso();
  const autorizado = pode('atas', 'secretaria');
  const { dados, carregando, erro } = useDados<Ata>(autorizado && id ? `adm.print.ata.${id}` : null, async () => {
    const { data, error } = await supabase().from('ibnm_secretaria_atas')
      .select('id,numero,ano,titulo,texto,status,aprovada_em,ibnm_secretaria_assembleias(titulo,data,local,presidente,secretario)')
      .eq('id', id).single();
    if (error) throw error;
    return data as unknown as Ata;
  });

  useEffect(() => {
    if (dados?.status === 'aprovada') {
      const timer = window.setTimeout(() => window.print(), 650);
      return () => window.clearTimeout(timer);
    }
  }, [dados]);

  if (!autorizado) return <Vazio icone="🔒" titulo="Sem permissão" texto="O ADM principal precisa liberar Atas e assembleias para sua conta." />;
  if (carregando) return <div className="p-5">Carregando ata…</div>;
  if (erro || !dados) return <Vazio icone="📜" titulo="Ata indisponível" texto={erro || 'Registro não encontrado ou sem acesso.'} />;
  const assembleia = dados.ibnm_secretaria_assembleias;
  return <main className="max-w-3xl mx-auto p-4 sm:p-8">
    <div className="nao-imprimir flex items-center justify-between gap-3 mb-5">
      <Cabecalho titulo="Prévia da ata" sub="Use Imprimir para salvar uma cópia em PDF." voltar={false} />
      <button className="btn btn-prim" onClick={() => window.print()}>Imprimir / Salvar PDF</button>
    </div>
    <article className="ata-print bg-white text-slate-900 p-8 sm:p-12 border border-slate-200 shadow-sm min-h-[850px]">
      <header className="text-center border-b-2 border-slate-800 pb-5 mb-8">
        <p className="text-xs tracking-[0.22em] font-semibold text-slate-600">IBNM · CAUCAIA / CE</p>
        <h1 className="text-2xl font-bold mt-2">IGREJA BATISTA EM NOVA METRÓPOLE</h1>
        <p className="text-sm mt-1 text-slate-600">Livro oficial de atas</p>
      </header>
      <div className="flex justify-between items-start gap-4 text-sm mb-8">
        <b>Ata nº {String(dados.numero).padStart(4,'0')}/{dados.ano}</b>
        <span className={dados.status === 'aprovada' ? 'font-bold text-green-700' : 'font-bold text-amber-700'}>{dados.status === 'aprovada' ? 'ATA APROVADA' : dados.status === 'revisao' ? 'EM REVISÃO' : 'RASCUNHO'}</span>
      </div>
      <h2 className="text-center text-xl font-bold uppercase tracking-wide mb-6">{dados.titulo}</h2>
      <div className="text-sm text-slate-600 mb-8 space-y-1">
        <p>Assembleia: {assembleia?.titulo || '—'}</p>
        <p>Data: {dataBR(assembleia?.data)} · Local: {assembleia?.local || '—'}</p>
        <p>Presidente: {assembleia?.presidente || '—'} · Secretário(a): {assembleia?.secretario || '—'}</p>
      </div>
      <div className="whitespace-pre-wrap text-base leading-8 min-h-[420px]">{dados.texto}</div>
      {dados.status === 'aprovada' && <p className="text-sm mt-8">Aprovada em {dataBR(dados.aprovada_em)}.</p>}
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-slate-700 pt-2">Presidente da assembleia</div>
        <div className="border-t border-slate-700 pt-2">Secretário(a)</div>
      </div>
      <footer className="mt-16 pt-4 border-t border-slate-300 text-center text-xs text-slate-500">
        Registro administrativo IBNM · Ata nº {dados.numero}/{dados.ano}
      </footer>
    </article>
    <style jsx global>{`
      @page { size: A4; margin: 16mm; }
      @media print {
        body { background: #fff !important; }
        .nao-imprimir { display: none !important; }
        .ata-print { border: 0 !important; box-shadow: none !important; min-height: 0 !important; padding: 0 !important; }
      }
    `}</style>
  </main>;
}

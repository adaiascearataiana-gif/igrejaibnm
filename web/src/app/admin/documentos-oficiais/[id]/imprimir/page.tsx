'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Cabecalho, Vazio } from '@/components/ui';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { usePodeRecurso } from '@/components/admin/permissao';

type Documento = {
  id: string; numero: number; tipo: string; destinatario: string;
  emitido_em: string; validade: string | null; conteudo: string;
  status: string; motivo_cancelamento: string;
};

const dataBR = (valor?: string | null) => valor ? new Date(`${valor.slice(0,10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';

export default function ImprimirDocumentoOficial() {
  const { id } = useParams<{ id: string }>();
  const pode = usePodeRecurso();
  const autorizado = pode('documentos-oficiais', 'secretaria');
  const { dados, carregando, erro } = useDados<Documento>(autorizado && id ? `adm.print.documento.${id}` : null, async () => {
    const { data, error } = await supabase().from('ibnm_secretaria_documentos_emitidos')
      .select('id,numero,tipo,destinatario,emitido_em,validade,conteudo,status,motivo_cancelamento')
      .eq('id', id).single();
    if (error) throw error;
    return data as Documento;
  });

  useEffect(() => {
    if (dados && dados.status === 'emitido') {
      const timer = window.setTimeout(() => window.print(), 650);
      return () => window.clearTimeout(timer);
    }
  }, [dados]);

  if (!autorizado) return <Vazio icone="🔒" titulo="Sem permissão" texto="O ADM principal precisa liberar Documentos oficiais para sua conta." />;
  if (carregando) return <div className="p-5">Carregando documento…</div>;
  if (erro || !dados) return <Vazio icone="📄" titulo="Documento indisponível" texto={erro || 'Registro não encontrado ou sem acesso.'} />;
  return <main className="max-w-3xl mx-auto p-4 sm:p-8">
    <div className="nao-imprimir flex items-center justify-between gap-3 mb-5">
      <Cabecalho titulo="Prévia do documento" sub="Use Imprimir para salvar uma cópia em PDF." voltar={false} />
      <button className="btn btn-prim" onClick={() => window.print()}>Imprimir / Salvar PDF</button>
    </div>
    <article className="documento-oficial-print bg-white text-slate-900 p-8 sm:p-12 border border-slate-200 shadow-sm min-h-[850px]">
      <header className="text-center border-b-2 border-slate-800 pb-5 mb-8">
        <p className="text-xs tracking-[0.22em] font-semibold text-slate-600">IBNM · CAUCAIA / CE</p>
        <h1 className="text-2xl font-bold mt-2">IGREJA BATISTA EM NOVA METRÓPOLE</h1>
        <p className="text-sm mt-1 text-slate-600">Secretaria — Documento oficial</p>
      </header>
      <div className="flex justify-between items-start gap-4 text-sm mb-8">
        <b>Documento nº {String(dados.numero).padStart(4,'0')}</b>
        <span>Emitido em {dataBR(dados.emitido_em)}</span>
      </div>
      {dados.status === 'cancelado' && <div className="border-2 border-red-700 text-red-700 font-bold text-center tracking-[0.2em] py-3 mb-6">DOCUMENTO CANCELADO · {dados.motivo_cancelamento}</div>}
      <h2 className="text-center text-xl font-bold uppercase tracking-wide mb-8">{dados.tipo}</h2>
      <p className="text-base leading-8 mb-5">Destinatário: <b>{dados.destinatario}</b></p>
      <div className="whitespace-pre-wrap text-base leading-8 min-h-[360px]">{dados.conteudo}</div>
      {dados.validade && <p className="text-sm mt-6">Validade: {dataBR(dados.validade)}</p>}
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-slate-700 pt-2">Secretaria IBNM</div>
        <div className="border-t border-slate-700 pt-2">Responsável autorizado</div>
      </div>
      <footer className="mt-16 pt-4 border-t border-slate-300 text-center text-xs text-slate-500">
        Documento registrado no sistema administrativo da IBNM · Número {dados.numero}
      </footer>
    </article>
    <style jsx global>{`
      @page { size: A4; margin: 16mm; }
      @media print {
        body { background: #fff !important; }
        .nao-imprimir { display: none !important; }
        .documento-oficial-print { border: 0 !important; box-shadow: none !important; min-height: 0 !important; padding: 0 !important; }
      }
    `}</style>
  </main>;
}

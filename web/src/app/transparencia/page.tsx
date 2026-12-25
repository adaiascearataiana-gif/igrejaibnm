'use client';
import { FileText } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dinheiro, MESES } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type T = { id: string; mes: string; entradas: number; saidas: number; descricao: string; arquivo: string };
function Conteudo() {
  const { dados, carregando } = useDados<T[]>('transparencia', async () => { const { data, error } = await supabase().from('ibnm_transparencia').select('*').eq('publicado', true).order('mes', { ascending: false }).limit(24); if (error) throw error; return data as T[]; });
  const max = Math.max(1, ...(dados || []).map((t) => Math.max(Number(t.entradas), Number(t.saidas))));
  const nomeMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Transparência" sub="Prestação de contas mensal" />
      {carregando && !dados ? <Esqueleto n={4} /> : !dados?.length ? <Vazio icone="📊" titulo="Nenhum relatório publicado" /> : (<>
        <div className="cartao p-5"><p className="rotulo mb-3">Últimos meses</p><div className="flex items-end gap-2 h-32">{dados.slice(0, 6).reverse().map((t) => <div key={t.id} className="flex-1 flex flex-col items-center gap-1"><div className="w-full flex items-end gap-0.5 h-24"><span className="flex-1 bg-acento rounded-t" style={{ height: (Number(t.entradas) / max) * 100 + '%' }} /><span className="flex-1 bg-perigo/60 rounded-t" style={{ height: (Number(t.saidas) / max) * 100 + '%' }} /></div><small className="text-[10px] suave">{MESES[Number(t.mes.slice(5, 7)) - 1].slice(0, 3)}</small></div>)}</div><div className="flex gap-4 text-xs mt-2 suave"><span><i className="inline-block w-2.5 h-2.5 bg-acento rounded-sm mr-1" />Entradas</span><span><i className="inline-block w-2.5 h-2.5 bg-perigo/60 rounded-sm mr-1" />Saídas</span></div></div>
        <div className="space-y-3 mt-4">{dados.map((t) => { const saldo = Number(t.entradas) - Number(t.saidas); return (
          <div key={t.id} className="cartao p-4"><div className="flex items-center justify-between"><b className="titulo text-lg">{nomeMes(t.mes)}</b><span className={`chip ${saldo >= 0 ? '' : 'bg-perigo/15 text-perigo'}`}>{saldo >= 0 ? '+' : ''}{dinheiro(saldo)}</span></div>
            <div className="grid grid-cols-2 gap-2 mt-3 text-sm"><div className="rounded-xl bg-acento-suave p-3"><small className="suave text-xs">Entradas</small><b className="block font-marca">{dinheiro(t.entradas)}</b></div><div className="rounded-xl bg-perigo/10 p-3"><small className="suave text-xs">Saídas</small><b className="block font-marca">{dinheiro(t.saidas)}</b></div></div>
            {t.descricao && <p className="suave text-sm mt-3 whitespace-pre-wrap">{t.descricao}</p>}
            {t.arquivo && <a className="btn btn-sec btn-sm mt-3" href={t.arquivo} target="_blank" rel="noopener"><FileText size={16} />Ver relatório completo</a>}</div>); })}</div>
      </>)}
    </div>
  );
}
export default function PaginaTransparencia() { return <RequerLogin titulo="Transparência"><Conteudo /></RequerLogin>; }

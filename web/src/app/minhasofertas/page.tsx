'use client';
import Link from 'next/link';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dinheiro, dataLonga, MESES } from '@/lib/datas';
import type { Oferta } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

function Conteudo() {
  const { perfil } = useAuth();
  const { dados, carregando } = useDados<Oferta[]>('minhas-ofertas', async () => { const { data, error } = await supabase().from('ibnm_ofertas').select('*').eq('user_id', perfil!.id).order('criado_em', { ascending: false }).limit(200); if (error) throw error; return data as Oferta[]; });
  const ano = new Date().getFullYear();
  const totalAno = (dados || []).filter((o) => o.status === 'confirmado' && o.criado_em.startsWith(String(ano))).reduce((s, o) => s + Number(o.valor), 0);
  const porMes = (dados || []).reduce<Record<string, Oferta[]>>((acc, o) => { const k = o.criado_em.slice(0, 7); (acc[k] ||= []).push(o); return acc; }, {});
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Minhas ofertas" sub="Seu histórico de fidelidade" />
      <div className="grad rounded-[22px] p-5"><p className="text-xs font-semibold opacity-80">Confirmado em {ano}</p><b className="display text-3xl">{dinheiro(totalAno)}</b></div>
      {carregando && !dados ? <Esqueleto n={3} className="mt-4" /> : !dados?.length ? <Vazio icone="💝" titulo="Nenhuma oferta registrada" texto="Quando você registrar uma oferta na tela Ofertar, ela aparece aqui." acao={<Link href="/ofertar" className="btn btn-sec btn-sm">Ofertar</Link>} /> : Object.entries(porMes).map(([mes, lista]) => (
        <section key={mes} className="mt-5"><p className="rotulo mb-2 pl-1">{MESES[Number(mes.slice(5)) - 1]} {mes.slice(0, 4)}</p><div className="cartao overflow-hidden divide-y divide-borda">{lista.map((o) => <div key={o.id} className="flex items-center gap-3 px-4 py-3"><div className="flex-1 min-w-0"><b className="font-semibold block">{o.tipo}</b><small className="suave text-xs">{dataLonga(o.criado_em.slice(0, 10))}</small></div><div className="text-right"><b className="font-marca font-semibold">{dinheiro(o.valor)}</b><small className={`block text-[11px] ${o.status === 'confirmado' ? 'text-acento' : 'suave'}`}>{o.status === 'confirmado' ? '✓ confirmada' : o.status}</small></div></div>)}</div></section>
      ))}
    </div>
  );
}
export default function PaginaMinhasOfertas() { return <RequerLogin titulo="Minhas ofertas"><Conteudo /></RequerLogin>; }

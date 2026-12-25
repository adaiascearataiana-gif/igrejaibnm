'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import type { Notificacao } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

const paraRota = (link: string) => { const l = (link || '').replace(/^\.?\/?#\//, '/'); return l.startsWith('/') ? l : '/'; };
export default function PaginaNovidades() {
  const { dados, carregando } = useDados<Notificacao[]>('novidades', async () => { const { data, error } = await supabase().from('ibnm_notificacoes').select('*').order('criado_em', { ascending: false }).limit(50); if (error) throw error; return data as Notificacao[]; });
  useEffect(() => { localStorage.setItem('ibnm3.novidades.visto', new Date().toISOString()); }, []);
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Novidades" sub="O que a igreja enviou recentemente" />
      {carregando && !dados ? <Esqueleto n={4} altura={72} /> : !dados?.length ? <Vazio icone="🔔" titulo="Nada por aqui ainda" texto="Ative as notificações para não perder nenhum aviso." acao={<Link href="/notificacoes" className="btn btn-sec btn-sm">Notificações</Link>} /> : (
        <div className="cartao overflow-hidden divide-y divide-borda">{dados.map((n) => <Link key={n.id} href={paraRota(n.link)} className="flex gap-3 px-4 py-3"><span className="text-2xl">{n.icone || '🔔'}</span><div className="min-w-0 flex-1"><b className="block font-semibold text-[15px]">{n.titulo}</b><p className="suave text-sm linha-clamp-2">{n.corpo}</p><small className="suave text-xs">{tempoRelativo(n.criado_em)}</small></div></Link>)}</div>
      )}
    </div>
  );
}

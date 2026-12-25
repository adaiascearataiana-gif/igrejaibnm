'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dinheiro, dataLonga } from '@/lib/datas';
import type { Campanha } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio, Progresso } from '@/components/ui';

export default function PaginaCampanhas() {
  const { dados, carregando } = useDados<Campanha[]>('campanhas', async () => { const { data, error } = await supabase().from('ibnm_campanhas').select('*').order('ativa', { ascending: false }).order('criado_em', { ascending: false }); if (error) throw error; return data as Campanha[]; });
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Campanhas" sub="Juntos fazemos mais" />
      {carregando && !dados ? <Esqueleto n={3} altura={160} /> : !dados?.length ? <Vazio icone="🎯" titulo="Nenhuma campanha no momento" /> : (
        <div className="space-y-4">{dados.map((c) => { const pct = c.meta > 0 ? Math.round((c.arrecadado / c.meta) * 100) : 0; return (
          <Link key={c.id} href={`/campanhas/${c.id}`} className={`cartao block overflow-hidden ${!c.ativa ? 'opacity-60' : ''}`}>
            {c.imagem && <img src={c.imagem} alt="" className="w-full h-40 object-cover" />}
            <div className="p-5"><div className="flex items-center justify-between"><p className="rotulo">{c.ativa ? 'Em andamento' : 'Encerrada'}</p><span className="chip">{pct}%</span></div><h3 className="titulo text-[20px] mt-1">{c.titulo}</h3><Progresso valor={pct} className="mt-3" /><p className="suave text-sm mt-2">{dinheiro(c.arrecadado)} de {dinheiro(c.meta)}{c.fim && ` · até ${dataLonga(c.fim)}`}</p></div>
          </Link>); })}</div>
      )}
    </div>
  );
}

'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga, hojeISO } from '@/lib/datas';
import type { Devocional } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

export default function PaginaDevocionais() {
  const { dados, carregando } = useDados<Devocional[]>('devocionais', async () => {
    const { data, error } = await supabase().from('ibnm_devocionais').select('id,data,titulo,versiculo,referencia,autor,imagem').eq('publicado', true).lte('data', hojeISO()).order('data', { ascending: false }).limit(60);
    if (error) throw error; return data as Devocional[];
  });
  const hoje = dados?.[0];
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Devocional" sub="Uma palavra para cada dia" voltar={false} grande />
      {carregando && !dados ? <Esqueleto n={4} altura={100} /> : !dados?.length ? <Vazio icone="🌅" titulo="Ainda não há devocionais" texto="Em breve, uma palavra para cada dia." /> : (
        <>
          {hoje && (
            <Link href={`/devocional/${hoje.id}`} className="hero block rounded-[26px] p-6 relative overflow-hidden shadow-alta">
              {hoje.imagem && <img src={hoje.imagem} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40" />}
              <div className="relative">
                <p className="rotulo !text-[#7ff0dc]">{hoje.data === hojeISO() ? 'Hoje' : dataLonga(hoje.data)}</p>
                <h2 className="display text-[28px] mt-1">{hoje.titulo}</h2>
                <p className="texto-leitura !text-[17px] italic text-white/80 mt-3">“{hoje.versiculo}”</p>
                <p className="font-marca text-xs font-semibold tracking-wide mt-1 text-[#7ff0dc]">{hoje.referencia}</p>
              </div>
            </Link>
          )}
          <div className="mt-6 space-y-2">
            {dados.slice(1).map((d) => (
              <Link key={d.id} href={`/devocional/${d.id}`} className="cartao-plano flex items-center gap-4 p-4">
                <div className="w-12 text-center flex-none"><b className="display text-2xl block leading-none">{d.data.slice(8, 10)}</b><small className="suave text-[11px] uppercase">{dataLonga(d.data).split(' de ')[1]?.slice(0, 3)}</small></div>
                <div className="min-w-0"><b className="block font-semibold truncate">{d.titulo}</b><small className="suave text-xs truncate block">{d.referencia}</small></div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

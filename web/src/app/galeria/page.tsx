'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataCurta } from '@/lib/datas';
import type { Album } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

export default function PaginaGaleria() {
  const { dados, carregando } = useDados<Album[]>('albuns', async () => { const { data, error } = await supabase().from('ibnm_albuns').select('*').eq('publicado', true).order('data', { ascending: false }); if (error) throw error; return data as Album[]; });
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Galeria" sub="Momentos da nossa igreja" />
      {carregando && !dados ? <Esqueleto n={3} altura={160} /> : !dados?.length ? <Vazio icone="📸" titulo="Ainda sem fotos" texto="Os álbuns dos cultos e eventos aparecerão aqui." /> : (
        <div className="grid grid-cols-2 gap-3">
          {dados.map((a, i) => (
            <Link key={a.id} href={`/galeria/${a.id}`} className={`relative rounded-[20px] overflow-hidden bg-fundo-2 ${i === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-square'}`}>
              {a.capa ? <img src={a.capa} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad opacity-70" />}
              <span className="absolute inset-x-0 bottom-0 p-3 text-white" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,.75))' }}><b className="font-semibold block">{a.titulo}</b><small className="text-white/80 text-xs">{dataCurta(a.data)}</small></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

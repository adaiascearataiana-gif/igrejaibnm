'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Album, Foto } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto } from '@/components/ui';

export default function PaginaAlbum() {
  const { id } = useParams<{ id: string }>();
  const [aberta, setAberta] = useState<number | null>(null);
  const { dados, carregando } = useDados<{ album: Album | null; fotos: Foto[] }>(`album.${id}`, async () => {
    const [a, f] = await Promise.all([supabase().from('ibnm_albuns').select('*').eq('id', id).maybeSingle(), supabase().from('ibnm_fotos').select('*').eq('album_id', id).order('ordem')]);
    return { album: a.data, fotos: (f.data || []) as Foto[] };
  });
  if (carregando && !dados) return <Esqueleto n={3} altura={140} />;
  if (!dados?.album) return <p className="suave">Álbum não encontrado.</p>;
  const { album, fotos } = dados;
  const f = aberta !== null ? fotos[aberta] : null;
  return (
    <div className="anim-entrar">
      <BotaoVoltar />
      <h1 className="display text-[30px]">{album.titulo}</h1>
      <p className="suave text-sm">{dataLonga(album.data)} · {fotos.length} foto{fotos.length === 1 ? '' : 's'}</p>
      {album.descricao && <p className="mt-2">{album.descricao}</p>}
      <div className="grid grid-cols-3 gap-1.5 mt-4 -mx-2">{fotos.map((ft, i) => <button key={ft.id} onClick={() => setAberta(i)} className="aspect-square bg-fundo-2 overflow-hidden rounded-lg"><img src={ft.url} alt={ft.legenda} loading="lazy" className="w-full h-full object-cover" /></button>)}</div>
      <AnimatePresence>
        {f && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black flex flex-col" onClick={() => setAberta(null)}>
            <div className="flex items-center justify-between p-3 text-white safe-top"><span className="text-sm">{aberta! + 1} / {fotos.length}</span><div className="flex gap-1"><a href={f.url} download target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()} className="btn btn-fantasma btn-icone text-white"><Download size={20} /></a><button className="btn btn-fantasma btn-icone text-white" aria-label="Fechar"><X size={22} /></button></div></div>
            <div className="flex-1 flex items-center justify-center relative" onClick={(e) => e.stopPropagation()}>
              <motion.img key={f.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} src={f.url} alt={f.legenda} className="max-w-full max-h-full object-contain" />
              {aberta! > 0 && <button className="absolute left-2 btn vidro btn-icone text-white" onClick={() => setAberta(aberta! - 1)} aria-label="Anterior"><ChevronLeft /></button>}
              {aberta! < fotos.length - 1 && <button className="absolute right-2 btn vidro btn-icone text-white" onClick={() => setAberta(aberta! + 1)} aria-label="Próxima"><ChevronRight /></button>}
            </div>
            {f.legenda && <p className="text-white/80 text-sm text-center p-4">{f.legenda}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

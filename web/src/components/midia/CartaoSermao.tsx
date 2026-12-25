'use client';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { dataLonga } from '@/lib/datas';
import type { Sermao } from '@/lib/tipos';

export function CartaoSermao({ s, largo }: { s: Sermao; largo?: boolean }) {
  const thumb = s.capa || (s.youtube ? `https://i.ytimg.com/vi/${idYoutube(s.youtube)}/hqdefault.jpg` : '');
  return (
    <Link href={`/midia/${s.id}`} className={`cartao overflow-hidden ${largo ? 'block' : 'w-[240px]'}`}>
      <div className="relative aspect-video bg-fundo-2">
        {thumb ? <img src={thumb} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad opacity-80" />}
        <span className="absolute inset-0 flex items-center justify-center"><span className="vidro w-12 h-12 rounded-full flex items-center justify-center text-white"><Play size={20} fill="currentColor" /></span></span>
        {s.duracao_min > 0 && <span className="absolute bottom-2 right-2 chip bg-black/60 text-white">{s.duracao_min} min</span>}
      </div>
      <div className="p-3.5">
        <b className="block font-semibold text-[15px] linha-clamp-2">{s.titulo}</b>
        <small className="suave text-xs block mt-1">{s.pregador}{s.pregador && ' · '}{dataLonga(s.data)}</small>
      </div>
    </Link>
  );
}
export function idYoutube(url: string) {
  const m = /(?:v=|youtu\.be\/|embed\/|live\/|shorts\/)([\w-]{11})/.exec(url || '');
  return m ? m[1] : /^[\w-]{11}$/.test(url) ? url : '';
}


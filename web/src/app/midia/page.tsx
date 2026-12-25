'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Play, Radio, Images } from 'lucide-react';
import { Youtube, Instagram } from '@/components/ui/marcas';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { useConfig } from '@/hooks/useApp';
import type { Album, Sermao } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio, Secao } from '@/components/ui';
import { CartaoSermao } from '@/components/midia/CartaoSermao';

export default function PaginaMidia() {
  const cfg = useConfig();
  const [serie, setSerie] = useState('');
  const { dados, carregando } = useDados<{ sermoes: Sermao[]; albuns: Album[] }>('midia', async () => {
    const [s, a] = await Promise.all([
      supabase().from('ibnm_sermoes').select('*').eq('publicado', true).order('data', { ascending: false }).limit(100),
      supabase().from('ibnm_albuns').select('*').eq('publicado', true).order('data', { ascending: false }).limit(12),
    ]);
    return { sermoes: (s.data || []) as Sermao[], albuns: (a.data || []) as Album[] };
  });
  const series = useMemo(() => Array.from(new Set((dados?.sermoes || []).map((s) => s.serie).filter(Boolean))), [dados]);
  const lista = useMemo(() => (dados?.sermoes || []).filter((s) => !serie || s.serie === serie), [dados, serie]);
  const destaque = lista.find((s) => s.destaque) || lista[0];
  const aoVivo = cfg.aovivo?.ativo && cfg.aovivo.youtube;

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Mídia" sub="Mensagens, ao vivo, rádio e fotos" voltar={false} grande />

      <div className="grid grid-cols-2 gap-3">
        <Link href="/aovivo" className={`rounded-[22px] p-4 flex flex-col justify-between min-h-[110px] ${aoVivo ? 'grad' : 'cartao-plano'}`}>
          {aoVivo ? <span className="chip chip-vivo w-fit">AO VIVO</span> : <Youtube className="text-acento" />}
          <div><b className="block font-semibold">{aoVivo ? cfg.aovivo?.titulo || 'Culto ao vivo' : 'Transmissões'}</b><small className={aoVivo ? 'text-white/80 text-xs' : 'suave text-xs'}>{aoVivo ? 'Assista agora' : 'YouTube da igreja'}</small></div>
        </Link>
        {cfg.radio?.ativa ? (
          <Link href="/radio" className="cartao-plano p-4 flex flex-col justify-between min-h-[110px]"><Radio className="text-acento" /><div><b className="block font-semibold">{cfg.radio.nome || 'Rádio IBNM'}</b><small className="suave text-xs">{cfg.radio.slogan || 'Louvor 24 horas'}</small></div></Link>
        ) : (
          <Link href="/galeria" className="cartao-plano p-4 flex flex-col justify-between min-h-[110px]"><Images className="text-acento" /><div><b className="block font-semibold">Galeria</b><small className="suave text-xs">Fotos da igreja</small></div></Link>
        )}
      </div>

      {carregando && !dados ? <Esqueleto n={3} altura={160} className="mt-6" /> : (
        <>
          <Secao titulo="Mensagens">
            {series.length > 0 && (
              <div className="rolo !pb-3">
                <button onClick={() => setSerie('')} className={`btn btn-xs !rounded-full ${!serie ? 'btn-prim' : 'btn-sec'}`}>Todas</button>
                {series.map((s) => <button key={s} onClick={() => setSerie(s)} className={`btn btn-xs !rounded-full ${serie === s ? 'btn-prim' : 'btn-sec'}`}>{s}</button>)}
              </div>
            )}
            {!lista.length ? <Vazio icone="🎙️" titulo="Nenhuma mensagem publicada" texto={cfg.links?.youtube ? 'Enquanto isso, veja o canal da igreja no YouTube.' : 'Em breve as mensagens dos cultos estarão aqui.'} acao={cfg.links?.youtube ? <a className="btn btn-sec btn-sm" href={cfg.links.youtube} target="_blank" rel="noopener"><Youtube size={16} />Canal no YouTube</a> : undefined} /> : (
              <div className="space-y-3">
                {destaque && <CartaoSermao s={destaque} largo />}
                {lista.filter((s) => s.id !== destaque?.id).map((s) => (
                  <Link key={s.id} href={`/midia/${s.id}`} className="cartao-plano flex gap-3 p-3">
                    <div className="w-24 aspect-video rounded-xl bg-fundo-2 overflow-hidden flex-none relative">
                      {(s.capa || s.youtube) && <img src={s.capa || `https://i.ytimg.com/vi/${idYt(s.youtube)}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />}
                      <span className="absolute inset-0 flex items-center justify-center text-white"><Play size={18} fill="currentColor" /></span>
                    </div>
                    <div className="min-w-0 flex-1"><b className="block font-semibold text-[15px] linha-clamp-2">{s.titulo}</b><small className="suave text-xs">{s.serie && `${s.serie} · `}{s.pregador}</small></div>
                  </Link>
                ))}
              </div>
            )}
          </Secao>

          {dados && dados.albuns.length > 0 && (
            <Secao titulo="Galeria" href="/galeria">
              <div className="grid grid-cols-2 gap-3">
                {dados.albuns.slice(0, 4).map((a) => (
                  <Link key={a.id} href={`/galeria/${a.id}`} className="relative aspect-square rounded-[20px] overflow-hidden bg-fundo-2">
                    {a.capa ? <img src={a.capa} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad opacity-70" />}
                    <span className="absolute inset-x-0 bottom-0 p-3 text-white text-sm font-semibold" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,.7))' }}>{a.titulo}</span>
                  </Link>
                ))}
              </div>
            </Secao>
          )}

          {(cfg.links?.instagram || cfg.links?.youtube) && (
            <div className="flex gap-2 mt-8">
              {cfg.links.instagram && <a className="btn btn-sec flex-1" href={cfg.links.instagram} target="_blank" rel="noopener"><Instagram size={18} />Instagram</a>}
              {cfg.links.youtube && <a className="btn btn-sec flex-1" href={cfg.links.youtube} target="_blank" rel="noopener"><Youtube size={18} />YouTube</a>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
const idYt = (u: string) => (/(?:v=|youtu\.be\/|embed\/|live\/|shorts\/)([\w-]{11})/.exec(u || '')?.[1]) || (/^[\w-]{11}$/.test(u) ? u : '');

'use client';
import { useConfig } from '@/hooks/useApp';
import { useRadio } from '@/hooks/useRadio';
import { Cabecalho, Rico, Vazio } from '@/components/ui';
import { idYoutube } from '@/components/midia/CartaoSermao';
import Link from 'next/link';
import { Radio } from 'lucide-react';
import { Youtube } from '@/components/ui/marcas';

export default function PaginaAoVivo() {
  const c = useConfig(); const r = useRadio();
  const yt = c.aovivo?.youtube ? idYoutube(c.aovivo.youtube) : '';
  const canal = c.links?.youtube;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Ao vivo" sub={c.aovivo?.ativo ? 'Transmissão em andamento' : 'Cultos e eventos transmitidos'} />
      {c.aovivo?.ativo && yt ? (
        <>
          <div className="aspect-video rounded-[22px] overflow-hidden bg-black shadow-alta"><iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title="Transmissão ao vivo" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>
          <div className="flex items-center gap-2 mt-4"><span className="chip chip-vivo">AO VIVO</span><b className="titulo text-xl">{c.aovivo.titulo || 'Culto ao vivo'}</b></div>
          {c.aovivo.texto && <Rico texto={c.aovivo.texto} className="mt-3" />}
        </>
      ) : (
        <Vazio icone="📺" titulo="Nenhuma transmissão agora" texto={c.horarios?.length ? `Próximos cultos: ${c.horarios.map((h) => `${h.dia} ${h.hora}`).join(' · ')}` : 'Acompanhe a agenda para saber quando teremos culto.'} acao={<div className="flex gap-2">{canal && <a className="btn btn-sec btn-sm" href={canal} target="_blank" rel="noopener"><Youtube size={16} />Canal no YouTube</a>}{r.ligada && <Link className="btn btn-acento btn-sm" href="/radio"><Radio size={16} />Ouvir a rádio</Link>}</div>} />
      )}
    </div>
  );
}

'use client';
import { useParams } from 'next/navigation';
import { Share2, Type } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Devocional } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico } from '@/components/ui';
import { useTema, useToast, useAuth } from '@/hooks/useApp';
import { useEffect } from 'react';
import { registrar as registrarJornada } from '@/lib/jornada';
import { BotaoOuvir } from '@/components/ui/Leitor';

export default function PaginaDevocional() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { fonte, definirFonte } = useTema();
  const { logado, pronto } = useAuth();
  const { dados: d, carregando } = useDados<Devocional | null>(`devocional.${id}`, async () => {
    const { data, error } = await supabase().from('ibnm_devocionais').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data;
  });
  useEffect(() => { if (d && pronto) registrarJornada('devocional', logado).catch(() => {}); }, [d, pronto, logado]);
  const compartilhar = async () => {
    if (!d) return;
    const t = `*${d.titulo}*\n\n“${d.versiculo}” — ${d.referencia}\n\n${d.texto.slice(0, 500)}${d.texto.length > 500 ? '…' : ''}\n\nLeia no app IBNM: ${location.href}`;
    if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); }
  };
  if (carregando && !d) return <Esqueleto n={3} altura={120} />;
  if (!d) return <p className="suave">Devocional não encontrado.</p>;
  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {d.imagem && <img src={d.imagem} alt="" className="w-full h-52 object-cover rounded-[22px] mb-4" />}
      <p className="rotulo">{dataLonga(d.data)}{d.autor && ` · ${d.autor}`}</p>
      <h1 className="display text-[32px] mt-1">{d.titulo}</h1>
      <blockquote className="cartao-plano p-5 mt-5 border-l-4 border-l-acento">
        <p className="texto-leitura !text-[18px] italic">“{d.versiculo}”</p>
        <p className="font-marca text-xs font-semibold tracking-wide mt-2 text-acento">{d.referencia}</p>
      </blockquote>
      <div className="mt-5"><BotaoOuvir trechos={[`${d.titulo}.`, `${d.versiculo}. ${d.referencia}.`, ...d.texto.split(/\n+/).filter((x) => x.trim())]} rotulo="Ouvir devocional" /></div>
      <Rico texto={d.texto} className="texto-leitura mt-6" />
      <div className="flex gap-2 mt-8">
        <button className="btn btn-sec flex-1" onClick={() => definirFonte(fonte >= 1.5 ? 1 : +(fonte + 0.15).toFixed(2))}><Type size={18} />Letra</button>
        <button className="btn btn-prim flex-1" onClick={compartilhar}><Share2 size={18} />Compartilhar</button>
      </div>
    </article>
  );
}

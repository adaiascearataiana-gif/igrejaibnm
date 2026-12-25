'use client';
import { useParams } from 'next/navigation';
import { ExternalLink, Share2 } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import type { Aviso } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico } from '@/components/ui';
import { useToast } from '@/hooks/useApp';

export default function PaginaAviso() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast();
  const { dados: a, carregando } = useDados<Aviso | null>(`aviso.${id}`, async () => { const { data, error } = await supabase().from('ibnm_avisos').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  if (carregando && !a) return <Esqueleto n={2} altura={120} />;
  if (!a) return <p className="suave">Aviso não encontrado.</p>;
  const compartilhar = async () => { const t = `📌 *${a.titulo}*\n\n${a.texto}\n\n${location.href}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };
  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {a.imagem && <img src={a.imagem} alt="" className="w-full rounded-[22px] mb-4" />}
      <p className="rotulo">{a.urgencia !== 'normal' ? a.urgencia + ' · ' : ''}{tempoRelativo(a.criado_em)}</p>
      <h1 className="display text-[30px] mt-1">{a.titulo}</h1>
      <Rico texto={a.texto} className="mt-4 text-[16px]" />
      <div className="flex gap-2 mt-6">{a.link && <a className="btn btn-sec flex-1" href={a.link} target="_blank" rel="noopener"><ExternalLink size={18} />Abrir link</a>}<button className="btn btn-prim flex-1" onClick={compartilhar}><Share2 size={18} />Compartilhar</button></div>
    </article>
  );
}

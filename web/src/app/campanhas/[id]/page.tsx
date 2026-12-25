'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { HeartHandshake, Share2 } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dinheiro, dataLonga } from '@/lib/datas';
import type { Campanha } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico, Progresso } from '@/components/ui';
import { useToast } from '@/hooks/useApp';

export default function PaginaCampanha() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast();
  const { dados: c, carregando } = useDados<Campanha | null>(`campanha.${id}`, async () => { const { data, error } = await supabase().from('ibnm_campanhas').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  if (carregando && !c) return <Esqueleto n={2} altura={140} />;
  if (!c) return <p className="suave">Campanha não encontrada.</p>;
  const pct = c.meta > 0 ? Math.round((c.arrecadado / c.meta) * 100) : 0;
  const compartilhar = async () => { const t = `🎯 *${c.titulo}*\n${pct}% da meta alcançada!\n\nParticipe: ${location.href}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };
  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {c.imagem && <img src={c.imagem} alt="" className="w-full h-56 object-cover rounded-[22px] mb-4" />}
      <p className="rotulo">{c.ativa ? 'Campanha em andamento' : 'Campanha encerrada'}</p>
      <h1 className="display text-[30px] mt-1">{c.titulo}</h1>
      <div className="cartao p-5 mt-4"><div className="flex items-end justify-between"><b className="display text-3xl">{dinheiro(c.arrecadado)}</b><span className="chip">{pct}%</span></div><Progresso valor={pct} className="mt-3" /><p className="suave text-sm mt-2">Meta: {dinheiro(c.meta)}{c.fim && ` · até ${dataLonga(c.fim)}`}</p></div>
      {c.descricao && <Rico texto={c.descricao} className="mt-5 text-[16px]" />}
      <div className="flex gap-2 mt-6">{c.ativa && <Link href={`/ofertar?campanha=${c.id}`} className="btn btn-acento flex-1"><HeartHandshake size={18} />Contribuir</Link>}<button className="btn btn-sec flex-1" onClick={compartilhar}><Share2 size={18} />Compartilhar</button></div>
    </article>
  );
}

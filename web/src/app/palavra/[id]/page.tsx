'use client';
import { useParams } from 'next/navigation';
import { Share2 } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Palavra } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { useToast } from '@/hooks/useApp';

function Conteudo() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast();
  const { dados: p, carregando } = useDados<Palavra | null>(`palavra.${id}`, async () => { const { data, error } = await supabase().from('ibnm_palavras').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  if (carregando && !p) return <Esqueleto n={3} altura={100} />;
  if (!p) return <p className="suave">Mensagem não encontrada.</p>;
  const compartilhar = async () => { const t = `💬 *${p.titulo}*\n${p.autor}\n\n${p.resumo || ''}\n\n${location.href}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };
  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {p.imagem && <img src={p.imagem} alt="" className="w-full rounded-[22px] mb-4" />}
      <p className="rotulo">{dataLonga(p.data)}{p.autor && ` · ${p.autor}`}</p>
      <h1 className="display text-[30px] mt-1">{p.titulo}</h1>
      {p.resumo && <p className="text-lg suave mt-2 italic">{p.resumo}</p>}
      <Rico texto={p.texto} className="mt-5 text-[17px] leading-[1.75]" />
      <button className="btn btn-sec btn-bloco mt-6" onClick={compartilhar}><Share2 size={18} />Compartilhar</button>
    </article>
  );
}
export default function PaginaPalavra() { return <RequerLogin titulo="Palavra pastoral"><Conteudo /></RequerLogin>; }

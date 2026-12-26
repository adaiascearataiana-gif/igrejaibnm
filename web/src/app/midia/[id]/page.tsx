'use client';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { Share2, FileText, MessageCircleQuestion, BookOpen } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Sermao } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico } from '@/components/ui';
import { idYoutube } from '@/components/midia/CartaoSermao';
import { useToast, useAuth } from '@/hooks/useApp';
import { NotasCulto } from '@/components/midia/NotasCulto';
import { registrar as registrarJornada } from '@/lib/jornada';

function Conteudo() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const sp = useSearchParams();
  const [aba, setAba] = useState<'resumo' | 'notas' | 'perguntas'>('resumo');
  useEffect(() => { const a = sp.get('aba'); if (a === 'notas' || a === 'perguntas') setAba(a); }, [sp]);
  const { dados: s, carregando } = useDados<Sermao | null>(`sermao.${id}`, async () => { const { data, error } = await supabase().from('ibnm_sermoes').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  const { logado, pronto } = useAuth();
  useEffect(() => { if (s) supabase().rpc('ibnm_sermao_visto', { p_id: s.id }).then(() => {}, () => {}); }, [s]);
  useEffect(() => { if (s && pronto) registrarJornada('culto', logado).catch(() => {}); }, [s, pronto, logado]);

  if (carregando && !s) return <Esqueleto n={3} altura={140} />;
  if (!s) return <p className="suave">Mensagem não encontrada.</p>;
  const yt = idYoutube(s.youtube);
  const compartilhar = async () => { const t = `*${s.titulo}*${s.pregador ? ` — ${s.pregador}` : ''}\n${location.href}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };

  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {yt ? (
        <div className="aspect-video rounded-[22px] overflow-hidden bg-black shadow-alta -mx-1"><iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1`} title={s.titulo} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
      ) : s.capa ? <img src={s.capa} alt="" className="w-full aspect-video object-cover rounded-[22px]" /> : null}
      {s.audio && <audio controls src={s.audio} className="w-full mt-3" preload="none" />}
      <p className="rotulo mt-4">{s.serie && `Série: ${s.serie} · `}{dataLonga(s.data)}</p>
      <h1 className="display text-[30px] mt-1">{s.titulo}</h1>
      <p className="suave mt-1">{s.pregador}{s.visualizacoes > 10 && ` · ${s.visualizacoes} visualizações`}</p>
      {s.texto_base && <Link href={`/biblia`} className="chip mt-3 h-8 px-3"><BookOpen size={14} />{s.texto_base}</Link>}

      <div className="flex gap-2 mt-5">
        {(['resumo', 'notas', 'perguntas'] as const).map((t) => <button key={t} onClick={() => setAba(t)} className={`btn btn-xs !rounded-full ${aba === t ? 'btn-prim' : 'btn-sec'}`}>{t === 'resumo' ? 'Resumo' : t === 'notas' ? '📝 Notas do culto' : 'Para o grupo'}</button>)}
      </div>
      <div className="mt-4">
        {aba === 'resumo' && (s.resumo ? <Rico texto={s.resumo} className="text-[16px]" /> : <p className="suave text-sm">Sem resumo.</p>)}
        {aba === 'notas' && (
          <>
            {s.notas && !s.roteiro ? <div className="cartao-plano p-4 mb-4"><p className="rotulo mb-2 flex items-center gap-1"><FileText size={12} />Esboço da mensagem</p><Rico texto={s.notas} className="text-[15px]" /></div> : null}
            <NotasCulto sermaoId={s.id} titulo={s.titulo} roteiro={s.roteiro || s.notas || ''} />
          </>
        )}
        {aba === 'perguntas' && (s.perguntas ? <div className="cartao-plano p-4"><p className="rotulo mb-2 flex items-center gap-1"><MessageCircleQuestion size={12} />Para conversar no pequeno grupo</p><Rico texto={s.perguntas} className="text-[15px]" /></div> : <p className="suave text-sm">Sem perguntas para esta mensagem.</p>)}
      </div>
      <button className="btn btn-prim btn-bloco mt-8" onClick={compartilhar}><Share2 size={18} />Compartilhar mensagem</button>
    </article>
  );
}

export default function PaginaSermao() { return <Suspense fallback={<Esqueleto n={3} altura={140} />}><Conteudo /></Suspense>; }

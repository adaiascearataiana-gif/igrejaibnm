'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Check, Lock, Play, Award, Clock, Share2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import type { Curso, Aula } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto, Rico, Botao } from '@/components/ui';
import { CATEGORIAS } from '../page';

type Dados = { curso: Curso | null; aulas: Aula[]; feitas: string[]; certificado: { numero: number } | null };

export default function PaginaCurso() {
  const { id } = useParams<{ id: string }>();
  const { logado, pronto } = useAuth(); const { toast } = useToast();
  const { dados, carregando } = useDados<Dados>(`curso.${id}`, async () => {
    const [{ data: curso }, { data: aulas }] = await Promise.all([
      supabase().from('ibnm_cursos').select('*').eq('id', id).maybeSingle(),
      supabase().from('ibnm_aulas').select('*').eq('curso_id', id).eq('publicado', true).order('ordem'),
    ]);
    let feitas: string[] = []; let certificado: { numero: number } | null = null;
    if (logado && aulas?.length) {
      const [{ data: p }, { data: c }] = await Promise.all([
        supabase().from('ibnm_progresso').select('aula_id').in('aula_id', aulas.map((a) => a.id)),
        supabase().from('ibnm_certificados').select('numero').eq('curso_id', id).maybeSingle(),
      ]);
      feitas = (p || []).map((x) => x.aula_id); certificado = c;
    }
    return { curso: curso as Curso | null, aulas: (aulas || []) as Aula[], feitas, certificado };
  }, [logado, pronto]);

  if (carregando && !dados) return <Esqueleto n={3} altura={120} />;
  if (!dados?.curso) return <p className="suave">Curso não encontrado.</p>;
  const { curso: c, aulas, feitas, certificado } = dados;
  const total = aulas.length; const n = feitas.length; const pct = total ? Math.round((n / total) * 100) : 0;
  const proxima = aulas.find((a) => !feitas.includes(a.id)) || aulas[0];
  const concluido = total > 0 && n === total;
  const compartilhar = async () => { const t = `🎓 *${c.titulo}* — curso no app da IBNM\n${c.descricao.slice(0, 160)}\n${location.href}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };

  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      <div className="rounded-[26px] overflow-hidden aspect-[16/8] bg-fundo-2 relative">
        {c.imagem ? <img src={c.imagem} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad" />}
        <span className="absolute top-3 left-3 pill !h-7 !text-[11px] bg-white/90 text-[#0b1620]">{CATEGORIAS[c.categoria] || c.categoria}</span>
      </div>
      <h1 className="display text-[30px] mt-4">{c.titulo}</h1>
      <p className="suave mt-1 text-sm">{c.professor && `Com ${c.professor} · `}{total} aula{total === 1 ? '' : 's'}{c.carga_horaria > 0 && <> · <Clock size={12} className="inline" /> {c.carga_horaria}h</>}</p>
      {c.descricao && <Rico texto={c.descricao} className="mt-4" />}

      {logado && total > 0 && (
        <div className="cartao p-4 mt-5">
          <div className="flex items-center justify-between"><b className="font-semibold">{concluido ? 'Curso concluído 🎉' : `Seu progresso`}</b><span className="text-acento font-bold">{pct}%</span></div>
          <div className="h-2 rounded-full bg-borda mt-2 overflow-hidden"><div className={`h-full ${concluido ? 'bg-[#16a34a]' : 'bg-acento'}`} style={{ width: `${pct}%` }} /></div>
          {concluido && c.certificado ? <Link href={`/cursos/${id}/certificado`} className="btn btn-prim btn-bloco mt-4"><Award size={18} />{certificado ? `Ver certificado nº ${certificado.numero}` : 'Emitir meu certificado'}</Link>
            : proxima && <Link href={`/cursos/${id}/aula/${proxima.id}`} className="btn btn-prim btn-bloco mt-4"><Play size={18} fill="currentColor" />{n ? 'Continuar' : 'Começar'}: {proxima.titulo}</Link>}
        </div>
      )}
      {!logado && total > 0 && <Link href={`/entrar?voltar=/cursos/${id}`} className="btn btn-prim btn-bloco mt-5">Entrar para fazer o curso</Link>}

      <section className="mt-6">
        <p className="rotulo mb-2 pl-1">Aulas</p>
        <div className="cartao overflow-hidden divide-y divide-borda">
          {aulas.map((a, i) => { const feita = feitas.includes(a.id); const bloqueada = !logado; return (
            <Link key={a.id} href={logado ? `/cursos/${id}/aula/${a.id}` : `/entrar?voltar=/cursos/${id}`} className="flex items-center gap-3 px-4 py-3">
              <span className={`w-9 h-9 rounded-full grid place-items-center flex-none font-bold text-sm ${feita ? 'bg-[#16a34a] text-white' : 'bg-fundo-2 text-suave'}`}>{feita ? <Check size={16} /> : i + 1}</span>
              <div className="flex-1 min-w-0"><b className="font-semibold text-[15px] block truncate">{a.titulo}</b><small className="suave text-xs">{a.youtube ? '🎬 Vídeo' : '📄 Leitura'}{a.duracao_min > 0 && ` · ${a.duracao_min} min`}{Array.isArray(a.quiz) && a.quiz.length > 0 && ' · ✅ quiz'}</small></div>
              {bloqueada ? <Lock size={16} className="text-fraco" /> : <Play size={16} className="text-acento" />}
            </Link>); })}
          {!aulas.length && <p className="suave text-sm p-4">As aulas serão publicadas em breve.</p>}
        </div>
      </section>
      <Botao variante="sec" bloco className="mt-6" onClick={compartilhar}><Share2 size={18} />Convidar alguém para o curso</Botao>
    </article>
  );
}

'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { registrar as registrarJornada } from '@/lib/jornada';
import type { Aula } from '@/lib/tipos';
import { Esqueleto, Rico, Botao } from '@/components/ui';
import { BotaoOuvir } from '@/components/ui/Leitor';
import { idYoutube } from '@/components/midia/CartaoSermao';
import { RequerLogin } from '@/components/shell/RequerLogin';

function Conteudo() {
  const { id, aula } = useParams<{ id: string; aula: string }>();
  const router = useRouter(); const { toast } = useToast(); const { logado } = useAuth();
  const { dados, carregando, recarregar } = useDados<{ aulas: Aula[]; feitas: string[] }>(`curso.${id}.aulas`, async () => {
    const { data: aulas, error } = await supabase().from('ibnm_aulas').select('*').eq('curso_id', id).eq('publicado', true).order('ordem'); if (error) throw error;
    const { data: p } = await supabase().from('ibnm_progresso').select('aula_id').in('aula_id', (aulas || []).map((a) => a.id));
    return { aulas: (aulas || []) as Aula[], feitas: (p || []).map((x) => x.aula_id) };
  });
  const [resp, setResp] = useState<Record<number, number>>({}); const [corrigido, setCorrigido] = useState(false); const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setResp({}); setCorrigido(false); window.scrollTo({ top: 0 }); }, [aula]);

  if (carregando && !dados) return <Esqueleto n={3} altura={120} />;
  const a = dados?.aulas.find((x) => x.id === aula);
  if (!dados || !a) return <p className="suave">Aula não encontrada.</p>;
  const idx = dados.aulas.findIndex((x) => x.id === aula); const ant = dados.aulas[idx - 1]; const prox = dados.aulas[idx + 1];
  const feita = dados.feitas.includes(a.id); const quiz = Array.isArray(a.quiz) ? a.quiz : []; const yt = idYoutube(a.youtube);
  const acertos = quiz.filter((q, i) => resp[i] === q.certa).length;
  const podeConcluir = quiz.length === 0 || (corrigido && acertos >= Math.ceil(quiz.length * 0.6));

  const concluir = async () => {
    if (quiz.length && !corrigido) { if (Object.keys(resp).length < quiz.length) return toast('Responda todas as perguntas.', 'erro'); setCorrigido(true); if (acertos < Math.ceil(quiz.length * 0.6)) return toast(`Você acertou ${acertos} de ${quiz.length}. Revise e tente de novo.`, 'erro'); }
    setOcupado(true);
    try {
      const nota = quiz.length ? Math.round((acertos / quiz.length) * 100) : null;
      const { error } = await supabase().from('ibnm_progresso').upsert({ aula_id: a.id, nota }, { onConflict: 'user_id,aula_id' }); if (error) throw error;
      registrarJornada('curso', logado).catch(() => {});
      toast(prox ? 'Aula concluída! ✅' : 'Você concluiu o curso! 🎉'); recarregar();
      router.push(prox ? `/cursos/${id}/aula/${prox.id}` : `/cursos/${id}`);
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };

  return (
    <article className="anim-entrar">
      <Link href={`/cursos/${id}`} className="btn btn-fantasma btn-sm -ml-2 mb-2"><ChevronLeft size={18} />Voltar ao curso</Link>
      <p className="rotulo">Aula {idx + 1} de {dados.aulas.length}</p>
      <h1 className="display text-[28px] mt-1">{a.titulo}</h1>
      {yt && <div className="aspect-video rounded-[22px] overflow-hidden bg-black shadow-alta mt-4"><iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1`} title={a.titulo} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>}
      {a.conteudo && <><div className="mt-4"><BotaoOuvir trechos={a.conteudo.split(/\n+/).filter((x) => x.trim())} rotulo="Ouvir aula" /></div><Rico texto={a.conteudo} className="texto-leitura mt-4" /></>}
      {a.arquivo && <a href={a.arquivo} target="_blank" rel="noopener" className="btn btn-sec mt-4"><Download size={18} />Baixar material</a>}

      {quiz.length > 0 && (
        <section className="cartao p-4 mt-6">
          <b className="font-semibold block mb-3">Fixando o aprendizado</b>
          {quiz.map((q, i) => (
            <div key={i} className="mb-4">
              <p className="font-semibold text-[15px] mb-2">{i + 1}. {q.p}</p>
              <div className="space-y-1.5">
                {q.op.map((o, j) => { const sel = resp[i] === j; const certa = corrigido && j === q.certa; const errada = corrigido && sel && j !== q.certa; return (
                  <button key={j} disabled={corrigido && podeConcluir} onClick={() => { setResp({ ...resp, [i]: j }); setCorrigido(false); }} className={`w-full text-left px-3 py-2 rounded-xl border text-sm ${certa ? 'border-[#16a34a] bg-[#16a34a]/10' : errada ? 'border-perigo bg-perigo/10' : sel ? 'border-acento bg-acento-suave' : 'border-borda'}`}>{o}</button>); })}
              </div>
            </div>
          ))}
          {corrigido && <p className={`text-sm font-semibold ${podeConcluir ? 'text-[#16a34a]' : 'text-perigo'}`}>Você acertou {acertos} de {quiz.length}.</p>}
        </section>
      )}

      <div className="flex gap-2 mt-8">
        {ant ? <Link href={`/cursos/${id}/aula/${ant.id}`} className="btn btn-sec"><ChevronLeft size={18} />Anterior</Link> : null}
        {feita ? (prox ? <Link href={`/cursos/${id}/aula/${prox.id}`} className="btn btn-prim flex-1">Próxima aula<ChevronRight size={18} /></Link> : <Link href={`/cursos/${id}`} className="btn btn-prim flex-1"><Check size={18} />Concluída · ver curso</Link>)
          : <Botao className="flex-1" ocupado={ocupado} onClick={concluir}><Check size={18} />{quiz.length && !corrigido ? 'Corrigir e concluir' : 'Concluir aula'}</Botao>}
      </div>
    </article>
  );
}

export default function PaginaAula() { return <RequerLogin titulo="as aulas do curso"><Conteudo /></RequerLogin>; }

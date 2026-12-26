'use client';
import Link from 'next/link';
import { GraduationCap, Clock, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import type { Curso } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

export const CATEGORIAS: Record<string, string> = { batismo: 'Batismo', membresia: 'Membresia', discipulado: 'Discipulado', ebd: 'Escola Bíblica', lideranca: 'Liderança', familia: 'Família', outro: 'Outros' };

type Dados = { cursos: Curso[]; aulasPorCurso: Record<string, number>; feitasPorCurso: Record<string, number> };

export default function PaginaCursos() {
  const { logado, pronto } = useAuth();
  const { dados, carregando } = useDados<Dados>('cursos', async () => {
    const [{ data: cursos, error }, { data: aulas }] = await Promise.all([
      supabase().from('ibnm_cursos').select('*').eq('ativo', true).order('ordem').order('titulo'),
      supabase().from('ibnm_aulas').select('id,curso_id').eq('publicado', true),
    ]);
    if (error) throw error;
    const aulasPorCurso: Record<string, number> = {}; (aulas || []).forEach((a) => { aulasPorCurso[a.curso_id] = (aulasPorCurso[a.curso_id] || 0) + 1; });
    const feitasPorCurso: Record<string, number> = {};
    if (logado && aulas?.length) {
      const { data: prog } = await supabase().from('ibnm_progresso').select('aula_id');
      const mapa = new Map((aulas || []).map((a) => [a.id, a.curso_id]));
      (prog || []).forEach((p) => { const c = mapa.get(p.aula_id); if (c) feitasPorCurso[c] = (feitasPorCurso[c] || 0) + 1; });
    }
    return { cursos: (cursos || []) as Curso[], aulasPorCurso, feitasPorCurso };
  }, [logado, pronto]);

  const grupos = (dados?.cursos || []).reduce<Record<string, Curso[]>>((acc, c) => { (acc[c.categoria] ||= []).push(c); return acc; }, {});
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Cursos e trilhas" sub="Cresça na fé no seu ritmo, com certificado ao concluir" />
      {carregando && !dados ? <Esqueleto n={3} altura={110} /> : !dados?.cursos.length ? <Vazio icone="🎓" titulo="Nenhum curso publicado ainda" texto="Em breve: Batismo, Membresia e Discipulado." /> : (
        Object.entries(grupos).map(([cat, lista]) => (
          <section key={cat} className="mb-6">
            <p className="rotulo mb-2 pl-1">{CATEGORIAS[cat] || cat}</p>
            <div className="space-y-3">
              {lista.map((c) => { const total = dados.aulasPorCurso[c.id] || 0; const feitas = dados.feitasPorCurso[c.id] || 0; const pct = total ? Math.round((feitas / total) * 100) : 0; return (
                <Link key={c.id} href={`/cursos/${c.id}`} className="cartao overflow-hidden flex">
                  <div className="w-28 flex-none bg-fundo-2">{c.imagem ? <img src={c.imagem} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad grid place-items-center"><GraduationCap size={28} /></div>}</div>
                  <div className="flex-1 min-w-0 p-3">
                    <b className="font-semibold block leading-tight">{c.titulo}</b>
                    <small className="suave text-xs block mt-1 line-clamp-2">{c.descricao}</small>
                    <div className="flex items-center gap-3 mt-2 text-[11px] suave"><span>{total} aula{total === 1 ? '' : 's'}</span>{c.carga_horaria > 0 && <span className="flex items-center gap-1"><Clock size={11} />{c.carga_horaria}h</span>}{c.certificado && <span>🎓 certificado</span>}</div>
                    {logado && total > 0 && <div className="h-1.5 rounded-full bg-borda mt-2 overflow-hidden"><div className={`h-full ${pct === 100 ? 'bg-[#16a34a]' : 'bg-acento'}`} style={{ width: `${pct}%` }} /></div>}
                  </div>
                  <ChevronRight className="text-fraco self-center mr-2" />
                </Link>); })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

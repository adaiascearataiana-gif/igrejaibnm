'use client';
import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { recursoAulas } from '@/lib/admin-recursos';
import { Crud } from '@/components/admin/Crud';
import { Cabecalho, Esqueleto } from '@/components/ui';

export default function AdminCurso() {
  const { id } = useParams<{ id: string }>();
  const R = useMemo(() => recursoAulas(id), [id]);
  const { dados } = useDados(`adm.curso.${id}`, async () => {
    const sb = supabase();
    const [{ data: c }, { count: alunos }, { count: certs }] = await Promise.all([
      sb.from('ibnm_cursos').select('titulo').eq('id', id).maybeSingle(),
      sb.from('ibnm_progresso').select('user_id', { count: 'exact', head: true }).in('aula_id', (await sb.from('ibnm_aulas').select('id').eq('curso_id', id)).data?.map((a) => a.id) || ['00000000-0000-0000-0000-000000000000']),
      sb.from('ibnm_certificados').select('id', { count: 'exact', head: true }).eq('curso_id', id),
    ]);
    return { titulo: c?.titulo || 'Curso', alunos: alunos || 0, certs: certs || 0 };
  });
  if (!dados) return <Esqueleto n={3} altura={60} />;
  return (
    <div>
      <Cabecalho titulo={dados.titulo} sub="Aulas do curso" voltar={false} direita={<Link href={`/cursos/${id}`} className="btn btn-sec btn-sm flex-none">Ver no app</Link>} />
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="cartao p-3"><p className="rotulo">Aulas concluídas</p><b className="display text-2xl">{dados.alunos}</b></div>
        <div className="cartao p-3"><p className="rotulo">Certificados</p><b className="display text-2xl">{dados.certs}</b></div>
      </div>
      <Crud recurso={R} />
    </div>
  );
}

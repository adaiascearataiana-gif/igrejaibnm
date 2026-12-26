'use client';
import Link from 'next/link';
import { ChevronRight, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataCurta, hojeISO, tempoRelativo } from '@/lib/datas';
import type { Sermao } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio, Secao } from '@/components/ui';

type Nota = { sermao_id: string; texto: string; respostas: Record<string, string>; atualizado_em: string; ibnm_sermoes: { titulo: string; data: string; pregador: string } | null };

export default function PaginaNotas() {
  const { logado, pronto } = useAuth();
  const { dados: hoje, carregando } = useDados<Sermao[]>('notas.hoje', async () => {
    const ini = hojeISO(); const fim = new Date(); fim.setDate(fim.getDate() + 1);
    // mensagens marcadas para hoje (evento_em) ou com data de hoje; senão, as 3 mais recentes com roteiro
    const { data } = await supabase().from('ibnm_sermoes').select('*').eq('publicado', true).or(`data.eq.${ini},and(evento_em.gte.${ini}T00:00:00,evento_em.lt.${fim.toISOString().slice(0, 10)}T00:00:00)`).order('data', { ascending: false }).limit(3);
    if (data?.length) return data as Sermao[];
    const { data: rec } = await supabase().from('ibnm_sermoes').select('*').eq('publicado', true).neq('roteiro', '').order('data', { ascending: false }).limit(3);
    return (rec || []) as Sermao[];
  });
  const { dados: minhas } = useDados<Nota[]>(logado ? 'notas.minhas' : null, async () => {
    if (!logado) return [];
    const { data, error } = await supabase().from('ibnm_notas_culto').select('sermao_id,texto,respostas,atualizado_em,ibnm_sermoes(titulo,data,pregador)').order('atualizado_em', { ascending: false }).limit(50); if (error) throw error; return (data || []) as unknown as Nota[];
  }, [logado, pronto]);

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Notas do culto" sub="Acompanhe a mensagem e guarde o que Deus falou" />
      {carregando && !hoje ? <Esqueleto n={2} altura={90} /> : hoje?.length ? (
        <div className="space-y-2">
          {hoje.map((s) => <Link key={s.id} href={`/midia/${s.id}?aba=notas`} className="cartao p-4 flex items-center gap-3 border-l-4 border-l-acento">
            <span className="w-11 h-11 rounded-2xl grad grid place-items-center flex-none"><FileText size={20} /></span>
            <div className="flex-1 min-w-0"><p className="rotulo">{s.data === hojeISO() ? 'Hoje' : dataCurta(s.data)}{s.pregador && ` · ${s.pregador}`}</p><b className="font-semibold block truncate">{s.titulo}</b>{s.roteiro && <small className="text-acento text-xs font-semibold">Roteiro com lacunas para preencher</small>}</div>
            <ChevronRight className="text-fraco" />
          </Link>)}
        </div>
      ) : <Vazio icone="📝" titulo="Nenhuma mensagem com notas ainda" texto="Quando o pastor publicar o roteiro do culto, ele aparece aqui." />}

      {logado && (
        <Secao titulo="Minhas notas">
          {!minhas ? <Esqueleto n={3} altura={64} /> : !minhas.length ? <p className="suave text-sm">Suas anotações das mensagens aparecerão aqui.</p> : (
            <div className="cartao overflow-hidden divide-y divide-borda">
              {minhas.map((n) => <Link key={n.sermao_id} href={`/midia/${n.sermao_id}?aba=notas`} className="block px-4 py-3">
                <b className="font-semibold text-[15px] block truncate">{n.ibnm_sermoes?.titulo || 'Mensagem'}</b>
                <small className="suave text-xs">{tempoRelativo(n.atualizado_em)}{Object.keys(n.respostas || {}).length > 0 && ` · ${Object.values(n.respostas).filter(Boolean).length} lacunas`}{n.texto && ` · ${n.texto.slice(0, 60)}${n.texto.length > 60 ? '…' : ''}`}</small>
              </Link>)}
            </div>
          )}
        </Secao>
      )}
    </div>
  );
}

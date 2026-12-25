'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { hojeISO, tempoRelativo } from '@/lib/datas';
import type { Aviso } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

const COR: Record<string, string> = { urgente: 'border-l-perigo', importante: 'border-l-ouro', normal: 'border-l-acento' };
export default function PaginaAvisos() {
  const { dados, carregando } = useDados<Aviso[]>('avisos', async () => { const { data, error } = await supabase().from('ibnm_avisos').select('*').eq('publicado', true).or(`expira_em.is.null,expira_em.gte.${hojeISO()}`).order('fixado', { ascending: false }).order('criado_em', { ascending: false }).limit(60); if (error) throw error; return data as Aviso[]; });
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Avisos" sub="Comunicados da igreja" />
      {carregando && !dados ? <Esqueleto n={4} /> : !dados?.length ? <Vazio icone="📌" titulo="Nenhum aviso no momento" /> : (
        <div className="space-y-3">{dados.map((a) => (
          <Link key={a.id} href={`/avisos/${a.id}`} className={`cartao-plano block overflow-hidden border-l-4 ${COR[a.urgencia] || COR.normal}`}>
            {a.imagem && <img src={a.imagem} alt="" className="w-full h-40 object-cover" />}
            <div className="p-4"><div className="flex items-center gap-2">{a.fixado && <span className="chip chip-neutro">📌 fixado</span>}{a.urgencia !== 'normal' && <span className={`chip ${a.urgencia === 'urgente' ? 'bg-perigo/15 text-perigo' : 'chip-ouro'}`}>{a.urgencia}</span>}<small className="suave text-xs">{tempoRelativo(a.criado_em)}</small></div><b className="block font-semibold mt-1">{a.titulo}</b><p className="suave text-sm linha-clamp-3 mt-0.5">{a.texto}</p></div>
          </Link>
        ))}</div>
      )}
    </div>
  );
}

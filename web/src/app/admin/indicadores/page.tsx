'use client';
import Link from 'next/link';
import { Activity, ArrowUpRight } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';
const itens = [
  ['contas','Contas cadastradas','/admin/membros'],
  ['novas_contas','Novas contas · 7 dias','/admin/membros'],
  ['eventos','Eventos publicados','/admin/eventos'],
  ['visitantes','Primeiras visitas · 7 dias','/admin/pessoas'],
  ['radio_reproducoes','Faixas tocadas · 7 dias','/admin/radio'],
  ['radio_musicas','Faixas na biblioteca','/admin/radio'],
  ['alteracoes','Alterações · 7 dias','/admin/auditoria'],
] as const;
export default function Indicadores() {
  const {dados,carregando,erro,recarregar}=useDados<Record<string,number>>('adm.indicadores.gerais',async()=>{
    const {data,error}=await supabase().rpc('ibnm_indicadores_gerais');
    if(error) throw error; return data;
  });
  return <div className="space-y-4">
    <Cabecalho titulo="Indicadores gerais" sub="Números agregados da operação da igreja." voltar={false} grande />
    <button className="btn btn-sec btn-sm" onClick={()=>recarregar()}>Atualizar números</button>
    {carregando ? <Esqueleto n={3}/> : erro ? <p className="cartao p-4">{erro}</p> : <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
      {itens.map(([k,t,h])=><Link key={k} href={h} className="cartao p-4">
        <div className="flex items-center justify-between"><Activity size={20} className="text-acento"/><ArrowUpRight size={16} className="text-suave"/></div>
        <b className="display text-3xl block mt-3">{Number(dados?.[k]||0).toLocaleString('pt-BR')}</b><span className="suave text-sm">{t}</span>
      </Link>)}
    </div>}
  </div>;
}

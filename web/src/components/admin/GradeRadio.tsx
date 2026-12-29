'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarDays, AlertTriangle } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { DIAS, horaCurta } from '@/lib/datas';
import { paraSeg } from '@/lib/radio-motor';
type P={id:string;titulo:string;dia_semana:number|null;hora_ini:string;hora_fim:string;playlist_id:string};
type Faixa={p:P;dia:number;inicio:number;fim:number};
const SEMANA=7*86400;
function intervalos(lista:P[]) {
  return lista.flatMap(p=>Array.from({length:7},(_,dia)=>dia).filter(d=>p.dia_semana===null||p.dia_semana===d).map(dia=>{
    const inicio=dia*86400+paraSeg(p.hora_ini);
    let fim=dia*86400+paraSeg(p.hora_fim);
    if(fim<=inicio)fim+=86400;
    return {p,dia,inicio,fim};
  }));
}
function conflito(a:Faixa,b:Faixa) {
  if(a.p.id===b.p.id||((a.p.dia_semana===null)!==(b.p.dia_semana===null)))return false;
  return [-SEMANA,0,SEMANA].some(d=>a.inicio<b.fim+d&&b.inicio+d<a.fim);
}
export function GradeRadio() {
  const [dia,setDia]=useState(1);
  const {dados,carregando,erro}=useDados<P[]>('adm.radio.grade-previa',async()=>{
    const {data,error}=await supabase().from('ibnm_radio_grade').select('id,titulo,dia_semana,hora_ini,hora_fim,playlist_id').eq('ativo',true);
    if(error)throw error;return data||[];
  });
  const faixas=intervalos(dados||[]);
  const alertas=faixas.filter(a=>faixas.some(b=>conflito(a,b)));
  return <section className="cartao p-4 space-y-3">
    <div className="flex items-center gap-2"><CalendarDays size={20} className="text-acento"/><h2 className="titulo text-xl">Prévia semanal</h2></div>
    <div className="flex flex-wrap gap-1">{DIAS.map((d,i)=><button key={d} className={'btn btn-sm '+(dia===i?'btn-prim':'btn-sec')} onClick={()=>setDia(i)}>{d.slice(0,3)}</button>)}</div>
    {carregando?<p className="suave">Carregando grade…</p>:erro?<p>{erro}</p>:!faixas.some(f=>f.dia===dia)?<p className="suave">Sem programas ativos neste dia.</p>:
      <div className="divide-y divide-borda">{faixas.filter(f=>f.dia===dia).sort((a,b)=>a.inicio-b.inicio).map(f=><div key={f.p.id} className="py-2">
        <b>{f.p.titulo}</b><p className="suave text-sm">{horaCurta(f.p.hora_ini)} – {horaCurta(f.p.hora_fim)}{f.fim>(f.dia+1)*86400?' · termina no dia seguinte':''}</p>
      </div>)}</div>}
    {!!alertas.length&&<p className="flex gap-2 items-start text-sm"><AlertTriangle size={18} className="text-acento flex-none"/>Há programas de mesma prioridade com horários sobrepostos. Revise a grade.</p>}
    <Link href="/admin/radio-grade" className="btn btn-sec btn-sm">Editar programação</Link>
  </section>;
}

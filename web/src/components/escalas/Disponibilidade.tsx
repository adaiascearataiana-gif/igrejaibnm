'use client';
import { useEffect, useState } from 'react';
import { CalendarDays, Plus, X } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { DIAS } from '@/lib/datas';
type Dia={dia:number;inicio:string;fim:string};
type Dados={dias:Dia[];bloqueios:string[]};
export function Disponibilidade() {
  const {sessao}=useAuth();const {toast}=useToast();
  const {dados,carregando,erro,recarregar}=useDados<Dados|null>(sessao?'adm.disponibilidade.'+sessao.user.id:null,async()=>{
    const {data,error}=await supabase().from('ibnm_disponibilidades').select('dias,bloqueios').eq('user_id',sessao!.user.id).maybeSingle();
    if(error)throw error;return data as Dados|null;
  });
  const [dias,setDias]=useState<Dia[]>([]);const [bloqueios,setBloqueios]=useState<string[]>([]);
  const [data,setData]=useState('');const [ocupado,setOcupado]=useState(false);
  useEffect(()=>{setDias(dados?.dias||[]);setBloqueios(dados?.bloqueios||[]);},[dados]);
  const alternar=(dia:number)=>setDias(v=>v.some(d=>d.dia===dia)?v.filter(d=>d.dia!==dia):[...v,{dia,inicio:'09:00',fim:'18:00'}]);
  const mudar=(dia:number,k:'inicio'|'fim',valor:string)=>setDias(v=>v.map(d=>d.dia===dia?{...d,[k]:valor}:d));
  async function salvar(limpar=false) {
    const d=limpar?[]:dias,b=limpar?[]:bloqueios;
    if(d.some(x=>!x.inicio||!x.fim||x.inicio>=x.fim)){toast('Confira os horários de início e fim.','erro');return;}
    setOcupado(true);
    try {const {error}=await supabase().rpc('ibnm_salvar_disponibilidade',{p_dias:d,p_bloqueios:b});if(error)throw error;
      await recarregar();toast(limpar?'Disponibilidade removida.':'Disponibilidade salva.');}
    catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  return <section className="cartao p-4 mt-6 space-y-3">
    <div className="flex items-center gap-2"><CalendarDays size={20} className="text-acento"/><h2 className="titulo text-xl">Minha disponibilidade</h2></div>
    <p className="suave text-sm">Opcional. Líderes autorizados a organizar escalas podem consultar seus dias e horários ao buscar seu nome.</p>
    {carregando?<p className="suave">Carregando…</p>:erro?<p>{erro}</p>:<>
      <div className="space-y-2">{DIAS.map((nome,dia)=>{
        const d=dias.find(x=>x.dia===dia);
        return <div key={dia} className="flex flex-wrap items-center gap-2 border-b border-borda py-2">
          <label className="flex items-center gap-2 min-w-28"><input type="checkbox" checked={!!d} onChange={()=>alternar(dia)}/>{nome}</label>
          {d&&<><input type="time" aria-label={nome+' início'} className="entrada !w-auto !min-h-0" value={d.inicio} onChange={e=>mudar(dia,'inicio',e.target.value)}/>
            <span>até</span><input type="time" aria-label={nome+' fim'} className="entrada !w-auto !min-h-0" value={d.fim} onChange={e=>mudar(dia,'fim',e.target.value)}/></>}
        </div>;
      })}</div>
      <h3 className="font-semibold">Datas indisponíveis</h3>
      <div className="flex flex-wrap gap-2"><input type="date" className="entrada !w-auto" value={data} onChange={e=>setData(e.target.value)} aria-label="Data indisponível"/>
        <button className="btn btn-sec" disabled={!data||bloqueios.includes(data)} onClick={()=>{setBloqueios(v=>[...v,data].sort());setData('');}}><Plus size={16}/>Adicionar</button></div>
      <div className="flex flex-wrap gap-2">{bloqueios.map(b=><button key={b} className="chip" onClick={()=>setBloqueios(v=>v.filter(x=>x!==b))} aria-label={'Remover '+b}>{b.split('-').reverse().join('/')} <X size={14}/></button>)}</div>
      <div className="flex flex-wrap gap-2"><button className="btn btn-prim" disabled={ocupado} onClick={()=>salvar()}>Salvar disponibilidade</button>
        <button className="btn btn-sec" disabled={ocupado} onClick={()=>{if(confirm('Remover os horários e bloqueios salvos?'))salvar(true);}}>Limpar disponibilidade</button></div>
    </>}
  </section>;
}

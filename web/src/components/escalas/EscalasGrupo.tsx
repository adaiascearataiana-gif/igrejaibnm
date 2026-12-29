'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarDays, Plus, ArrowUpRight } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { hojeISO, dataCurta, horaCurta } from '@/lib/datas';
type E={id:string;titulo:string;data:string;hora:string|null;publicado:boolean;duracao_min:number|null};
export function EscalasGrupo({grupoId}:{grupoId:string}) {
  const {toast}=useToast();const [abrir,setAbrir]=useState(false);const [ocupado,setOcupado]=useState(false);
  const [f,setF]=useState({titulo:'',data:hojeISO(),hora:'',duracao:'',publicado:false});
  const {dados,carregando,erro,recarregar}=useDados<E[]>('adm.grupo.escalas.'+grupoId,async()=>{
    const {data,error}=await supabase().from('ibnm_escalas').select('id,titulo,data,hora,publicado,duracao_min').eq('grupo_id',grupoId).gte('data',hojeISO()).order('data').order('hora');
    if(error)throw error;return data||[];
  });
  async function salvar(e:React.FormEvent) {
    e.preventDefault();setOcupado(true);
    try {
      const {error}=await supabase().from('ibnm_escalas').insert({grupo_id:grupoId,titulo:f.titulo.trim(),data:f.data,hora:f.hora||null,duracao_min:f.duracao?Number(f.duracao):null,publicado:f.publicado});
      if(error)throw error;setAbrir(false);setF({titulo:'',data:hojeISO(),hora:'',duracao:'',publicado:false});await recarregar();toast('Escala criada.');
    }catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  return <section className="mt-7 space-y-3">
    <div className="flex items-center gap-2"><CalendarDays size={20} className="text-acento"/><h2 className="titulo text-xl flex-1">Escalas do grupo</h2>
      <button className="btn btn-sec btn-sm" onClick={()=>setAbrir(!abrir)}><Plus size={16}/>Nova escala</button></div>
    {abrir&&<form className="cartao p-4 space-y-3" onSubmit={salvar}>
      <label className="block text-sm">Título<input required className="entrada" value={f.titulo} onChange={e=>setF({...f,titulo:e.target.value})}/></label>
      <label className="block text-sm">Data<input required type="date" className="entrada" value={f.data} onChange={e=>setF({...f,data:e.target.value})}/></label>
      <label className="block text-sm">Hora<input type="time" className="entrada" value={f.hora} onChange={e=>setF({...f,hora:e.target.value})}/></label>
      <label className="block text-sm">Duração em minutos<input type="number" min="1" max="1440" className="entrada" value={f.duracao} onChange={e=>setF({...f,duracao:e.target.value})}/></label>
      <label className="flex gap-2 items-center"><input type="checkbox" checked={f.publicado} onChange={e=>setF({...f,publicado:e.target.checked})}/>Publicar agora</label>
      <button className="btn btn-prim" disabled={ocupado}>Criar escala</button>
    </form>}
    {carregando?<p className="suave">Carregando…</p>:erro?<p>{erro}</p>:!dados?.length?<p className="cartao p-4 suave">Nenhuma escala futura.</p>:
      dados.map(e=><Link key={e.id} href={'/admin/escala/'+e.id} className="cartao p-4 flex items-center gap-3">
        <span className="flex-1"><b>{e.titulo}</b><small className="suave block">{dataCurta(e.data)} {e.hora&&'· '+horaCurta(e.hora)} · {e.publicado?'Publicada':'Rascunho'}</small></span><ArrowUpRight size={17}/>
      </Link>)}
  </section>;
}

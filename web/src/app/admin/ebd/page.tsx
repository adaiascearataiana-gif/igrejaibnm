'use client';
import Link from 'next/link';
import { useState } from 'react';
import { GraduationCap, Plus, ArrowUpRight } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';

export type Sala = {id:string;nome:string;descricao:string;faixa:string;local:string;ativo:boolean};
export default function EbdAdmin() {
  const {toast}=useToast();
  const {dados,carregando,erro,recarregar}=useDados<Sala[]>('adm.ebd.salas',async()=>{
    const {data,error}=await supabase().from('ibnm_ebd_salas').select('*').order('ordem').order('nome');
    if(error) throw error; return data||[];
  });
  const [ed,setEd]=useState<Partial<Sala>|null>(null);
  const [salvando,setSalvando]=useState(false);
  async function salvar(e:React.FormEvent) {
    e.preventDefault(); if(!ed?.nome?.trim()) return;
    setSalvando(true);
    try {
      const v={nome:ed.nome.trim(),descricao:ed.descricao||'',faixa:ed.faixa||'',local:ed.local||'',ativo:ed.ativo!==false};
      const q=ed.id ? supabase().from('ibnm_ebd_salas').update(v).eq('id',ed.id) : supabase().from('ibnm_ebd_salas').insert(v);
      const {error}=await q; if(error) throw error;
      setEd(null); await recarregar(); toast('Sala salva.');
    } catch(e) {toast(mensagemErro(e),'erro');} finally {setSalvando(false);}
  }
  return <div className="space-y-4">
    <Cabecalho titulo="Escola Bíblica Dominical" sub="Organize salas, professores, matrículas e chamadas." voltar={false} grande/>
    <button className="btn btn-prim" onClick={()=>setEd({ativo:true})}><Plus size={18}/>Nova sala</button>
    {ed && <form className="cartao p-4 space-y-3" onSubmit={salvar}>
      <h2 className="titulo text-xl">{ed.id?'Editar sala':'Nova sala'}</h2>
      {([['nome','Nome da sala'],['faixa','Faixa etária'],['local','Local'],['descricao','Descrição']] as const).map(([k,t])=><label key={k} className="block text-sm font-semibold">{t}
        <input className="entrada mt-1 w-full" required={k==='nome'} value={ed[k]||''} onChange={e=>setEd({...ed,[k]:e.target.value})}/></label>)}
      <label className="flex gap-2 items-center"><input type="checkbox" checked={ed.ativo!==false} onChange={e=>setEd({...ed,ativo:e.target.checked})}/>Sala ativa</label>
      <div className="flex gap-2"><button className="btn btn-prim" disabled={salvando}>Salvar</button><button type="button" className="btn btn-sec" onClick={()=>setEd(null)}>Cancelar</button></div>
    </form>}
    {carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!dados?.length?<p className="cartao p-4 suave">Nenhuma sala cadastrada.</p>:
      <div className="grid sm:grid-cols-2 gap-3">{dados.map(s=><div key={s.id} className="cartao p-4 space-y-3">
        <div className="flex items-center gap-2"><GraduationCap className="text-acento"/><h2 className="titulo text-lg">{s.nome}</h2>{!s.ativo&&<span className="chip">Inativa</span>}</div>
        <p className="suave text-sm">{[s.faixa,s.local].filter(Boolean).join(' · ')}</p>
        <div className="flex flex-wrap gap-2"><Link className="btn btn-sec btn-sm" href={'/ebd/sala/'+s.id}>Matrículas e chamada <ArrowUpRight size={15}/></Link>
          <button className="btn btn-fantasma btn-sm" onClick={()=>setEd(s)}>Editar</button></div>
      </div>)}</div>}
  </div>;
}

'use client';
import Link from 'next/link';
import { useState } from 'react';
import { BookOpen, Check, Plus } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { hojeISO, dataCurta } from '@/lib/datas';

type Estudo={id:string;grupo_id:string;titulo:string;data:string;referencia:string;roteiro:string;perguntas:string;curso_id:string|null;aula_id:string|null;publicado:boolean};
type Curso={id:string;titulo:string};
type Aula={id:string;titulo:string};
const novo=()=>({titulo:'',data:hojeISO(),referencia:'',roteiro:'',perguntas:'',curso_id:null as string|null,aula_id:null as string|null,publicado:false});
export function EstudosGrupo({grupoId,gerir,membro}:{grupoId:string;gerir:boolean;membro:boolean}) {
  const {sessao}=useAuth();const {toast}=useToast();
  const [ed,setEd]=useState<(ReturnType<typeof novo>&{id?:string})|null>(null);
  const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro,recarregar}=useDados('adm.estudos.'+grupoId+'.'+(sessao?.user.id||''),async()=>{
    const sb=supabase();
    const [e,c]=await Promise.all([
      sb.from('ibnm_grupo_estudos').select('*').eq('grupo_id',grupoId).order('data',{ascending:false}),
      membro?sb.from('ibnm_estudos_concluidos').select('estudo_id').eq('user_id',sessao!.user.id):Promise.resolve({data:[],error:null}),
    ]);
    if(e.error||c.error)throw e.error||c.error;
    return {estudos:(e.data||[]) as Estudo[],concluidos:(c.data||[]).map(x=>x.estudo_id as string)};
  },[membro]);
  const cursos=useDados<Curso[]>(gerir?'adm.estudos.cursos':null,async()=>{
    const {data,error}=await supabase().from('ibnm_cursos').select('id,titulo').eq('ativo',true).order('titulo');
    if(error)throw error;return data||[];
  });
  const aulas=useDados<Aula[]>(gerir&&ed?.curso_id?'adm.estudos.aulas.'+ed.curso_id:null,async()=>{
    const {data,error}=await supabase().from('ibnm_aulas').select('id,titulo').eq('curso_id',ed!.curso_id!).eq('publicado',true).order('ordem');
    if(error)throw error;return data||[];
  });
  async function salvar(e:React.FormEvent) {
    e.preventDefault();if(!ed)return;
    setOcupado(true);
    try {
      const {id,...v}=ed;
      const q=id?supabase().from('ibnm_grupo_estudos').update(v).eq('id',id):supabase().from('ibnm_grupo_estudos').insert({...v,grupo_id:grupoId});
      const {error}=await q;if(error)throw error;
      setEd(null);await recarregar();toast('Estudo salvo.');
    }catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  async function concluir(id:string,feito:boolean) {
    if(!sessao)return;setOcupado(true);
    try {
      const q=feito?supabase().from('ibnm_estudos_concluidos').delete().eq('estudo_id',id).eq('user_id',sessao.user.id):
        supabase().from('ibnm_estudos_concluidos').insert({estudo_id:id,user_id:sessao.user.id});
      const {error}=await q;if(error)throw error;await recarregar();
    }catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  return <section className="mt-7 space-y-3">
    <div className="flex items-center gap-2"><BookOpen className="text-acento" size={21}/><h2 className="titulo text-xl flex-1">Estudos do grupo</h2>
      {gerir&&<button className="btn btn-sec btn-sm" onClick={()=>setEd(novo())}><Plus size={16}/>Novo estudo</button>}</div>
    {ed&&gerir&&<form className="cartao p-4 space-y-3" onSubmit={salvar}>
      <label className="block text-sm">Título<input required maxLength={150} className="entrada" value={ed.titulo} onChange={e=>setEd({...ed,titulo:e.target.value})}/></label>
      <label className="block text-sm">Data<input required type="date" className="entrada" value={ed.data} onChange={e=>setEd({...ed,data:e.target.value})}/></label>
      <label className="block text-sm">Referência bíblica<input className="entrada" value={ed.referencia} onChange={e=>setEd({...ed,referencia:e.target.value})} placeholder="Ex. João 15"/></label>
      <label className="block text-sm">Curso relacionado<select className="entrada" value={ed.curso_id||''} onChange={e=>setEd({...ed,curso_id:e.target.value||null,aula_id:null})}>
        <option value="">Sem curso</option>{cursos.dados?.map(c=><option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
      {ed.curso_id&&<label className="block text-sm">Aula<select className="entrada" value={ed.aula_id||''} onChange={e=>setEd({...ed,aula_id:e.target.value||null})}>
        <option value="">Curso completo</option>{aulas.dados?.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}</select></label>}
      <label className="block text-sm">Roteiro<textarea className="entrada" rows={4} value={ed.roteiro} onChange={e=>setEd({...ed,roteiro:e.target.value})}/></label>
      <label className="block text-sm">Perguntas para conversar<textarea className="entrada" rows={3} value={ed.perguntas} onChange={e=>setEd({...ed,perguntas:e.target.value})}/></label>
      <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={ed.publicado} onChange={e=>setEd({...ed,publicado:e.target.checked})}/>Publicado para o grupo</label>
      <div className="flex gap-2"><button disabled={ocupado} className="btn btn-prim">Salvar</button><button type="button" className="btn btn-sec" onClick={()=>setEd(null)}>Cancelar</button></div>
    </form>}
    {carregando?<p className="suave">Carregando estudos…</p>:erro?<p>{erro}</p>:!dados?.estudos.length?<p className="cartao p-4 suave">Nenhum estudo disponível.</p>:
      dados.estudos.map(s=><article key={s.id} className="cartao p-4 space-y-2">
        <p className="rotulo">{dataCurta(s.data)}{!s.publicado&&' · Rascunho'}</p><h3 className="titulo text-lg">{s.titulo}</h3>
        {s.referencia&&<p className="text-acento text-sm">{s.referencia}</p>}
        {s.roteiro&&<p className="whitespace-pre-wrap">{s.roteiro}</p>}
        {s.perguntas&&<div><b className="text-sm">Perguntas</b><p className="whitespace-pre-wrap suave">{s.perguntas}</p></div>}
        <div className="flex flex-wrap gap-2">
          {s.curso_id&&<Link className="btn btn-sec btn-sm" href={'/cursos/'+s.curso_id+(s.aula_id?'/aula/'+s.aula_id:'')}>Abrir material</Link>}
          {gerir&&<button className="btn btn-sec btn-sm" onClick={()=>setEd(s)}>Editar</button>}
          {membro&&s.publicado&&<button className="btn btn-sec btn-sm" disabled={ocupado} onClick={()=>concluir(s.id,dados.concluidos.includes(s.id))}>
            {dados.concluidos.includes(s.id)?<><Check size={15}/>Concluído</>:'Marcar como concluído'}</button>}
        </div>
      </article>)}
  </section>;
}

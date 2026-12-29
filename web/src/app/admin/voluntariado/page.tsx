'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';
type O={id:string;titulo:string;setor:string;descricao:string;inicio:string;local:string;vagas:number;aberta:boolean};
type C={id:string;nome:string;status:string;criado_em:string};
const vazio={titulo:'',setor:'',descricao:'',inicio:'',local:'',vagas:1,aberta:false};
function dataLocal(iso:string) {const d=new Date(iso);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
export default function AdminVoluntariado() {
  const {toast}=useToast(); const [ed,setEd]=useState<(typeof vazio & {id?:string})|null>(null);
  const [selecionada,setSelecionada]=useState(''); const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro,recarregar}=useDados<O[]>('adm.oportunidades',async()=>{
    const {data,error}=await supabase().from('ibnm_oportunidades').select('*').order('inicio',{ascending:false});
    if(error)throw error;return data||[];
  });
  const lista=useDados<C[]>(selecionada?'adm.candidaturas.'+selecionada:null,async()=>{
    const {data,error}=await supabase().rpc('ibnm_candidaturas_lista',{p_oportunidade:selecionada});
    if(error)throw error;return data||[];
  });
  async function executar(fn:()=>PromiseLike<{error:unknown}>,msg:string) {
    setOcupado(true);try {const {error}=await fn();if(error)throw error;await recarregar();if(selecionada)await lista.recarregar();toast(msg);return true;}
    catch(e){toast(mensagemErro(e),'erro');return false;}finally{setOcupado(false);}
  }
  async function salvar(e:React.FormEvent) {
    e.preventDefault();if(!ed)return;
    const {id,...campos}=ed;
    const v={...campos,inicio:new Date(campos.inicio).toISOString(),vagas:Number(campos.vagas)};
    if(await executar(()=>id?supabase().from('ibnm_oportunidades').update(v).eq('id',id):supabase().from('ibnm_oportunidades').insert(v),'Oportunidade salva.'))setEd(null);
  }
  return <div className="space-y-4">
    <Cabecalho titulo="Voluntariado" sub="Publique oportunidades e revise inscrições." voltar={false} grande/>
    <button className="btn btn-prim" onClick={()=>setEd(vazio)}><Plus size={18}/>Nova oportunidade</button>
    {ed&&<form className="cartao p-4 space-y-3" onSubmit={salvar}>
      <h2 className="titulo text-lg">{ed.id?'Editar oportunidade':'Nova oportunidade'}</h2>
      {([['titulo','Título'],['setor','Ministério'],['local','Local'],['descricao','Descrição']] as const).map(([k,t])=><label key={k} className="block text-sm">{t}<input className="entrada w-full" required={k==='titulo'} value={ed[k]} onChange={e=>setEd({...ed,[k]:e.target.value})}/></label>)}
      <label className="block text-sm">Início<input required type="datetime-local" className="entrada w-full" value={ed.inicio} onChange={e=>setEd({...ed,inicio:e.target.value})}/></label>
      <label className="block text-sm">Vagas<input required type="number" min="1" max="1000" className="entrada w-full" value={ed.vagas} onChange={e=>setEd({...ed,vagas:Number(e.target.value)})}/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={ed.aberta} onChange={e=>setEd({...ed,aberta:e.target.checked})}/>Aberta para inscrições</label>
      <div className="flex gap-2"><button className="btn btn-prim" disabled={ocupado}>Salvar</button><button type="button" className="btn btn-sec" onClick={()=>setEd(null)}>Cancelar</button></div>
    </form>}
    {carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!dados?.length?<p className="cartao p-4 suave">Nenhuma oportunidade cadastrada.</p>:dados.map(o=><section key={o.id} className="cartao p-4 space-y-2">
      <h2 className="titulo text-xl">{o.titulo}</h2><p className="suave text-sm">{new Date(o.inicio).toLocaleString('pt-BR')} · {o.vagas} vagas · {o.aberta?'Aberta':'Fechada'}</p>
      <div className="flex flex-wrap gap-2"><button className="btn btn-sec btn-sm" onClick={()=>setEd({...o,inicio:dataLocal(o.inicio)})}>Editar</button>
        <button className="btn btn-sec btn-sm" onClick={()=>setSelecionada(selecionada===o.id?'':o.id)}>Inscrições</button></div>
      {selecionada===o.id&&<div className="divide-y divide-borda">{lista.carregando?<p>Carregando…</p>:lista.erro?<p>{lista.erro}</p>:!lista.dados?.length?<p className="suave text-sm">Nenhuma inscrição.</p>:lista.dados.map(c=><div key={c.id} className="py-2 flex flex-wrap gap-2 items-center">
        <span className="flex-1"><b>{c.nome}</b><small className="suave block">{c.status}</small></span>
        {c.status==='pendente'&&[true,false].map(v=><button key={String(v)} disabled={ocupado} className="btn btn-sec btn-sm" onClick={()=>executar(()=>supabase().rpc('ibnm_revisar_candidatura',{p_id:c.id,p_aprovar:v}),'Inscrição revisada.')}>{v?'Aprovar':'Recusar'}</button>)}
      </div>)}</div>}
    </section>)}
  </div>;
}

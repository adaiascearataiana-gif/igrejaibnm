'use client';
import { useState } from 'react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';
type P={id:string;texto:string;resposta:string;status:string;criado_em:string;evento_id:string|null};
export default function Moderacao(){
  const {toast}=useToast();const [filtro,setFiltro]=useState('pendente');const [ed,setEd]=useState<P|null>(null);const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro,recarregar}=useDados<P[]>('adm.perguntas.fila',async()=>{
    const {data,error}=await supabase().rpc('ibnm_perguntas_fila');if(error)throw error;return data||[];
  });
  async function salvar(status:string){
    if(!ed)return;setOcupado(true);
    try{const {error}=await supabase().rpc('ibnm_moderar_pergunta',{p_id:ed.id,p_status:status,p_resposta:ed.resposta});if(error)throw error;
      setEd(null);await recarregar();toast('Pergunta atualizada.');}
    catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  const lista=(dados||[]).filter(q=>!filtro||q.status===filtro);
  return <div className="space-y-4"><Cabecalho titulo="Moderação de perguntas" sub="Revise o conteúdo sem identificar quem enviou." voltar={false} grande/>
    <select className="entrada" aria-label="Filtrar perguntas" value={filtro} onChange={e=>{setFiltro(e.target.value);setEd(null);}}>
      <option value="pendente">Pendentes</option><option value="publicada">Publicadas</option><option value="recusada">Recusadas</option><option value="">Todas</option>
    </select>
    {carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!lista.length?<p className="cartao p-4 suave">Nenhuma pergunta nesta fila.</p>:
      lista.map(q=><article key={q.id} className="cartao p-4 space-y-2"><b>{q.texto}</b><p className="suave text-sm">{new Date(q.criado_em).toLocaleString('pt-BR')} · {q.status}</p>
        {ed?.id===q.id?<><label className="block text-sm">Resposta pública<textarea className="entrada w-full" maxLength={3000} rows={3} value={ed.resposta} onChange={e=>setEd({...ed,resposta:e.target.value})}/></label>
          <div className="flex flex-wrap gap-2">{[['publicada','Publicar'],['recusada','Recusar'],['pendente','Manter pendente']].map(([v,t])=><button key={v} disabled={ocupado} className="btn btn-sec btn-sm" onClick={()=>salvar(v)}>{t}</button>)}
            <button className="btn btn-fantasma btn-sm" onClick={()=>setEd(null)}>Cancelar</button></div></>:
          <><p className="suave text-sm">{q.resposta}</p><button className="btn btn-sec btn-sm" onClick={()=>setEd(q)}>Revisar</button></>}
      </article>)}
  </div>;
}

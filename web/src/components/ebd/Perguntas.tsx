'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Esqueleto } from '@/components/ui';
type Perg={id:string;texto:string;resposta:string;criado_em:string;evento_id:string|null};
export function Perguntas({evento}:{evento?:string}) {
  const {sessao}=useAuth(); const {toast}=useToast(); const [texto,setTexto]=useState(''); const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro}=useDados<Perg[]>('adm.perguntas.publicas.'+(evento||'todas'),async()=>{
    const {data,error}=await supabase().rpc('ibnm_perguntas_publicadas',{p_evento:evento||null});
    if(error)throw error;return data||[];
  });
  async function enviar(e:React.FormEvent) {
    e.preventDefault();setOcupado(true);
    try {const {error}=await supabase().rpc('ibnm_enviar_pergunta',{p_texto:texto.trim(),p_evento:evento||null});if(error)throw error;
      setTexto('');toast('Pergunta enviada para revisão.');}
    catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  return <div className="space-y-4">
    {sessao?<form className="cartao p-4 space-y-3" onSubmit={enviar}>
      <h2 className="titulo text-lg">Enviar pergunta</h2>
      <p className="suave text-sm">Seu nome não aparece para a comunidade ou para os moderadores. A conta é usada para limitar envios e desvinculada após 30 dias.</p>
      <textarea required minLength={10} maxLength={1000} rows={4} className="entrada w-full" value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Escreva sua pergunta" aria-label="Sua pergunta"/>
      <button className="btn btn-prim" disabled={ocupado||texto.trim().length<10}>Enviar para revisão</button>
    </form>:<Link href={'/entrar?voltar='+encodeURIComponent(evento?'/perguntas/'+evento:'/perguntas')} className="btn btn-sec">Entrar para enviar uma pergunta</Link>}
    <section className="space-y-3"><h2 className="titulo text-xl">Perguntas publicadas</h2>
      {carregando?<Esqueleto n={2}/>:erro?<p>{erro}</p>:!dados?.length?<p className="suave">Ainda não há perguntas publicadas.</p>:
        dados.map(q=><article key={q.id} className="cartao p-4"><b>{q.texto}</b>
          {q.resposta&&<p className="mt-3 suave whitespace-pre-wrap">{q.resposta}</p>}
          {q.evento_id&&<Link href={'/agenda/'+q.evento_id} className="text-acento text-sm block mt-2">Ver evento</Link>}</article>)}
    </section>
  </div>;
}

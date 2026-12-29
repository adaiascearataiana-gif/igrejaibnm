'use client';
import Link from 'next/link';
import { useState } from 'react';
import { HandHeart, CalendarDays, MapPin } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';
type O={id:string;titulo:string;setor:string;descricao:string;inicio:string;local:string;vagas:number};
type C={id:string;oportunidade_id:string;status:string};
const estados:Record<string,string>={pendente:'Aguardando aprovação',aprovada:'Aprovada',recusada:'Não aprovada',cancelada:'Cancelada'};
export default function Voluntariado() {
  const {sessao,pronto}=useAuth(); const {toast}=useToast(); const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro,recarregar}=useDados('adm.voluntariado.'+(sessao?.user.id||'visitante'),async()=>{
    const sb=supabase();
    const [o,c]=await Promise.all([sb.from('ibnm_oportunidades').select('*').eq('aberta',true).gt('inicio',new Date().toISOString()).order('inicio'),
      sessao?sb.from('ibnm_candidaturas').select('id,oportunidade_id,status').eq('user_id',sessao.user.id):Promise.resolve({data:[],error:null})]);
    if(o.error||c.error) throw o.error||c.error;
    const vagas=await sb.rpc('ibnm_vagas_ocupadas',{p_ids:(o.data||[]).map(x=>x.id)});
    if(vagas.error) throw vagas.error;
    return {o:(o.data||[]) as O[],c:(c.data||[]) as C[],ocupadas:Object.fromEntries((vagas.data||[]).map((x:{id:string;total:number})=>[x.id,Number(x.total)])) as Record<string,number>};
  });
  async function agir(nome:string,args:Record<string,unknown>) {
    setOcupado(true);
    try {const {error}=await supabase().rpc(nome,args);if(error)throw error;await recarregar();toast('Inscrição atualizada.');}
    catch(e){toast(mensagemErro(e),'erro');}finally{setOcupado(false);}
  }
  return <div className="space-y-4">
    <Cabecalho titulo="Oportunidades de servir" sub="Encontre uma oportunidade e acompanhe sua inscrição." grande/>
    <Link href="/servir" className="btn btn-sec btn-sm"><HandHeart size={17}/>Registrar interesse em um ministério</Link>
    {!pronto||carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!dados?.o.length?<p className="cartao p-4 suave">Nenhuma oportunidade aberta no momento.</p>:
      dados.o.map(o=>{
        const c=dados.c.find(x=>x.oportunidade_id===o.id); const livres=Math.max(0,o.vagas-(dados.ocupadas[o.id]||0));
        return <article key={o.id} className="cartao p-4 space-y-2">
          <span className="chip">{o.setor||'Ministério'}</span><h2 className="titulo text-xl">{o.titulo}</h2>
          <p className="suave text-sm flex items-center gap-2"><CalendarDays size={16}/>{new Date(o.inicio).toLocaleString('pt-BR')}</p>
          {o.local&&<p className="suave text-sm flex items-center gap-2"><MapPin size={16}/>{o.local}</p>}
          <p>{o.descricao}</p><p className="suave text-sm">{livres} vaga(s) disponível(is)</p>
          {c&&<p className="font-semibold text-sm">{estados[c.status]||c.status}</p>}
          {c&&['pendente','aprovada'].includes(c.status)?<button className="btn btn-sec btn-sm" disabled={ocupado} onClick={()=>agir('ibnm_cancelar_candidatura',{p_id:c.id})}>Cancelar inscrição</button>:
            !sessao?<Link href="/entrar?voltar=/voluntariado" className="btn btn-prim btn-sm">Entrar para participar</Link>:
            c?.status==='recusada'?null:<button className="btn btn-prim btn-sm" disabled={ocupado||!livres} onClick={()=>agir('ibnm_candidatar',{p_oportunidade:o.id})}>Inscrever-me</button>}
        </article>;
      })}
    {!!dados?.c.some(c=>!dados.o.some(o=>o.id===c.oportunidade_id))&&<p className="suave text-sm">Algumas inscrições são de oportunidades já encerradas.</p>}
  </div>;
}

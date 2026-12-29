'use client';
import Link from 'next/link';
import { GraduationCap, ArrowUpRight } from 'lucide-react';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';
type Sala={id:string;nome:string;descricao:string;faixa:string;local:string;ativo:boolean};
export default function Ebd() {
  const {sessao,pronto,pode}=useAuth();
  const {dados,carregando,erro}=useDados(sessao?'adm.ebd.pessoal.'+sessao.user.id:null,async()=>{
    const sb=supabase();
    const [s,m]=await Promise.all([sb.from('ibnm_ebd_salas').select('*').eq('ativo',true).order('ordem'),sb.from('ibnm_ebd_matriculas').select('sala_id,papel,status').eq('user_id',sessao!.user.id)]);
    if(s.error||m.error) throw s.error||m.error;
    return {salas:(s.data||[]) as Sala[],mat:m.data||[]};
  });
  return <RequerLogin titulo="Escola Bíblica"><div className="space-y-4">
    <Cabecalho titulo="Escola Bíblica" sub="Suas salas e encontros de estudo." grande/>
    {pode('ebd')&&<Link href="/admin/ebd" className="btn btn-sec"><GraduationCap size={18}/>Administrar EBD</Link>}
    {!pronto||carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!dados?.salas.length?<p className="cartao p-4 suave">Nenhuma sala ativa no momento.</p>:
      <div className="space-y-3">{dados.salas.map(s=>{
        const m=dados.mat.find(x=>x.sala_id===s.id&&x.status==='ativo');
        return <div key={s.id} className="cartao p-4"><h2 className="titulo text-xl">{s.nome}</h2><p className="suave text-sm">{[s.faixa,s.local].filter(Boolean).join(' · ')}</p>
          {s.descricao&&<p className="mt-2">{s.descricao}</p>}
          {m&&<span className="chip mt-2">{m.papel==='professor'?'Professor':'Matriculado'}</span>}
          {(pode('ebd')||m?.papel==='professor')?<Link href={'/ebd/sala/'+s.id} className="btn btn-sec btn-sm mt-3">Gerenciar sala <ArrowUpRight size={15}/></Link>:
            m&&<Link href={'/ebd/sala/'+s.id} className="btn btn-sec btn-sm mt-3">Ver encontros</Link>}
        </div>;
      })}</div>}
  </div></RequerLogin>;
}

'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { Cabecalho, Esqueleto } from '@/components/ui';

type Registro = { id: number; tabela: string; operacao: string; registro: string | null; ator: string | null; em: string };
const TAM = 30;
const nomes: Record<string,string> = { INSERT:'Criação', UPDATE:'Alteração', DELETE:'Exclusão' };
export default function Auditoria() {
  const [pagina,setPagina] = useState(0);
  const [op,setOp] = useState('');
  const { dados, carregando, erro, recarregar } = useDados('adm.auditoria.'+pagina+'.'+op, async () => {
    let q = supabase().from('ibnm_auditoria').select('*',{ count:'exact' }).order('em',{ascending:false}).order('id',{ascending:false}).range(pagina*TAM,(pagina+1)*TAM-1);
    if (op) q=q.eq('operacao',op);
    const {data,error,count}=await q;
    if(error) throw error;
    const registros=(data||[]) as Registro[];
    const ids=[...new Set(registros.map(r=>r.ator).filter((x):x is string=>!!x))];
    const perfis=ids.length ? await supabase().from('ibnm_perfis').select('id,nome').in('id',ids) : {data:[],error:null};
    return { registros, total:count||0, pessoas:Object.fromEntries((perfis.data||[]).map(p=>[p.id,p.nome])) as Record<string,string> };
  });
  return <div className="space-y-4">
    <Cabecalho titulo="Auditoria" sub="Histórico de mudanças administrativas. O conteúdo dos registros pessoais não é copiado." voltar={false} grande />
    <div className="flex flex-wrap gap-2 items-center">
      <select className="entrada" value={op} onChange={e=>{setOp(e.target.value);setPagina(0);}} aria-label="Filtrar operação">
        <option value="">Todas as operações</option>{Object.entries(nomes).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <button className="btn btn-sec btn-sm" onClick={()=>recarregar()}>Atualizar</button>
    </div>
    {carregando ? <Esqueleto n={3}/> : erro ? <p className="suave">{erro}</p> : !dados?.registros.length ? <p className="cartao p-4 suave">Nenhuma alteração registrada neste período.</p> :
      <div className="cartao divide-y divide-borda">{dados.registros.map(r=><div key={r.id} className="p-4 flex gap-3 items-start">
        <History size={19} className="text-acento flex-none mt-1"/>
        <div className="min-w-0"><b>{nomes[r.operacao]||r.operacao} · {r.tabela.replace(/^ibnm_/,'').replaceAll('_',' ')}</b>
          <p className="suave text-sm">{new Date(r.em).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'})} · {r.ator ? dados.pessoas[r.ator] || 'Conta identificada' : 'Sistema'}</p>
          {r.registro && <small className="suave break-all">Registro {r.registro}</small>}
        </div>
      </div>)}</div>}
    <div className="flex items-center justify-between">
      <button className="btn btn-sec btn-sm" disabled={!pagina} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={16}/>Anterior</button>
      <span className="suave text-sm">Página {pagina+1}</span>
      <button className="btn btn-sec btn-sm" disabled={!dados || (pagina+1)*TAM>=dados.total} onClick={()=>setPagina(p=>p+1)}>Próxima<ChevronRight size={16}/></button>
    </div>
  </div>;
}

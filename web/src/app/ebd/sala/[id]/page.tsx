'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { Cabecalho, Esqueleto } from '@/components/ui';
import { hojeISO, dataCurta } from '@/lib/datas';

type Sala={id:string;nome:string;local:string;descricao:string};
type Mat={id:string;user_id:string|null;nome:string;papel:string;status:string};
type Aula={id:string;data:string;tema:string;professor:string;observacao:string};
type Pres={aula_id:string;matricula_id:string;presente:boolean};
export default function SalaEbd() {
  const {id}=useParams<{id:string}>();
  const {sessao,pronto,pode}=useAuth(); const {toast}=useToast();
  const [aula,setAula]=useState({data:hojeISO(),tema:'',professor:'',observacao:''});
  const [mat,setMat]=useState({nome:'',user_id:null as string|null,papel:'aluno'});
  const [busca,setBusca]=useState('');
  const [aulaAtiva,setAulaAtiva]=useState('');
  const [ocupado,setOcupado]=useState(false);
  const {dados,carregando,erro,recarregar}=useDados(sessao?'adm.ebd.sala.'+id+'.'+sessao.user.id:null,async()=>{
    const sb=supabase();
    const [s,g]=await Promise.all([sb.from('ibnm_ebd_salas').select('*').eq('id',id).maybeSingle(),sb.rpc('ibnm_ebd_gestor',{p_sala:id})]);
    if(s.error||g.error) throw s.error||g.error;
    if(!s.data) return null;
    const [m,a]=await Promise.all([sb.from('ibnm_ebd_matriculas').select('id,user_id,nome,papel,status').eq('sala_id',id).order('nome'),
      sb.from('ibnm_ebd_aulas').select('id,data,tema,professor,observacao').eq('sala_id',id).order('data',{ascending:false})]);
    if(m.error||a.error) throw m.error||a.error;
    const ids=(a.data||[]).map(x=>x.id);
    const p=ids.length?await sb.from('ibnm_ebd_presencas').select('*').in('aula_id',ids):{data:[],error:null};
    if(p.error) throw p.error;
    return {sala:s.data as Sala,gestor:g.data===true,mat:(m.data||[]) as Mat[],aulas:(a.data||[]) as Aula[],pres:(p.data||[]) as Pres[]};
  });
  const {dados:pessoas}=useDados<{id:string;nome:string}[]>(pode('ebd')&&busca.trim().length>=2?'adm.ebd.busca.'+busca.trim():null,async()=>{
    const {data,error}=await supabase().rpc('ibnm_ebd_buscar_perfis',{p_busca:busca.trim()});
    if(error) throw error; return data||[];
  });
  async function executar(fn:()=>PromiseLike<{error:unknown}>,msg:string) {
    setOcupado(true);
    try {const {error}=await fn(); if(error) throw error; await recarregar(); toast(msg); return true;}
    catch(e){toast(mensagemErro(e),'erro');return false;} finally{setOcupado(false);}
  }
  const criarAula=async(e:React.FormEvent)=>{
    e.preventDefault(); if(!aula.tema.trim()) return;
    if(await executar(()=>supabase().from('ibnm_ebd_aulas').insert({...aula,sala_id:id,criado_por:sessao?.user.id}),'Encontro criado.')) setAula({data:hojeISO(),tema:'',professor:'',observacao:''});
  };
  const criarMat=async(e:React.FormEvent)=>{
    e.preventDefault(); if(!mat.nome.trim()) return;
    if(await executar(()=>supabase().from('ibnm_ebd_matriculas').insert({...mat,sala_id:id,status:'ativo',criado_por:sessao?.user.id}),'Matrícula criada.')) {
      setMat({nome:'',user_id:null,papel:'aluno'});setBusca('');
    }
  };
  const selecionarAula=aulaAtiva||dados?.aulas[0]?.id||'';
  return <RequerLogin titulo="Sala da EBD"><div className="space-y-4">
    {!pronto||carregando?<Esqueleto n={3}/>:erro?<p>{erro}</p>:!dados?<p>Sala indisponível.</p>:<>
      <Cabecalho titulo={dados.sala.nome} sub={dados.sala.local||dados.sala.descricao||'Sala da Escola Bíblica'} grande/>
      <section className="cartao p-4 space-y-2"><h2 className="titulo text-xl">Encontros</h2>
        {!dados.aulas.length&&<p className="suave">Nenhum encontro cadastrado.</p>}
        {dados.aulas.map(a=><div key={a.id} className="border-b border-borda py-2"><b>{a.tema||'Encontro'}</b>
          <p className="suave text-sm">{dataCurta(a.data)} · {a.professor}</p>
          {a.observacao&&<p className="text-sm">{a.observacao}</p>}
          {!dados.gestor&&dados.pres.filter(p=>p.aula_id===a.id).map(p=><span key={p.matricula_id} className="chip">{p.presente?'Presente':'Ausente'}</span>)}
        </div>)}
      </section>
      {dados.gestor&&<>
        <form className="cartao p-4 space-y-3" onSubmit={criarAula}><h2 className="titulo text-lg">Novo encontro</h2>
          <label className="block text-sm">Data<input required type="date" className="entrada w-full" value={aula.data} onChange={e=>setAula({...aula,data:e.target.value})}/></label>
          {([['tema','Tema'],['professor','Professor'],['observacao','Observações']] as const).map(([k,t])=><label className="block text-sm" key={k}>{t}
            <input required={k==='tema'} className="entrada w-full" value={aula[k]} onChange={e=>setAula({...aula,[k]:e.target.value})}/></label>)}
          <button className="btn btn-prim" disabled={ocupado}>Criar encontro</button>
        </form>
        <form className="cartao p-4 space-y-3" onSubmit={criarMat}><h2 className="titulo text-lg">Nova matrícula</h2>
          {pode('ebd')&&<div><label className="block text-sm">Buscar conta cadastrada<input className="entrada w-full" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Digite o nome"/></label>
            {busca.length>=2&&pessoas?.map(p=><button type="button" key={p.id} className="btn btn-fantasma btn-sm" onClick={()=>{setMat({...mat,nome:p.nome,user_id:p.id});setBusca('');}}>{p.nome}</button>)}</div>}
          <label className="block text-sm">Nome<input required className="entrada w-full" value={mat.nome} onChange={e=>setMat({...mat,nome:e.target.value,user_id:null})}/></label>
          {mat.user_id&&<span className="chip">Conta vinculada</span>}
          <label className="block text-sm">Papel<select className="entrada w-full" value={mat.papel} onChange={e=>setMat({...mat,papel:e.target.value})}><option value="aluno">Aluno</option><option value="professor">Professor</option></select></label>
          <button className="btn btn-prim" disabled={ocupado}>Matricular</button>
        </form>
        <section className="cartao p-4 space-y-3"><h2 className="titulo text-lg">Matrículas</h2>
          {dados.mat.map(m=><div key={m.id} className="flex items-center gap-2 border-b border-borda py-2"><span className="flex-1"><b>{m.nome}</b><small className="suave block">{m.papel} · {m.status}</small></span>
            <button className="btn btn-sec btn-sm" disabled={ocupado} onClick={()=>executar(()=>supabase().from('ibnm_ebd_matriculas').update({status:m.status==='ativo'?'inativo':'ativo'}).eq('id',m.id),'Matrícula atualizada.')}>{m.status==='ativo'?'Inativar':'Ativar'}</button></div>)}
        </section>
        <section className="cartao p-4 space-y-3"><h2 className="titulo text-lg">Chamada</h2>
          <select className="entrada w-full" aria-label="Selecionar encontro" value={selecionarAula} onChange={e=>setAulaAtiva(e.target.value)}>
            {!dados.aulas.length&&<option value="">Crie um encontro primeiro</option>}
            {dados.aulas.map(a=><option key={a.id} value={a.id}>{dataCurta(a.data)} · {a.tema}</option>)}
          </select>
          {selecionarAula&&dados.mat.filter(m=>m.status==='ativo').map(m=>{
            const p=dados.pres.find(x=>x.aula_id===selecionarAula&&x.matricula_id===m.id);
            return <div key={m.id} className="flex flex-wrap items-center gap-2 border-b border-borda py-2"><b className="flex-1">{m.nome}</b>
              {[true,false].map(v=><button key={String(v)} disabled={ocupado} className={'btn btn-sm '+(p?.presente===v?'btn-prim':'btn-sec')}
                onClick={()=>executar(()=>supabase().from('ibnm_ebd_presencas').upsert({aula_id:selecionarAula,matricula_id:m.id,presente:v},{onConflict:'aula_id,matricula_id'}),'Chamada salva.')}>{v?'Presente':'Ausente'}</button>)}</div>;
          })}
        </section>
      </>}
    </>}
  </div></RequerLogin>;
}

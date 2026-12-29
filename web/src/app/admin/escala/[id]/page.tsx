'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2, Check, RefreshCw, Share2, AlertTriangle } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, horaCurta } from '@/lib/datas';
import { Cabecalho, Entrada, Esqueleto, Folha, Botao, Campo, Avatar } from '@/components/ui';

type P = { id:string; user_id:string|null; nome:string; funcao:string; confirmado:boolean|null; pediu_troca:boolean };
type C = { id:string; nome:string; ministerio:string; disponibilidade:string; outra_no_dia:boolean; sobreposicao:boolean|null };
const rotulos:Record<string,string>={nao_informada:'Disponibilidade não informada',disponivel:'Disponível',bloqueada:'Data indisponível',fora_horario:'Fora do horário informado'};
export default function PaginaEscala() {
  const {id}=useParams<{id:string}>();const {toast}=useToast();
  const [add,setAdd]=useState(false);const [q,setQ]=useState('');const [termo,setTermo]=useState('');
  const [ed,setEd]=useState<{titulo:string;data:string;hora:string;duracao:string;publicado:boolean}|null>(null);
  const [funcao,setFuncao]=useState('');const [livre,setLivre]=useState('');const [ocupado,setOcupado]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setTermo(q.trim()),300);return ()=>clearTimeout(t);},[q]);
  const {dados,carregando,erro,recarregar}=useDados('adm.escala.'+id,async()=>{
    const sb=supabase();
    const [e,p]=await Promise.all([sb.from('ibnm_escalas').select('*').eq('id',id).maybeSingle(),
      sb.from('ibnm_escala_pessoas').select('*').eq('escala_id',id).order('criado_em')]);
    if(e.error||p.error)throw e.error||p.error;
    return {esc:e.data,pessoas:(p.data||[]) as P[]};
  });
  const candidatos=useDados<C[]>(add&&termo.length>=2&&termo===q.trim()?'adm.escala.busca.'+id+'.'+termo:null,async()=>{
    const {data,error}=await supabase().rpc('ibnm_escala_candidatos',{p_escala:id,p_busca:termo});
    if(error)throw error;return data||[];
  });
  const erroToast=(e:unknown)=>toast(mensagemErro(e),'erro');
  async function adicionar(c?:C) {
    const nome=c?.nome||livre.trim();if(!nome)return;
    if(c&&(c.sobreposicao||c.outra_no_dia||['bloqueada','fora_horario'].includes(c.disponibilidade))) {
      if(!confirm('Há uma indicação de conflito ou indisponibilidade. Deseja escalar mesmo assim?'))return;
    }
    setOcupado(true);
    try {
      const {error}=await supabase().from('ibnm_escala_pessoas').insert({escala_id:id,user_id:c?.id||null,nome,funcao:funcao.trim()});
      if(error)throw error;setLivre('');setQ('');await recarregar();toast('Pessoa adicionada à escala.');
    }catch(e){erroToast(e);}finally{setOcupado(false);}
  }
  async function remover(p:P) {
    if(!confirm('Remover esta pessoa da escala?'))return;
    const {error}=await supabase().from('ibnm_escala_pessoas').delete().eq('id',p.id);
    if(error)erroToast(error);else await recarregar();
  }
  async function resolverTroca(p:P) {
    const {error}=await supabase().from('ibnm_escala_pessoas').update({pediu_troca:false,confirmado:null}).eq('id',p.id);
    if(error)erroToast(error);else await recarregar();
  }
  async function salvarEdicao(e:React.FormEvent) {
    e.preventDefault();if(!ed)return;setOcupado(true);
    try {
      const {error}=await supabase().from('ibnm_escalas').update({titulo:ed.titulo.trim(),data:ed.data,hora:ed.hora||null,duracao_min:ed.duracao?Number(ed.duracao):null,publicado:ed.publicado}).eq('id',id);
      if(error)throw error;setEd(null);await recarregar();toast('Escala atualizada.');
    }catch(e){erroToast(e);}finally{setOcupado(false);}
  }
  async function compartilhar() {
    if(!dados?.esc)return;
    const t=dados.esc.titulo+'\n'+dataLonga(dados.esc.data)+(dados.esc.hora?' às '+horaCurta(dados.esc.hora):'')+'\n\n'+
      dados.pessoas.map(p=>'• '+p.nome+(p.funcao?' — '+p.funcao:'')).join('\n');
    if(navigator.share){try{await navigator.share({text:t});}catch{/* cancelado */}}
    else {try{await navigator.clipboard.writeText(t);toast('Copiado!');}catch(e){erroToast(e);}}
  }
  if(carregando&&!dados)return <Esqueleto n={4} altura={56}/>;
  if(erro||!dados?.esc)return <p className="suave">{erro||'Escala não encontrada.'}</p>;
  const conf=dados.pessoas.filter(p=>p.confirmado).length;
  return <div>
    <Cabecalho titulo={dados.esc.titulo} sub={dataLonga(dados.esc.data)+(dados.esc.hora?' · '+horaCurta(dados.esc.hora):'')+' · '+conf+'/'+dados.pessoas.length+' confirmados'} voltar={false}
      direita={<div className="flex gap-1"><button className="btn btn-icone btn-sec" onClick={compartilhar} aria-label="Compartilhar"><Share2 size={16}/></button>
        <Botao tamanho="sm" onClick={()=>setAdd(true)}><Plus size={16}/>Escalar</Botao></div>}/>
    <button className="btn btn-sec btn-sm mb-3" onClick={()=>setEd({titulo:dados.esc.titulo,data:dados.esc.data,hora:(dados.esc.hora||'').slice(0,5),duracao:String(dados.esc.duracao_min||''),publicado:!!dados.esc.publicado})}>Editar escala</button>
    {ed&&<form className="cartao p-4 mb-4 space-y-3" onSubmit={salvarEdicao}>
      <label className="block text-sm">Título<input required className="entrada" value={ed.titulo} onChange={e=>setEd({...ed,titulo:e.target.value})}/></label>
      <label className="block text-sm">Data<input required type="date" className="entrada" value={ed.data} onChange={e=>setEd({...ed,data:e.target.value})}/></label>
      <label className="block text-sm">Hora<input type="time" className="entrada" value={ed.hora} onChange={e=>setEd({...ed,hora:e.target.value})}/></label>
      <label className="block text-sm">Duração em minutos<input type="number" min="1" max="1440" className="entrada" value={ed.duracao} onChange={e=>setEd({...ed,duracao:e.target.value})}/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={ed.publicado} onChange={e=>setEd({...ed,publicado:e.target.checked})}/>Publicada</label>
      <div className="flex gap-2"><button className="btn btn-prim" disabled={ocupado}>Salvar</button><button type="button" className="btn btn-sec" onClick={()=>setEd(null)}>Cancelar</button></div>
    </form>}
    {!dados.pessoas.length?<p className="suave text-center py-8">Ninguém escalado ainda.</p>:<div className="cartao divide-y divide-borda">{dados.pessoas.map(p=><div key={p.id} className="flex items-center gap-3 px-4 py-3">
      <Avatar nome={p.nome} tamanho={36}/><div className="flex-1 min-w-0"><b className="block truncate">{p.nome}</b><small className="suave">{p.funcao||'Equipe'}{!p.user_id&&' · sem conta'}</small></div>
      {p.pediu_troca?<button className="chip chip-ouro" onClick={()=>resolverTroca(p)}><RefreshCw size={12}/>troca</button>:p.confirmado?<span className="chip"><Check size={12}/>ok</span>:<span className="chip chip-neutro">aguardando</span>}
      <button className="btn btn-icone btn-fantasma text-perigo" onClick={()=>remover(p)} aria-label={'Remover '+p.nome}><Trash2 size={14}/></button>
    </div>)}</div>}
    <Folha aberta={add} aoFechar={()=>setAdd(false)} titulo="Escalar pessoa">
      <Campo rotulo="Função"><Entrada value={funcao} onChange={e=>setFuncao(e.target.value)} placeholder="Vocal, Recepção, Som…"/></Campo>
      <Campo rotulo="Buscar membro"><Entrada value={q} onChange={e=>setQ(e.target.value)} placeholder="Digite pelo menos 2 letras"/></Campo>
      <div className="max-h-[40vh] overflow-y-auto divide-y divide-borda mb-3">
        {candidatos.erro&&<p>{candidatos.erro}</p>}
        {termo.length>=2&&termo===q.trim()&&candidatos.carregando&&<p className="suave">Buscando…</p>}
        {candidatos.dados?.map(c=><button key={c.id} disabled={ocupado} className="w-full flex items-center gap-2 py-2 text-left" onClick={()=>adicionar(c)}>
          <Avatar nome={c.nome} tamanho={30}/><span className="flex-1"><b className="block text-sm">{c.nome}</b>
            <small className="suave block">{rotulos[c.disponibilidade]||c.disponibilidade}</small>
            {(c.outra_no_dia||c.sobreposicao)&&<small className="flex gap-1 items-center text-acento"><AlertTriangle size={13}/>{c.sobreposicao?'Horários sobrepostos':'Outra escala no dia'}</small>}
          </span><Plus size={16}/></button>)}
      </div>
      <Campo rotulo="Ou nome avulso (sem conta)"><div className="flex gap-2"><Entrada value={livre} onChange={e=>setLivre(e.target.value)}/><Botao variante="sec" onClick={()=>adicionar()}>Adicionar</Botao></div></Campo>
    </Folha>
  </div>;
}

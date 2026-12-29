'use client';
import { useEffect, useRef, useState } from 'react';
import { Activity, Play, Pause, RefreshCw } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { useRadio } from '@/hooks/useRadio';
import { supabase, mensagemErro } from '@/lib/supabase';
type Faixa={id:string;titulo:string;url:string;duracao_seg:number;ativo:boolean};
type Resultado={estado:'testando'|'ok'|'erro';duracao?:number;mensagem?:string};
const tempo=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
export function DiagnosticoRadio() {
  const [aberto,setAberto]=useState(false);const [busca,setBusca]=useState('');const [termoBusca,setTermoBusca]=useState('');
  const [resultados,setResultados]=useState<Record<string,Resultado>>({});
  const [selecionada,setSelecionada]=useState('');const [tocando,setTocando]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setTermoBusca(busca.trim()),300);return ()=>clearTimeout(t);},[busca]);
  const audio=useRef<HTMLAudioElement|null>(null);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const {toast}=useToast();const radio=useRadio();
  const {dados,carregando,erro,recarregar}=useDados<Faixa[]>(aberto?'adm.radio.diagnostico.'+termoBusca:null,async()=>{
    let q=supabase().from('ibnm_radio_musicas').select('id,titulo,url,duracao_seg,ativo').order('titulo').limit(100);
    const termo=termoBusca.replace(/[%_]/g,'');if(termo)q=q.ilike('titulo','%'+termo+'%');
    const {data,error}=await q;if(error)throw error;return data||[];
  });
  function limpar() {
    if(timer.current)clearTimeout(timer.current);
    if(audio.current){audio.current.onloadedmetadata=null;audio.current.onerror=null;audio.current.onplay=null;audio.current.onpause=null;audio.current.pause();audio.current.removeAttribute('src');audio.current.load();audio.current=null;}
  }
  useEffect(()=>()=>limpar(),[]);
  function testar(f:Faixa) {
    limpar();setTocando(false);setSelecionada(f.id);
    const atualizar=(r:Resultado)=>setResultados(v=>({...v,[f.id]:r}));
    if(!/^https:\/\//i.test(f.url)){atualizar({estado:'erro',mensagem:'A faixa precisa de um endereço HTTPS.'});return;}
    atualizar({estado:'testando'});
    const a=new Audio();audio.current=a;a.preload='metadata';
    a.onloadedmetadata=()=>{
      if(timer.current)clearTimeout(timer.current);
      const d=a.duration;
      if(!Number.isFinite(d)||d<=0||d>86400){atualizar({estado:'erro',mensagem:'Duração indisponível ou inválida.'});return;}
      atualizar({estado:'ok',duracao:Math.round(d)});
    };
    a.onerror=()=>{if(timer.current)clearTimeout(timer.current);atualizar({estado:'erro',mensagem:'Não foi possível abrir o áudio.'});setTocando(false);};
    a.onplay=()=>setTocando(true);a.onpause=()=>setTocando(false);
    timer.current=setTimeout(()=>{atualizar({estado:'erro',mensagem:'A resposta demorou demais. Tente novamente.'});limpar();},15000);
    a.src=f.url;a.load();
  }
  async function ouvir() {
    const a=audio.current;if(!a)return;
    if(!a.paused){a.pause();return;}
    radio.pausar();
    try{await a.play();}catch{toast('Não foi possível reproduzir esta faixa.','erro');}
  }
  async function corrigir(f:Faixa,d:number) {
    const {error}=await supabase().from('ibnm_radio_musicas').update({duracao_seg:d}).eq('id',f.id);
    if(error)toast(mensagemErro(error),'erro');else{toast('Duração atualizada.');await recarregar();}
  }
  return <section className="cartao p-4 space-y-3">
    <button className="flex w-full items-center gap-2 text-left" onClick={()=>{if(aberto){limpar();setTocando(false);setSelecionada('');}setAberto(!aberto);}} aria-expanded={aberto}>
      <Activity size={21} className="text-acento"/><span className="flex-1 titulo text-xl">Diagnóstico de áudio</span><span className="btn btn-sec btn-sm">{aberto?'Fechar':'Abrir'}</span>
    </button>
    {aberto&&<>
      <p className="suave text-sm">Teste uma faixa para conferir se o áudio abre e comparar a duração. O teste carrega o endereço cadastrado no navegador.</p>
      <input className="entrada" placeholder="Buscar faixa" value={busca} onChange={e=>setBusca(e.target.value)} aria-label="Buscar faixa"/>
      {carregando?<p className="suave">Carregando…</p>:erro?<p>{erro}</p>:!dados?.length?<p className="suave">Nenhuma faixa encontrada.</p>:
        <div className="divide-y divide-borda">{dados.map(f=>{
          const r=resultados[f.id];const diferente=r?.duracao!==undefined&&Math.abs(r.duracao-f.duracao_seg)>3;
          return <div key={f.id} className="py-3 flex flex-wrap gap-2 items-center">
            <div className="flex-1 min-w-40"><b>{f.titulo}</b><small className="suave block">Cadastrada {tempo(f.duracao_seg)}{!f.ativo&&' · Inativa'}</small>
              {r&&<small className={r.estado==='erro'?'text-perigo':'suave'}>{r.estado==='testando'?'Testando…':r.estado==='erro'?r.mensagem:'Medida '+tempo(r.duracao||0)+(diferente?' · Divergente':' · OK')}</small>}</div>
            <button className="btn btn-sec btn-sm" onClick={()=>testar(f)}><RefreshCw size={15}/>Testar</button>
            {selecionada===f.id&&r?.estado==='ok'&&<button className="btn btn-sec btn-sm" onClick={ouvir}>{tocando?<Pause size={15}/>:<Play size={15}/>} {tocando?'Pausar':'Ouvir'}</button>}
            {diferente&&r?.duracao&&<button className="btn btn-prim btn-sm" onClick={()=>corrigir(f,r.duracao!)}>Usar duração medida</button>}
          </div>;
        })}</div>}
    </>}
  </section>;
}

'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2, Check, RefreshCw, Share2 } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, horaCurta } from '@/lib/datas';
import { Cabecalho, Entrada, Esqueleto, Folha, Botao, Campo, Avatar } from '@/components/ui';

type P = { id: string; user_id: string | null; nome: string; funcao: string; confirmado: boolean | null; pediu_troca: boolean };
type Perfil = { id: string; nome: string; foto_url: string | null; ministerio: string };
export default function PaginaEscala() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast(); const [add, setAdd] = useState(false); const [q, setQ] = useState(''); const [funcao, setFuncao] = useState(''); const [livre, setLivre] = useState('');
  const { dados, carregando, recarregar } = useDados(`adm.escala.${id}`, async () => {
    const sb = supabase(); const [e, p, perfis] = await Promise.all([sb.from('ibnm_escalas').select('*').eq('id', id).maybeSingle(), sb.from('ibnm_escala_pessoas').select('*').eq('escala_id', id).order('criado_em'), sb.from('ibnm_perfis').select('id,nome,foto_url,ministerio').order('nome').limit(2000)]);
    return { esc: e.data, pessoas: (p.data || []) as P[], perfis: (perfis.data || []) as Perfil[] };
  });
  const erro = (e: unknown) => toast(mensagemErro(e), 'erro');
  const adicionar = async (perfil?: Perfil) => {
    const nome = perfil ? perfil.nome : livre.trim(); if (!nome) return;
    const { error } = await supabase().from('ibnm_escala_pessoas').insert({ escala_id: id, user_id: perfil?.id || null, nome, funcao: funcao.trim() }); if (error) return erro(error);
    setLivre(''); recarregar();
  };
  const remover = async (p: P) => { const { error } = await supabase().from('ibnm_escala_pessoas').delete().eq('id', p.id); if (error) return erro(error); recarregar(); };
  const resolverTroca = async (p: P) => { const { error } = await supabase().from('ibnm_escala_pessoas').update({ pediu_troca: false, confirmado: null }).eq('id', p.id); if (error) return erro(error); recarregar(); };
  const compartilhar = async () => { if (!dados?.esc) return; const t = `🗓️ *${dados.esc.titulo}*\n${dataLonga(dados.esc.data)}${dados.esc.hora ? ' às ' + horaCurta(dados.esc.hora) : ''}\n\n${dados.pessoas.map((p) => `• ${p.nome}${p.funcao ? ' — ' + p.funcao : ''}`).join('\n')}${dados.esc.observacao ? '\n\n' + dados.esc.observacao : ''}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };
  if (carregando && !dados) return <Esqueleto n={4} altura={56} />;
  if (!dados?.esc) return <p className="suave">Escala não encontrada.</p>;
  const ja = new Set(dados.pessoas.map((p) => p.user_id)); const lista = dados.perfis.filter((p) => !ja.has(p.id) && (!q || p.nome.toLowerCase().includes(q.toLowerCase()))).slice(0, 50);
  const conf = dados.pessoas.filter((p) => p.confirmado).length;
  return (
    <div>
      <Cabecalho titulo={`🗓️ ${dados.esc.titulo}`} sub={`${dataLonga(dados.esc.data)}${dados.esc.hora ? ' · ' + horaCurta(dados.esc.hora) : ''} · ${conf}/${dados.pessoas.length} confirmados`} voltar={false} direita={<div className="flex gap-1"><button className="btn btn-icone btn-sec" onClick={compartilhar} aria-label="Compartilhar"><Share2 size={16} /></button><Botao tamanho="sm" onClick={() => setAdd(true)}><Plus size={16} />Escalar</Botao></div>} />
      {!dados.pessoas.length ? <p className="suave text-sm text-center py-8">Ninguém escalado ainda.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{dados.pessoas.map((p) => (
        <div key={p.id} className="flex items-center gap-3 px-4 py-3"><Avatar nome={p.nome} tamanho={36} /><div className="flex-1 min-w-0"><b className="font-semibold text-sm block truncate">{p.nome}</b><small className="suave text-xs">{p.funcao || 'Equipe'}{!p.user_id && ' · sem conta no app'}</small></div>
          {p.pediu_troca ? <button className="chip chip-ouro" onClick={() => resolverTroca(p)}><RefreshCw size={12} />troca</button> : p.confirmado ? <span className="chip"><Check size={12} />ok</span> : <span className="chip chip-neutro">aguardando</span>}
          <button className="btn btn-icone btn-fantasma text-perigo" onClick={() => remover(p)} aria-label="Remover"><Trash2 size={14} /></button></div>))}</div>}
      <Folha aberta={add} aoFechar={() => setAdd(false)} titulo="Escalar pessoa">
        <Campo rotulo="Função"><Entrada value={funcao} onChange={(e) => setFuncao(e.target.value)} placeholder="Vocal, Teclado, Recepção…" list="funcoes" /><datalist id="funcoes">{['Vocal', 'Violão', 'Teclado', 'Bateria', 'Baixo', 'Guitarra', 'Som', 'Projeção', 'Recepção', 'Diácono', 'Kids', 'Pregação', 'Oração'].map((f) => <option key={f} value={f} />)}</datalist></Campo>
        <Campo rotulo="Buscar membro"><Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome…" /></Campo>
        <div className="max-h-[40vh] overflow-y-auto divide-y divide-borda mb-3">{lista.map((p) => <button key={p.id} className="w-full flex items-center gap-2 py-2 text-left" onClick={() => adicionar(p)}><Avatar nome={p.nome} foto={p.foto_url || undefined} tamanho={30} /><div className="min-w-0 flex-1"><b className="font-semibold text-sm block truncate">{p.nome}</b>{p.ministerio && <small className="suave text-xs">{p.ministerio}</small>}</div><Plus size={16} className="text-acento" /></button>)}</div>
        <Campo rotulo="Ou nome avulso (sem conta)"><div className="flex gap-2"><Entrada value={livre} onChange={(e) => setLivre(e.target.value)} /><Botao variante="sec" onClick={() => adicionar()}>Adicionar</Botao></div></Campo>
      </Folha>
    </div>
  );
}

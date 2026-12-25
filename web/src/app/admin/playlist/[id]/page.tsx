'use client';
import { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { ArrowDown, ArrowUp, Plus, Trash2, Search, Shuffle } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Entrada, Esqueleto, Folha, Botao } from '@/components/ui';

type M = { id: string; titulo: string; artista: string; categoria: string; duracao_seg: number; ativo: boolean };
type It = { id: string; musica_id: string; ordem: number };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export default function PaginaPlaylist() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast(); const [add, setAdd] = useState(false); const [q, setQ] = useState('');
  const { dados, carregando, recarregar } = useDados(`adm.playlist.${id}`, async () => {
    const sb = supabase(); const [p, it, m] = await Promise.all([sb.from('ibnm_radio_playlists').select('*').eq('id', id).maybeSingle(), sb.from('ibnm_radio_playlist_itens').select('id,musica_id,ordem').eq('playlist_id', id).order('ordem'), sb.from('ibnm_radio_musicas').select('id,titulo,artista,categoria,duracao_seg,ativo').order('titulo')]);
    return { pl: p.data, itens: (it.data || []) as It[], musicas: (m.data || []) as M[] };
  });
  const mapa = useMemo(() => Object.fromEntries((dados?.musicas || []).map((m) => [m.id, m])), [dados]);
  const total = (dados?.itens || []).reduce((s, i) => s + Number(mapa[i.musica_id]?.duracao_seg || 0), 0);
  const naLista = new Set((dados?.itens || []).map((i) => i.musica_id));
  const disponiveis = (dados?.musicas || []).filter((m) => !naLista.has(m.id) && (!q || (m.titulo + ' ' + m.artista).toLowerCase().includes(q.toLowerCase())));
  const erro = (e: unknown) => toast(mensagemErro(e), 'erro');
  const adicionar = async (m: M) => { const ordem = (dados?.itens.length || 0) + 1; const { error } = await supabase().from('ibnm_radio_playlist_itens').insert({ playlist_id: id, musica_id: m.id, ordem }); if (error) return erro(error); recarregar(); };
  const remover = async (it: It) => { const { error } = await supabase().from('ibnm_radio_playlist_itens').delete().eq('id', it.id); if (error) return erro(error); recarregar(); };
  const salvarOrdem = async (lista: It[]) => { const ups = lista.map((it, i) => ({ id: it.id, playlist_id: id, musica_id: it.musica_id, ordem: i + 1 })); const { error } = await supabase().from('ibnm_radio_playlist_itens').upsert(ups); if (error) return erro(error); recarregar(); };
  const mover = (i: number, d: number) => { const l = [...(dados?.itens || [])]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; salvarOrdem(l); };
  const embaralhar = () => { const l = [...(dados?.itens || [])]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } salvarOrdem(l); };
  const addCategoria = async (cat: string) => { const ms = (dados?.musicas || []).filter((m) => m.categoria === cat && m.ativo && !naLista.has(m.id)); if (!ms.length) return toast('Nada novo nessa categoria.'); let ordem = (dados?.itens.length || 0); const { error } = await supabase().from('ibnm_radio_playlist_itens').insert(ms.map((m) => ({ playlist_id: id, musica_id: m.id, ordem: ++ordem }))); if (error) return erro(error); toast(`${ms.length} músicas adicionadas.`); recarregar(); };
  if (carregando && !dados) return <Esqueleto n={5} altura={56} />;
  if (!dados?.pl) return <p className="suave">Playlist não encontrada.</p>;
  const cats = Array.from(new Set((dados.musicas || []).map((m) => m.categoria).filter(Boolean)));
  return (
    <div>
      <Cabecalho titulo={`📻 ${dados.pl.nome}`} sub={`${dados.itens.length} faixas · ${Math.round(total / 60)} min${dados.pl.embaralhar ? ' · embaralhada' : ''}`} voltar={false} direita={<Botao tamanho="sm" onClick={() => setAdd(true)}><Plus size={16} />Adicionar</Botao>} />
      <div className="flex gap-2 mb-3 flex-wrap"><button className="btn btn-sec btn-xs" onClick={embaralhar}><Shuffle size={13} />Embaralhar ordem</button>{cats.map((c) => <button key={c} className="btn btn-fantasma btn-xs" onClick={() => addCategoria(c)}>+ todas de {c}</button>)}</div>
      {!dados.itens.length ? <p className="suave text-sm text-center py-8">Playlist vazia. Adicione músicas.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{dados.itens.map((it, i) => { const m = mapa[it.musica_id]; return (
        <div key={it.id} className="flex items-center gap-2 px-3 py-2"><span className="w-6 text-center suave text-xs font-marca">{i + 1}</span><div className="flex-1 min-w-0"><b className={`font-semibold text-sm block truncate ${m?.ativo === false ? 'line-through suave' : ''}`}>{m?.titulo || '(removida)'}</b><small className="suave text-xs">{m?.artista} · {mmss(Number(m?.duracao_seg || 0))}</small></div>
          <button className="btn btn-icone btn-fantasma" onClick={() => mover(i, -1)} aria-label="Subir"><ArrowUp size={14} /></button><button className="btn btn-icone btn-fantasma" onClick={() => mover(i, 1)} aria-label="Descer"><ArrowDown size={14} /></button><button className="btn btn-icone btn-fantasma text-perigo" onClick={() => remover(it)} aria-label="Remover"><Trash2 size={14} /></button></div>); })}</div>}
      <Folha aberta={add} aoFechar={() => setAdd(false)} titulo="Adicionar músicas">
        <div className="relative mb-3"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 suave" /><Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar na biblioteca" className="pl-9" autoFocus /></div>
        <div className="max-h-[50vh] overflow-y-auto divide-y divide-borda">{disponiveis.slice(0, 200).map((m) => <button key={m.id} className="w-full flex items-center gap-2 py-2 text-left" onClick={() => adicionar(m)}><Plus size={16} className="text-acento flex-none" /><div className="min-w-0 flex-1"><b className="font-semibold text-sm block truncate">{m.titulo}</b><small className="suave text-xs">{m.artista} · {m.categoria} · {mmss(Number(m.duracao_seg))}</small></div></button>)}{!disponiveis.length && <p className="suave text-sm py-6 text-center">Nenhuma música disponível.</p>}</div>
      </Folha>
    </div>
  );
}

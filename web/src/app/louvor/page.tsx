'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Music2, Search } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio, Entrada } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Musica = { id: string; titulo: string; artista: string; tom: string; categoria: string; youtube: string };
type Setlist = { id: string; data: string; titulo: string; itens: { id: string; titulo: string; tom: string }[] };
function Conteudo() {
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const { dados, carregando } = useDados<{ musicas: Musica[]; setlists: Setlist[] }>('louvor', async () => { const sb = supabase(); const [m, s] = await Promise.all([sb.from('ibnm_louvor').select('id,titulo,artista,tom,categoria,youtube').eq('ativo', true).order('titulo'), sb.from('ibnm_setlists').select('*').order('data', { ascending: false }).limit(5)]); if (m.error) throw m.error; return { musicas: (m.data || []) as Musica[], setlists: (s.data || []) as Setlist[] }; });
  const cats = useMemo(() => Array.from(new Set((dados?.musicas || []).map((m) => m.categoria).filter(Boolean))).sort(), [dados]);
  const lista = (dados?.musicas || []).filter((m) => (!cat || m.categoria === cat) && (!q || (m.titulo + ' ' + m.artista).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Louvor" sub="Repertório e escalas de músicas" />
      {carregando && !dados ? <Esqueleto n={5} altura={60} /> : (<>
        {dados?.setlists?.length ? <section className="mb-5"><p className="rotulo mb-2 pl-1">Próximos cultos</p><div className="rolo">{dados.setlists.map((s) => <div key={s.id} className="grad rounded-[20px] p-4 min-w-[220px]"><p className="text-xs text-white/80">{dataLonga(s.data)}</p><b className="display text-lg block">{s.titulo || 'Setlist'}</b><ol className="text-sm mt-2 space-y-0.5 text-white/90">{(s.itens || []).slice(0, 6).map((it, i) => <li key={i} className="truncate">{i + 1}. {it.titulo}{it.tom && <span className="opacity-70"> · {it.tom}</span>}</li>)}</ol></div>)}</div></section> : null}
        <div className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 suave" /><Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar música ou artista" className="pl-11" /></div>
        {cats.length > 0 && <div className="rolo mt-3">{['', ...cats].map((c) => <button key={c} className={`chip ${cat === c ? 'chip-ativo' : 'chip-neutro'}`} onClick={() => setCat(c)}>{c || 'Todas'}</button>)}</div>}
        {!lista.length ? <Vazio icone="🎵" titulo="Nenhuma música" texto={q ? 'Tente outra busca.' : 'O ministério ainda não cadastrou o repertório.'} /> : <div className="cartao overflow-hidden divide-y divide-borda mt-4">{lista.map((m) => <Link key={m.id} href={`/louvor/${m.id}`} className="flex items-center gap-3 px-4 py-3"><span className="w-10 h-10 rounded-xl bg-acento-suave text-acento grid place-items-center"><Music2 size={18} /></span><div className="flex-1 min-w-0"><b className="font-semibold block truncate">{m.titulo}</b><small className="suave text-xs">{m.artista}{m.categoria && ` · ${m.categoria}`}</small></div>{m.tom && <span className="chip chip-neutro font-marca">{m.tom}</span>}</Link>)}</div>}
      </>)}
    </div>
  );
}
export default function PaginaLouvor() { return <RequerLogin titulo="Louvor"><Conteudo /></RequerLogin>; }

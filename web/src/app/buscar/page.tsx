'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { livros, type Livro } from '@/lib/biblia';
import { Cabecalho, Entrada, Vazio } from '@/components/ui';

type R = { tipo: string; titulo: string; sub?: string; href: string; icone: string };
const normal = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export default function PaginaBuscar() {
  const [q, setQ] = useState(''); const [res, setRes] = useState<R[]>([]); const [buscando, setBuscando] = useState(false); const [lv, setLv] = useState<Livro[]>([]);
  useEffect(() => { livros().then(setLv).catch(() => {}); }, []);
  const refBiblia = useMemo(() => {
    const m = q.trim().match(/^(\d?\s?[a-zA-ZçãõáéíóúâêôÇ]+)\s*(\d+)?(?::(\d+))?$/); if (!m) return null;
    const alvo = normal(m[1].replace(/\s+/g, ' ')); const l = lv.find((x) => normal(x.n).startsWith(alvo) || x.a === alvo);
    if (!l) return null; return { sigla: l.a, nome: l.n, cap: m[2] ? Number(m[2]) : null, v: m[3] ? Number(m[3]) : null };
  }, [q, lv]);
  useEffect(() => {
    const t = q.trim(); if (t.length < 3) { setRes([]); return; }
    const timer = setTimeout(async () => {
      setBuscando(true); const like = `%${t}%`; const sb = supabase();
      const [ev, av, dv, se, gr] = await Promise.all([
        sb.from('ibnm_eventos').select('id,titulo,data').ilike('titulo', like).order('data', { ascending: false }).limit(5),
        sb.from('ibnm_avisos').select('id,titulo').ilike('titulo', like).limit(5),
        sb.from('ibnm_devocionais').select('id,titulo,data').or(`titulo.ilike.${like},texto.ilike.${like}`).limit(5),
        sb.from('ibnm_sermoes').select('id,titulo,pregador').or(`titulo.ilike.${like},serie.ilike.${like},pregador.ilike.${like}`).limit(5),
        sb.from('ibnm_grupos').select('id,nome,tipo').ilike('nome', like).limit(5),
      ]);
      setRes([
        ...(se.data || []).map((x) => ({ tipo: 'Mensagem', titulo: x.titulo, sub: x.pregador, href: `/midia/${x.id}`, icone: '🎥' })),
        ...(ev.data || []).map((x) => ({ tipo: 'Agenda', titulo: x.titulo, sub: x.data, href: `/agenda/${x.id}`, icone: '📅' })),
        ...(dv.data || []).map((x) => ({ tipo: 'Devocional', titulo: x.titulo, sub: x.data, href: `/devocional/${x.id}`, icone: '🌅' })),
        ...(av.data || []).map((x) => ({ tipo: 'Aviso', titulo: x.titulo, href: `/avisos/${x.id}`, icone: '📌' })),
        ...(gr.data || []).map((x) => ({ tipo: 'Grupo', titulo: x.nome, sub: x.tipo, href: `/grupos/${x.id}`, icone: '👥' })),
      ]); setBuscando(false);
    }, 350); return () => clearTimeout(timer);
  }, [q]);
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Buscar" />
      <div className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 suave" /><Entrada autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mensagens, eventos, grupos, João 3:16…" className="pl-11" /></div>
      {refBiblia && <Link href={`/biblia/${refBiblia.sigla}/${refBiblia.cap || 1}${refBiblia.v ? '#v' + refBiblia.v : ''}`} className="cartao p-4 mt-4 flex items-center gap-3 border border-acento/30"><span className="text-2xl">📖</span><div><p className="rotulo">Bíblia</p><b className="font-semibold">{refBiblia.nome}{refBiblia.cap ? ` ${refBiblia.cap}` : ''}{refBiblia.v ? `:${refBiblia.v}` : ''}</b></div></Link>}
      {buscando && <p className="suave text-sm mt-4 text-center">Buscando…</p>}
      {!buscando && q.trim().length >= 3 && !res.length && !refBiblia && <Vazio icone="🔍" titulo="Nada encontrado" texto="Tente outra palavra." />}
      {res.length > 0 && <div className="cartao overflow-hidden divide-y divide-borda mt-4">{res.map((r, i) => <Link key={i} href={r.href} className="flex items-center gap-3 px-4 py-3"><span className="text-xl">{r.icone}</span><div className="min-w-0 flex-1"><small className="rotulo">{r.tipo}</small><b className="font-semibold block truncate">{r.titulo}</b>{r.sub && <small className="suave text-xs">{r.sub}</small>}</div></Link>)}</div>}
      {q.trim().length < 3 && <div className="mt-6"><p className="rotulo mb-2 pl-1">Atalhos</p><div className="grid grid-cols-2 gap-2">{[['/biblia', '📖 Bíblia'], ['/midia', '🎥 Mensagens'], ['/agenda', '📅 Agenda'], ['/grupos', '👥 Grupos'], ['/radio', '📻 Rádio'], ['/oracao', '🙏 Oração']].map(([h, t]) => <Link key={h} href={h} className="cartao-plano p-3 font-semibold text-sm">{t}</Link>)}</div></div>}
    </div>
  );
}

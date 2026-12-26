'use client';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Type, Copy, Share2, Bookmark, Highlighter, X, ImageIcon } from 'lucide-react';
import { livro as carregarLivro, livros as carregarLivros, type Livro, Destaques, Favoritos, UltimaLeitura, registrarLeitura, refTexto } from '@/lib/biblia';
import { hojeISO } from '@/lib/datas';
import { useToast, useTema, useAuth } from '@/hooks/useApp';
import { registrar as registrarJornada } from '@/lib/jornada';
import { BotaoOuvir } from '@/components/ui/Leitor';
import { Folha } from '@/components/ui';

const CORES = ['amarelo', 'verde', 'azul', 'rosa'] as const;

function Conteudo() {
  const { livro, cap } = useParams<{ livro: string; cap: string }>();
  const capN = Number(cap) || 1;
  const sp = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const { fonte, definirFonte } = useTema();
  const { logado } = useAuth();
  const [lendo, setLendo] = useState(-1);
  const [l, setL] = useState<Livro | null>(null);
  const [versos, setVersos] = useState<string[] | null>(null);
  const [sel, setSel] = useState<number[]>([]);
  const [marcas, setMarcas] = useState<Record<string, string>>({});
  const [favs, setFavs] = useState<string[]>([]);
  const [ajustes, setAjustes] = useState(false);
  const [modo, setModo] = useState<'normal' | 'papel'>('normal');

  useEffect(() => {
    setVersos(null); setSel([]);
    Promise.all([carregarLivros(), carregarLivro(livro)]).then(([ls, caps]) => {
      const li = ls.find((x) => x.a === livro) || null; setL(li);
      setVersos(caps[capN - 1] || []);
      UltimaLeitura.gravar({ ab: livro, cap: capN }); registrarLeitura(hojeISO()); registrarJornada('biblia', logado).catch(() => {});
      const alvo = Number(sp.get('v'));
      if (alvo) setTimeout(() => { document.getElementById('v' + alvo)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setSel([alvo]); }, 150);
      else window.scrollTo({ top: 0 });
    }).catch(() => toast('Não consegui abrir este capítulo.', 'erro'));
    setMarcas(Destaques.ler()); setFavs(Favoritos.ler());
    const m = (localStorage.getItem('ibnm3.leitura.modo') as 'normal' | 'papel') || 'normal'; setModo(m); document.documentElement.dataset.leitura = m;
    return () => { delete document.documentElement.dataset.leitura; };
  }, [livro, capN, sp, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const chave = (v: number) => `${livro} ${capN} ${v}`;
  const alternarSel = (v: number) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v].sort((a, b) => a - b)));
  const refSel = useMemo(() => {
    if (!l || !sel.length) return '';
    const ini = sel[0], fim = sel[sel.length - 1];
    return refTexto(l.n, capN, sel.length > 1 && fim - ini === sel.length - 1 ? [ini, fim] : sel.length > 1 ? ini : ini) + (sel.length > 1 && fim - ini !== sel.length - 1 ? ` (+${sel.length - 1})` : '');
  }, [sel, l, capN]);
  const textoSel = () => sel.map((v) => `${v} ${versos?.[v - 1] || ''}`).join(' ');

  const copiar = async () => { await navigator.clipboard.writeText(`“${textoSel()}”\n— ${refSel} (ARA)`); toast('Copiado!'); setSel([]); };
  const compartilhar = async () => {
    const t = `“${textoSel()}”\n— ${refSel} (ARA)\n\nApp IBNM`;
    if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); }
    setSel([]);
  };
  const marcar = (cor: string | null) => {
    const m = { ...marcas };
    sel.forEach((v) => { if (cor) m[chave(v)] = cor; else delete m[chave(v)]; });
    Destaques.gravar(m); setMarcas(m); setSel([]);
  };
  const favoritar = () => {
    let f = favs.slice();
    const todosTem = sel.every((v) => f.includes(chave(v)));
    sel.forEach((v) => { f = f.filter((x) => x !== chave(v)); if (!todosTem) f.push(chave(v)); });
    Favoritos.gravar(f); setFavs(f); setSel([]); toast(todosTem ? 'Removido dos favoritos' : 'Guardado nos favoritos ✨');
  };
  const definirModo = (m: 'normal' | 'papel') => { setModo(m); localStorage.setItem('ibnm3.leitura.modo', m); document.documentElement.dataset.leitura = m; };

  const irPara = useCallback((n: number) => { if (!l) return; if (n < 1) return; if (n > l.c) return; router.push(`/biblia/${livro}/${n}`); }, [l, livro, router]);

  return (
    <div className="anim-entrar -mx-5 area-leitura min-h-dvh">
      <div className="topo px-5 py-2 flex items-center justify-between gap-2 border-b border-borda">
        <Link href={`/biblia/${livro}`} className="btn btn-sec btn-sm !rounded-full">{l ? `${l.n} ${capN}` : '…'}</Link>
        <div className="flex items-center gap-1">
          <button className="btn btn-fantasma btn-icone" onClick={() => setAjustes(true)} aria-label="Ajustes de leitura"><Type size={20} /></button>
          <Link href={`/biblia/imagem?ab=${livro}&cap=${capN}&v=${sel[0] || 1}`} className="btn btn-fantasma btn-icone" aria-label="Criar imagem"><ImageIcon size={20} /></Link>
        </div>
      </div>

      <article className="px-6 py-6 max-w-[640px] mx-auto">
        <h1 className="display text-center text-3xl mb-4">{l?.n} <span className="text-acento">{capN}</span></h1>
        {versos && <div className="flex justify-center mb-6"><BotaoOuvir trechos={versos.map((t, i) => `${i + 1}. ${t}`)} aoMudar={(i) => { setLendo(i); if (i >= 0) document.getElementById('v' + (i + 1))?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} rotulo="Ouvir capítulo" className="!rounded-full" /></div>}
        {!versos ? <div className="space-y-3">{Array.from({ length: 10 }).map((_, i) => <div key={i} className="esqueleto h-6" />)}</div> : (
          <p className="texto-leitura">
            {versos.map((t, i) => {
              const v = i + 1, k = chave(v);
              return (
                <span key={v} id={'v' + v} className="vers" data-marca={marcas[k] || undefined} data-sel={sel.includes(v) || lendo === i} onClick={() => alternarSel(v)}>
                  <sup>{v}</sup>{t}{favs.includes(k) && <Bookmark size={12} className="inline ml-1 text-acento" fill="currentColor" />}{' '}
                </span>
              );
            })}
          </p>
        )}
        <div className="flex items-center justify-between mt-10 gap-3">
          <button className="btn btn-sec flex-1" disabled={capN <= 1} onClick={() => irPara(capN - 1)}><ChevronLeft size={18} />Anterior</button>
          <button className="btn btn-prim flex-1" disabled={!l || capN >= l.c} onClick={() => irPara(capN + 1)}>Próximo<ChevronRight size={18} /></button>
        </div>
      </article>

      {/* barra de ações ao selecionar versículos */}
      {sel.length > 0 && (
        <div className="fixed left-0 right-0 z-40 px-4" style={{ bottom: 'calc(70px + env(safe-area-inset-bottom))' }}>
          <div className="max-w-[600px] mx-auto cartao !rounded-2xl p-3 shadow-alta">
            <div className="flex items-center justify-between mb-2"><b className="text-sm font-semibold">{refSel}</b><button onClick={() => setSel([])} className="suave" aria-label="Limpar"><X size={18} /></button></div>
            <div className="flex items-center gap-2 overflow-x-auto">
              {CORES.map((c) => <button key={c} onClick={() => marcar(c)} className="w-8 h-8 rounded-full flex-none ring-2 ring-borda" style={{ background: { amarelo: '#facc15', verde: '#4ade80', azul: '#60a5fa', rosa: '#f472b6' }[c] }} aria-label={`Marcar de ${c}`} />)}
              <button onClick={() => marcar(null)} className="btn btn-sec btn-xs flex-none"><Highlighter size={14} />Limpar</button>
              <span className="flex-1" />
              <button onClick={favoritar} className="btn btn-sec btn-xs flex-none"><Bookmark size={14} /></button>
              <button onClick={copiar} className="btn btn-sec btn-xs flex-none"><Copy size={14} /></button>
              <button onClick={compartilhar} className="btn btn-acento btn-xs flex-none"><Share2 size={14} />Enviar</button>
            </div>
          </div>
        </div>
      )}

      <Folha aberta={ajustes} aoFechar={() => setAjustes(false)} titulo="Leitura">
        <p className="rotulo mb-2">Tamanho da letra</p>
        <div className="flex gap-2">{[0.9, 1, 1.15, 1.3, 1.5].map((n) => <button key={n} onClick={() => definirFonte(n)} className={`btn btn-sm flex-1 ${fonte === n ? 'btn-prim' : 'btn-sec'}`} style={{ fontSize: 12 + n * 4 }}>A</button>)}</div>
        <p className="rotulo mt-5 mb-2">Fundo</p>
        <div className="flex gap-2">
          <button onClick={() => definirModo('normal')} className={`btn btn-sm flex-1 ${modo === 'normal' ? 'btn-prim' : 'btn-sec'}`}>Padrão</button>
          <button onClick={() => definirModo('papel')} className={`btn btn-sm flex-1 ${modo === 'papel' ? 'btn-prim' : 'btn-sec'}`}>Papel</button>
        </div>
        <p className="suave text-xs mt-4">Toque em um versículo para marcar, copiar, favoritar ou enviar.</p>
      </Folha>
    </div>
  );
}

export default function PaginaCapitulo() { return <Suspense fallback={<div className="esqueleto h-80 mt-6" />}><Conteudo /></Suspense>; }

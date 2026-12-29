'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Search, Download, Flame, Bookmark, ListChecks, ChevronRight } from 'lucide-react';
import { livros as carregarLivros, type Livro, UltimaLeitura, PlanoAtivo, PLANOS, PlanoEstado, diasSeguidos, baixarTudo } from '@/lib/biblia';
import { hojeISO } from '@/lib/datas';
import { useToast } from '@/hooks/useApp';
import { Progresso } from '@/components/ui';

export default function PaginaBiblia() {
  const [livros, setLivros] = useState<Livro[]>([]);
  const [aba, setAba] = useState<'at' | 'nt'>('at');
  const [busca, setBusca] = useState('');
  const [ultima, setUltima] = useState<{ ab: string; cap: number } | null>(null);
  const [plano, setPlano] = useState('');
  const [seq, setSeq] = useState(0);
  const [baixada, setBaixada] = useState(false);
  const [prog, setProg] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    carregarLivros().then(setLivros).catch(() => toast('Não consegui abrir a Bíblia.', 'erro'));
    setUltima(UltimaLeitura.ler()); setPlano(PlanoAtivo.ler()); setSeq(diasSeguidos(hojeISO()));
    setBaixada(localStorage.getItem('ibnm3.biblia.baixada') === '1');
  }, [toast]);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return livros.filter((l) => (q ? l.n.toLowerCase().includes(q) : l.t === aba));
  }, [livros, aba, busca]);
  const nomeUltima = livros.find((l) => l.a === ultima?.ab)?.n;
  const estPlano = plano ? PlanoEstado(plano).ler() : null;
  const pctPlano = plano && estPlano ? Math.round((estPlano.feitos.length / PLANOS[plano].dias) * 100) : 0;

  const baixar = async () => {
    setProg('Preparando…');
    await baixarTudo((i, n) => setProg(`Baixando ${i} de ${n}…`));
    setProg(''); setBaixada(true); toast('Pronto! A Bíblia agora funciona sem internet.');
  };

  return (
    <div className="anim-entrar">
      <div className="flex items-end justify-between mb-4">
        <div><p className="rotulo">Almeida Revista e Atualizada</p><h1 className="display text-[34px] font-semibold">Bíblia</h1></div>
        {seq > 0 && <span className="chip chip-ouro h-8 px-3 text-[13px]"><Flame size={14} />{seq} {seq === 1 ? 'dia' : 'dias'} seguidos</span>}
      </div>

      <label className="relative block">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fraco" />
        <input className="entrada !pl-11 !rounded-full" placeholder="Buscar livro (ex.: Salmos, João)" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>

      {ultima && nomeUltima && (
        <Link href={`/biblia/${ultima.ab}/${ultima.cap}`} className="grad rounded-[22px] p-4 mt-4 flex items-center gap-3">
          <div className="flex-1"><p className="text-xs font-semibold opacity-80">Continuar lendo</p><b className="display text-xl">{nomeUltima} {ultima.cap}</b></div>
          <ChevronRight />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 mt-4">
        <Link href="/biblia/planos" className="cartao-plano p-4">
          <ListChecks className="text-acento" size={20} />
          <b className="block font-semibold mt-2 text-[15px]">{plano ? PLANOS[plano].nome : 'Planos de leitura'}</b>
          {plano ? <><Progresso valor={pctPlano} className="mt-2 !h-1.5" /><small className="suave text-xs">{pctPlano}% concluído</small></> : <small className="suave text-xs">Bíblia em 1 ano, Salmos em 30 dias…</small>}
        </Link>
        <Link href="/biblia/favoritos" className="cartao-plano p-4">
          <Bookmark className="text-acento" size={20} />
          <b className="block font-semibold mt-2 text-[15px]">Favoritos e destaques</b>
          <small className="suave text-xs">Seus versículos marcados</small>
        </Link>
      </div>

      {!busca && (
        <div className="flex gap-2 mt-6 mb-3">
          {(['at', 'nt'] as const).map((t) => (
            <button key={t} onClick={() => setAba(t)} className={`btn btn-sm !rounded-full ${aba === t ? 'btn-prim' : 'btn-sec'}`}>{t === 'at' ? 'Antigo Testamento' : 'Novo Testamento'}</button>
          ))}
        </div>
      )}

      <div className="biblia-livros cartao overflow-hidden divide-y divide-borda">
        {lista.map((l) => (
          <Link key={l.a} href={`/biblia/${l.a}`} className="flex items-center justify-between px-4 py-3.5 active:bg-fundo-2">
            <span className="font-semibold text-[15px]">{l.n}</span>
            <span className="suave text-xs">{l.c} cap.</span>
          </Link>
        ))}
        {!lista.length && livros.length > 0 && <p className="suave p-6 text-center text-sm">Nenhum livro com esse nome.</p>}
        {!livros.length && <div className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="esqueleto h-10" />)}</div>}
      </div>

      <div className="cartao-plano p-4 mt-5 flex items-center gap-3">
        <Download className="text-acento flex-none" />
        <div className="flex-1 text-sm">{baixada ? <b className="font-semibold">✅ Bíblia salva neste aparelho</b> : <><b className="font-semibold block">Ler sem internet</b><span className="suave">Baixe os 66 livros (4 MB) uma vez.</span></>}</div>
        {!baixada && <button className="btn btn-sec btn-sm" onClick={baixar} disabled={!!prog}>{prog || 'Baixar'}</button>}
      </div>
    </div>
  );
}

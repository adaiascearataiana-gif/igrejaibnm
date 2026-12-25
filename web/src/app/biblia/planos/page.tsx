'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { PLANOS, PlanoAtivo, PlanoEstado, diasDoPlano, livros as carregarLivros, type Livro } from '@/lib/biblia';
import { hojeISO, deISO } from '@/lib/datas';
import { Cabecalho, Progresso, Botao } from '@/components/ui';
import { useToast } from '@/hooks/useApp';

export default function PaginaPlanos() {
  const [ativo, setAtivo] = useState('');
  const [dias, setDias] = useState<{ ab: string; cap: number }[][]>([]);
  const [est, setEst] = useState<{ inicio: string; feitos: number[] }>({ inicio: '', feitos: [] });
  const [livros, setLivros] = useState<Livro[]>([]);
  const { toast } = useToast();

  useEffect(() => { setAtivo(PlanoAtivo.ler()); carregarLivros().then(setLivros); }, []);
  useEffect(() => { if (!ativo) return; diasDoPlano(ativo).then(setDias); setEst(PlanoEstado(ativo).ler()); }, [ativo]);

  const iniciar = (id: string) => { const e = PlanoEstado(id); const s = e.ler(); if (!s.inicio) { s.inicio = hojeISO(); e.gravar(s); } PlanoAtivo.gravar(id); setAtivo(id); toast('Plano iniciado! Um dia de cada vez 🙏'); };
  const marcar = (dia: number) => { const e = PlanoEstado(ativo); const s = e.ler(); s.feitos = s.feitos.includes(dia) ? s.feitos.filter((d) => d !== dia) : [...s.feitos, dia]; e.gravar(s); setEst({ ...s }); };
  const nome = (ab: string) => livros.find((l) => l.a === ab)?.n || ab;
  const diaHoje = (() => { const i = deISO(est.inicio); if (!i) return 1; return Math.min(dias.length || 1, Math.max(1, Math.floor((+deISO(hojeISO())! - +i) / 86400000) + 1)); })();
  const pct = ativo && dias.length ? Math.round((est.feitos.length / dias.length) * 100) : 0;

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Planos de leitura" sub="Escolha um ritmo e siga um dia de cada vez" />
      {ativo && PLANOS[ativo] && (
        <div className="cartao p-5 mb-5">
          <p className="rotulo">Seu plano</p>
          <h2 className="titulo text-2xl mt-1">{PLANOS[ativo].ic} {PLANOS[ativo].nome}</h2>
          <Progresso valor={pct} className="mt-3" />
          <p className="suave text-sm mt-1">{est.feitos.length} de {dias.length} dias · {pct}%</p>
          <div className="mt-4 space-y-2 max-h-[50vh] overflow-auto pr-1">
            {dias.map((caps, i) => {
              const d = i + 1, feito = est.feitos.includes(d), hoje = d === diaHoje;
              if (Math.abs(d - diaHoje) > 7 && !hoje) return null;
              return (
                <div key={d} className={`cartao-plano p-3 flex items-center gap-3 ${hoje ? 'ring-2 ring-acento' : ''}`}>
                  <button onClick={() => marcar(d)} className={`w-8 h-8 rounded-full flex items-center justify-center flex-none ${feito ? 'bg-acento text-sobre-acento' : 'border-2 border-borda-forte'}`} aria-label="Marcar como lido">{feito && <Check size={16} />}</button>
                  <div className="flex-1 min-w-0">
                    <b className="text-sm font-semibold">Dia {d}{hoje && <span className="chip ml-2">hoje</span>}</b>
                    <div className="flex flex-wrap gap-1 mt-1">{caps.map((c) => <Link key={c.ab + c.cap} href={`/biblia/${c.ab}/${c.cap}`} className="chip chip-neutro">{nome(c.ab)} {c.cap}</Link>)}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <button className="btn btn-perigo btn-sm mt-4" onClick={() => { PlanoAtivo.gravar(''); setAtivo(''); }}>Trocar de plano</button>
        </div>
      )}
      <div className="space-y-3">
        {Object.entries(PLANOS).filter(([id]) => id !== ativo).map(([id, p]) => (
          <div key={id} className="cartao-plano p-4 flex items-center gap-3">
            <span className="text-3xl">{p.ic}</span>
            <div className="flex-1 min-w-0"><b className="block font-semibold">{p.nome}</b><small className="suave text-xs">{p.sub} · {p.dias} dias</small></div>
            <Botao variante="suave" tamanho="sm" onClick={() => iniciar(id)}>Começar</Botao>
          </div>
        ))}
      </div>
    </div>
  );
}

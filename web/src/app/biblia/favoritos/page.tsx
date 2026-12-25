'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Favoritos, Destaques, livro as carregarLivro, livros as carregarLivros } from '@/lib/biblia';
import { Cabecalho, Vazio } from '@/components/ui';

type Item = { k: string; ab: string; cap: number; v: number; nome: string; texto: string; cor?: string; fav: boolean };

export default function PaginaFavoritos() {
  const [itens, setItens] = useState<Item[] | null>(null);
  useEffect(() => {
    (async () => {
      const favs = Favoritos.ler(), marcas = Destaques.ler();
      const chaves = Array.from(new Set([...favs, ...Object.keys(marcas)]));
      const ls = await carregarLivros();
      const out: Item[] = [];
      for (const k of chaves) {
        const [ab, c, v] = k.split(' '); const cap = Number(c), vs = Number(v);
        const caps = await carregarLivro(ab).catch(() => null); if (!caps) continue;
        out.push({ k, ab, cap, v: vs, nome: ls.find((l) => l.a === ab)?.n || ab, texto: caps[cap - 1]?.[vs - 1] || '', cor: marcas[k], fav: favs.includes(k) });
      }
      setItens(out.reverse());
    })();
  }, []);
  const remover = (k: string) => { Favoritos.gravar(Favoritos.ler().filter((x) => x !== k)); const m = Destaques.ler(); delete m[k]; Destaques.gravar(m); setItens((l) => (l || []).filter((i) => i.k !== k)); };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Favoritos" sub="Versículos que você guardou ou marcou" />
      {!itens ? <div className="esqueleto h-32" /> : !itens.length ? <Vazio icone="🔖" titulo="Nada guardado ainda" texto="Na leitura, toque em um versículo para marcar ou favoritar." /> : (
        <div className="space-y-3">
          {itens.map((i) => (
            <div key={i.k} className="cartao-plano p-4" style={i.cor ? { borderLeft: `4px solid ${{ amarelo: '#facc15', verde: '#4ade80', azul: '#60a5fa', rosa: '#f472b6' }[i.cor]}` } : undefined}>
              <Link href={`/biblia/${i.ab}/${i.cap}?v=${i.v}`}><p className="texto-leitura !text-[17px]">“{i.texto}”</p><b className="font-marca text-xs font-semibold tracking-wide text-acento block mt-2">{i.nome} {i.cap}:{i.v}</b></Link>
              <button className="suave text-xs mt-2" onClick={() => remover(i.k)}>Remover</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

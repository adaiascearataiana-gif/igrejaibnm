'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { livros as carregarLivros, type Livro } from '@/lib/biblia';
import { Cabecalho } from '@/components/ui';

export default function PaginaLivro() {
  const { livro } = useParams<{ livro: string }>();
  const [l, setL] = useState<Livro | null>(null);
  useEffect(() => { carregarLivros().then((ls) => setL(ls.find((x) => x.a === livro) || null)); }, [livro]);
  if (!l) return <div className="esqueleto h-40 mt-6" />;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo={l.n} sub={`${l.c} capítulos · ${l.t === 'at' ? 'Antigo' : 'Novo'} Testamento`} />
      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
        {Array.from({ length: l.c }, (_, i) => i + 1).map((c) => (
          <Link key={c} href={`/biblia/${l.a}/${c}`} className="cartao-plano aspect-square flex items-center justify-center font-marca font-semibold text-lg active:bg-acento-suave">{c}</Link>
        ))}
      </div>
    </div>
  );
}

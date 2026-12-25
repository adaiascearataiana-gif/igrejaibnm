'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Minus, Plus } from 'lucide-react';
import { Youtube } from '@/components/ui/marcas';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { BotaoVoltar, Esqueleto } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Musica = { id: string; titulo: string; artista: string; tom: string; categoria: string; letra: string; cifra: string; youtube: string };
const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const BEMOL: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
function transpor(texto: string, n: number) {
  if (!n) return texto;
  return texto.replace(/\b([A-G](?:#|b)?)(m|maj|min|dim|aug|sus|add|\d|\/|\(|\))?/g, (tudo, nota: string, resto: string) => {
    const base = BEMOL[nota] || nota; const i = NOTAS.indexOf(base); if (i < 0) return tudo;
    return NOTAS[(i + n + 120) % 12] + (resto || '');
  });
}
/** Mostra acordes entre colchetes ([G], [Em7]) numa linha acima da letra, como nos sites de cifra. */
function Cifrado({ texto }: { texto: string }) {
  const linhas = texto.split(/\r?\n/).map((linha) => {
    if (!/\[[^\]]{1,8}\]/.test(linha)) return { acordes: '', letra: linha };
    let letra = '', acordes = '';
    linha.split(/(\[[^\]]{1,8}\])/g).forEach((p) => {
      if (/^\[[^\]]+\]$/.test(p)) { acordes = acordes.padEnd(letra.length, ' ') + (acordes.length > letra.length ? ' ' : '') + p.slice(1, -1); } else letra += p;
    });
    return { acordes, letra };
  });
  return <>{linhas.map((l, i) => <span key={i} className="block">{l.acordes && <b className="block text-acento font-bold">{l.acordes}</b>}{l.letra || '\u00a0'}</span>)}</>;
}
function Conteudo() {
  const { id } = useParams<{ id: string }>(); const [semitons, setSemitons] = useState(0); const [aba, setAba] = useState<'cifra' | 'letra'>('cifra');
  const { dados: m, carregando } = useDados<Musica | null>(`louvor.${id}`, async () => { const { data, error } = await supabase().from('ibnm_louvor').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  if (carregando && !m) return <Esqueleto n={3} altura={100} />;
  if (!m) return <p className="suave">Música não encontrada.</p>;
  const temCifra = !!m.cifra; const mostrar = aba === 'cifra' && temCifra ? transpor(m.cifra, semitons) : m.letra;
  return (
    <div className="anim-entrar">
      <BotaoVoltar />
      <p className="rotulo">{m.artista}{m.categoria && ` · ${m.categoria}`}</p>
      <h1 className="display text-[28px] mt-1">{m.titulo}</h1>
      <div className="flex items-center gap-2 mt-4 flex-wrap">
        {temCifra && <div className="flex rounded-full bg-acento-suave p-1 text-sm font-semibold"><button className={`px-3 py-1 rounded-full ${aba === 'cifra' ? 'bg-acento text-white' : ''}`} onClick={() => setAba('cifra')}>Cifra</button><button className={`px-3 py-1 rounded-full ${aba === 'letra' ? 'bg-acento text-white' : ''}`} onClick={() => setAba('letra')}>Letra</button></div>}
        {temCifra && aba === 'cifra' && <div className="flex items-center gap-1 ml-auto"><button className="btn btn-icone btn-sec" onClick={() => setSemitons(semitons - 1)} aria-label="Baixar tom"><Minus size={16} /></button><span className="chip font-marca min-w-[64px] justify-center">{m.tom ? transpor(m.tom, semitons) : semitons > 0 ? '+' + semitons : semitons}</span><button className="btn btn-icone btn-sec" onClick={() => setSemitons(semitons + 1)} aria-label="Subir tom"><Plus size={16} /></button></div>}
        {m.youtube && <a className="btn btn-sec btn-sm" href={m.youtube} target="_blank" rel="noopener"><Youtube size={16} />Ouvir</a>}
      </div>
      <pre className="cartao p-4 mt-4 whitespace-pre overflow-x-auto font-mono text-[14px] leading-[1.6]">{mostrar ? <Cifrado texto={mostrar} /> : 'Sem letra cadastrada.'}</pre>
    </div>
  );
}
export default function PaginaMusica() { return <RequerLogin titulo="Louvor"><Conteudo /></RequerLogin>; }

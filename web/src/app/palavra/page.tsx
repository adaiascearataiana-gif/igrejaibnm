'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Palavra } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

function Conteudo() {
  const { dados, carregando } = useDados<Palavra[]>('palavras', async () => { const { data, error } = await supabase().from('ibnm_palavras').select('id,titulo,autor,resumo,data,imagem').eq('publicado', true).order('data', { ascending: false }).limit(40); if (error) throw error; return data as Palavra[]; });
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Palavra pastoral" sub="Mensagens do nosso pastor para você" />
      {carregando && !dados ? <Esqueleto n={3} altura={120} /> : !dados?.length ? <Vazio icone="💬" titulo="Nenhuma palavra publicada ainda" /> : (
        <div className="space-y-3">{dados.map((p, i) => (
          <Link key={p.id} href={`/palavra/${p.id}`} className={`cartao block overflow-hidden ${i === 0 ? 'grad' : ''}`}>
            {p.imagem && i === 0 && <img src={p.imagem} alt="" className="w-full h-44 object-cover" />}
            <div className="p-5"><p className={`rotulo ${i === 0 ? 'text-white/80' : ''}`}>{dataLonga(p.data)}{p.autor && ` · ${p.autor}`}</p><h3 className={`${i === 0 ? 'display text-2xl' : 'titulo text-lg'} mt-1`}>{p.titulo}</h3>{p.resumo && <p className={`text-sm mt-1 linha-clamp-2 ${i === 0 ? 'text-white/85' : 'suave'}`}>{p.resumo}</p>}</div>
          </Link>
        ))}</div>
      )}
    </div>
  );
}
export default function PaginaPalavras() { return <RequerLogin titulo="Palavra pastoral"><Conteudo /></RequerLogin>; }

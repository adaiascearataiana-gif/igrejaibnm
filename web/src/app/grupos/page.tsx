'use client';
import Link from 'next/link';
import { MapPin, Clock } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { DIAS, horaCurta } from '@/lib/datas';
import type { Grupo } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

const TIPOS: Record<string, string> = { ministerio: 'Ministérios', celula: 'Células e pequenos grupos', departamento: 'Departamentos', outro: 'Outros grupos' };

export default function PaginaGrupos() {
  const { dados, carregando } = useDados<Grupo[]>('grupos', async () => { const { data, error } = await supabase().from('ibnm_grupos').select('*').eq('ativo', true).order('ordem'); if (error) throw error; return data as Grupo[]; });
  const porTipo = (dados || []).reduce<Record<string, Grupo[]>>((acc, g) => { (acc[g.tipo || 'outro'] ||= []).push(g); return acc; }, {});
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Grupos e ministérios" sub="Encontre seu lugar para servir e crescer" />
      {carregando && !dados ? <Esqueleto n={4} /> : !dados?.length ? <Vazio icone="👥" titulo="Em breve" texto="Os grupos e ministérios da igreja aparecerão aqui." /> : Object.entries(porTipo).map(([tipo, lista]) => (
        <section key={tipo} className="mb-6">
          <p className="rotulo mb-2 pl-1">{TIPOS[tipo] || tipo}</p>
          <div className="grid grid-cols-2 gap-3">
            {lista.map((g) => (
              <Link key={g.id} href={`/grupos/${g.id}`} className="cartao overflow-hidden">
                <div className="aspect-[4/3] bg-fundo-2 relative">{g.imagem ? <img src={g.imagem} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad opacity-80 flex items-center justify-center text-4xl">{g.icone || '👥'}</div>}</div>
                <div className="p-3"><b className="block font-semibold text-[15px] truncate">{g.nome}</b><small className="suave text-xs block truncate">{g.lider_nome ? `Líder: ${g.lider_nome}` : g.descricao}</small>{g.dia_semana !== null && g.dia_semana !== undefined && <small className="suave text-xs flex items-center gap-1 mt-1"><Clock size={11} />{DIAS[Number(g.dia_semana)]}{g.hora && ` · ${horaCurta(g.hora)}`}</small>}</div>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {dados && dados.length > 0 && <p className="suave text-xs text-center flex items-center justify-center gap-1 mt-2"><MapPin size={12} />Toque em um grupo para ver detalhes e participar.</p>}
    </div>
  );
}

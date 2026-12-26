'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Phone } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useConfig } from '@/hooks/useApp';
import { supabase } from '@/lib/supabase';
import { dataCurta } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio, Avatar } from '@/components/ui';

type Sumido = { id: string; nome: string; telefone: string; foto: string; ultima: string | null };

export default function AdminCuidado() {
  const cfg = useConfig();
  const [dias, setDias] = useState(21);
  const { dados, carregando } = useDados<{ sumidos: Sumido[]; novos: number; pend: number; vol: number }>(`adm.cuidado.${dias}`, async () => {
    const sb = supabase();
    const [{ data: sumidos }, { count: novos }, { count: pend }, { count: vol }] = await Promise.all([
      sb.rpc('ibnm_sem_atividade', { p_dias: dias }),
      sb.from('ibnm_cuidado').select('id', { count: 'exact', head: true }).eq('status', 'novo'),
      sb.from('ibnm_agendamentos').select('id', { count: 'exact', head: true }).eq('status', 'pendente'),
      sb.from('ibnm_voluntarios').select('id', { count: 'exact', head: true }).eq('status', 'novo'),
    ]);
    return { sumidos: (sumidos || []) as Sumido[], novos: novos || 0, pend: pend || 0, vol: vol || 0 };
  }, [dias]);
  const zap = (p: Sumido) => `https://wa.me/55${p.telefone.replace(/\D/g, '').replace(/^55/, '')}?text=${encodeURIComponent(`Olá, ${p.nome.split(' ')[0]}! Aqui é da ${cfg.sigla || 'IBNM'}. Sentimos sua falta e queremos saber como você está. 💚 Podemos orar por algo?`)}`;
  return (
    <div>
      <Cabecalho titulo="Cuidado pastoral" sub="Quem precisa de atenção esta semana" voltar={false} />
      <div className="grid grid-cols-3 gap-2 mb-4">
        <Link href="/admin/cuidado-respostas" className={`cartao p-3 ${dados?.novos ? 'border-l-4 border-l-[#16a34a]' : ''}`}><p className="rotulo">💚 Humor</p><b className="display text-2xl">{dados?.novos ?? '–'}</b><small className="suave text-[11px] block">novas</small></Link>
        <Link href="/admin/agendamentos" className={`cartao p-3 ${dados?.pend ? 'border-l-4 border-l-ouro' : ''}`}><p className="rotulo">📅 Agenda</p><b className="display text-2xl">{dados?.pend ?? '–'}</b><small className="suave text-[11px] block">pendentes</small></Link>
        <Link href="/admin/voluntarios" className={`cartao p-3 ${dados?.vol ? 'border-l-4 border-l-acento' : ''}`}><p className="rotulo">🙌 Servir</p><b className="display text-2xl">{dados?.vol ?? '–'}</b><small className="suave text-[11px] block">novos</small></Link>
      </div>
      <div className="flex items-center justify-between mb-2">
        <p className="rotulo pl-1">Quem sumiu do app</p>
        <div className="flex gap-1">{[14, 21, 30, 60].map((d) => <button key={d} className={`chip ${dias === d ? 'chip-ativo' : 'chip-neutro'}`} onClick={() => setDias(d)}>{d}d</button>)}</div>
      </div>
      <p className="suave text-xs mb-3">Membros com conta que não leram, oraram nem abriram uma mensagem há mais de {dias} dias. Um “oi” faz diferença.</p>
      {carregando && !dados ? <Esqueleto n={5} altura={60} /> : !dados?.sumidos.length ? <Vazio icone="🎉" titulo="Ninguém sumido" texto="Todos os membros tiveram alguma atividade nesse período." /> : (
        <div className="cartao overflow-hidden divide-y divide-borda">
          {dados.sumidos.map((p) => <div key={p.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar nome={p.nome} foto={p.foto} tamanho={40} />
            <div className="flex-1 min-w-0"><b className="font-semibold text-[15px] block truncate">{p.nome}</b><small className="suave text-xs">{p.ultima ? `Última atividade: ${dataCurta(p.ultima)}` : 'Nunca registrou atividade'}</small></div>
            {p.telefone && <><a href={`tel:${p.telefone.replace(/\D/g, '')}`} className="btn btn-sec btn-icone btn-sm" aria-label="Ligar"><Phone size={16} /></a><a href={zap(p)} target="_blank" rel="noopener" className="btn btn-prim btn-icone btn-sm" aria-label="WhatsApp"><MessageCircle size={16} /></a></>}
          </div>)}
        </div>
      )}
    </div>
  );
}

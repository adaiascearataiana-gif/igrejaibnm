'use client';
/* Cartão compacto da jornada no início: sequência + semana. */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { carregar, sequencia, ultimosDias, type Atividade } from '@/lib/jornada';
import { DIAS_CURTOS, hojeISO } from '@/lib/datas';

export function CartaoJornada() {
  const { logado, pronto } = useAuth();
  const [ativ, setAtiv] = useState<Atividade[] | null>(null);
  useEffect(() => { if (pronto) carregar(logado).then((r) => setAtiv(r.atividades)).catch(() => setAtiv([])); }, [pronto, logado]);
  if (!ativ) return null;
  const seq = sequencia(ativ); const semana = ultimosDias(ativ, 7);
  return (
    <Link href="/jornada" className="cartao p-4 mt-4 flex items-center gap-3">
      <div className={`w-12 h-12 rounded-2xl grid place-items-center flex-none ${seq.dias > 0 ? 'bg-[#ffb347]/20' : 'bg-fundo-2'}`}><Flame size={24} className={seq.dias > 0 ? 'text-[#f59e0b]' : 'text-fraco'} fill={seq.dias > 0 ? '#f59e0b' : 'none'} /></div>
      <div className="flex-1 min-w-0">
        <b className="font-semibold block">{seq.dias > 0 ? `${seq.dias} dia${seq.dias === 1 ? '' : 's'} seguidos na Palavra` : 'Comece sua jornada hoje'}</b>
        <small className="suave text-xs">{seq.hojeFeito ? 'Hoje já está garantido ✅' : 'Leia um capítulo ou o devocional de hoje'}</small>
        <div className="flex gap-1 mt-2">{semana.map((d) => { const dow = new Date(d.dia + 'T12:00:00').getDay(); const hoje = d.dia === hojeISO(); return <span key={d.dia} title={DIAS_CURTOS[dow]} className={`w-6 h-6 rounded-full grid place-items-center text-[10px] font-bold ${d.qtd ? 'bg-acento text-white' : hoje ? 'border-2 border-dashed border-acento text-acento' : 'bg-fundo-2 text-fraco'}`}>{DIAS_CURTOS[dow][0]}</span>; })}</div>
      </div>
      <ChevronRight className="text-fraco" />
    </Link>
  );
}

'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MapPin, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { DIAS, DIAS_CURTOS, MESES, hojeISO, horaCurta, pad, deISO } from '@/lib/datas';
import type { Evento } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

const CORES: Record<string, string> = { culto: 'bg-acento', especial: 'bg-ouro', jovens: 'bg-pink-500', criancas: 'bg-amber-500', estudo: 'bg-indigo-500', social: 'bg-emerald-500' };

function ocorrenciasNoDia(evs: Evento[], d: Date) {
  const iso = hojeISO(d), dow = d.getDay();
  return evs.filter((e) => (e.recorrente ? Number(e.dia_semana) === dow : e.data?.slice(0, 10) === iso)).sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || '')));
}

export default function PaginaAgenda() {
  const [aba, setAba] = useState<'semana' | 'mes'>('semana');
  const [mes, setMes] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [diaSel, setDiaSel] = useState<Date>(() => new Date());
  const { dados, carregando } = useDados<Evento[]>('eventos', async () => {
    const { data, error } = await supabase().from('ibnm_eventos').select('*').eq('publicado', true).order('data', { ascending: true, nullsFirst: false }).limit(300); if (error) throw error; return data as Evento[];
  });
  const evs = useMemo(() => (dados || []).filter((e) => e.recorrente || !e.data || e.data >= hojeISO(new Date(Date.now() - 45 * 864e5))), [dados]);
  const semana = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; }), []);

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Agenda" sub="Cultos, encontros e programações" voltar={false} grande />
      <div className="flex gap-2 mb-4">
        {(['semana', 'mes'] as const).map((t) => <button key={t} onClick={() => setAba(t)} className={`btn btn-sm !rounded-full ${aba === t ? 'btn-prim' : 'btn-sec'}`}>{t === 'semana' ? 'Próximos 7 dias' : 'Mês'}</button>)}
      </div>
      {carregando && !dados ? <Esqueleto n={4} /> : aba === 'semana' && !evs.length ? (
        <div className="agenda-vazia">
          <div className="agenda-vazia-mensagem">
            <Vazio icone="🗓️" titulo="Agenda em breve" texto="As programações da igreja aparecerão aqui." />
            <button className="btn btn-sec btn-bloco mt-3" onClick={() => setAba('mes')}>Ver calendário mensal</button>
          </div>
          <div className="agenda-vazia-calendario">
            <h2 className="titulo text-xl mb-3">Calendário do mês</h2>
            <Calendario evs={evs} mes={mes} setMes={setMes} diaSel={diaSel} setDiaSel={setDiaSel} />
          </div>
        </div>
      ) : aba === 'semana' ? (
        <div className="agenda-semana space-y-5">
          {!!evs.length && semana.map((d, i) => {
            const lista = ocorrenciasNoDia(evs, d);
            return (
              <div key={i} className="agenda-dia">
                <p className="rotulo mb-2">{i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DIAS[d.getDay()]} · {d.getDate()} {MESES[d.getMonth()].slice(0, 3)}</p>
                {lista.length ? <div className="space-y-2">{lista.map((e) => <CartaoEvento key={e.id + i} e={e} />)}</div> : <p className="suave text-sm pl-1">Sem programação.</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <Calendario evs={evs} mes={mes} setMes={setMes} diaSel={diaSel} setDiaSel={setDiaSel} />
      )}
    </div>
  );
}

function CartaoEvento({ e }: { e: Evento }) {
  return (
    <Link href={`/agenda/${e.id}`} className="cartao-plano flex gap-3 p-3.5">
      <span className={`w-1.5 rounded-full flex-none ${CORES[e.categoria] || 'bg-acento'}`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">{e.inscricao && <span className="chip">inscrições</span>}{e.destaque && <span className="chip chip-ouro">destaque</span>}</div>
        <b className="block font-semibold truncate">{e.titulo}</b>
        <small className="suave text-xs flex items-center gap-3 mt-0.5">{e.hora && <span className="flex items-center gap-1"><Clock size={12} />{horaCurta(e.hora)}{e.hora_fim && ` – ${horaCurta(e.hora_fim)}`}</span>}{e.local && <span className="flex items-center gap-1 truncate"><MapPin size={12} />{e.local}</span>}</small>
      </div>
      {e.imagem && <img src={e.imagem} alt="" className="w-16 h-16 rounded-xl object-cover flex-none" />}
    </Link>
  );
}

function Calendario({ evs, mes, setMes, diaSel, setDiaSel }: { evs: Evento[]; mes: Date; setMes: (d: Date) => void; diaSel: Date; setDiaSel: (d: Date) => void }) {
  const primeiro = mes.getDay(); const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const hoje = hojeISO();
  const celulas = [...Array(primeiro).fill(null), ...Array.from({ length: dias }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1))];
  const lista = ocorrenciasNoDia(evs, diaSel);
  return (
    <div className="agenda-calendario">
      <div className="agenda-mes-titulo flex items-center justify-between mb-3">
        <button className="btn btn-fantasma btn-icone" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} aria-label="Mês anterior"><ChevronLeft /></button>
        <b className="titulo text-lg capitalize">{MESES[mes.getMonth()]} {mes.getFullYear()}</b>
        <button className="btn btn-fantasma btn-icone" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} aria-label="Próximo mês"><ChevronRight /></button>
      </div>
      <div className="agenda-mes cartao p-3">
        <div className="grid grid-cols-7 text-center rotulo !text-[10px] mb-1">{DIAS_CURTOS.map((d) => <span key={d}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {celulas.map((d, i) => {
            if (!d) return <span key={i} />;
            const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
            const tem = ocorrenciasNoDia(evs, d); const sel = hojeISO(diaSel) === iso;
            return (
              <button key={i} aria-pressed={sel} aria-label={d.toLocaleDateString('pt-BR', { dateStyle: 'full' })} onClick={() => setDiaSel(d)} className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-semibold ${sel ? 'bg-texto text-fundo' : iso === hoje ? 'bg-acento-suave text-acento' : ''}`}>
                {d.getDate()}
                <span className="flex gap-0.5 h-1.5 mt-0.5">{tem.slice(0, 3).map((e) => <span key={e.id} className={`w-1.5 h-1.5 rounded-full ${sel ? 'bg-fundo' : CORES[e.categoria] || 'bg-acento'}`} />)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="agenda-dia-detalhe">
      <p className="rotulo mt-5 mb-2">{DIAS[diaSel.getDay()]}, {diaSel.getDate()} de {MESES[diaSel.getMonth()]}</p>
      {lista.length ? <div className="space-y-2">{lista.map((e) => <CartaoEvento key={e.id} e={e} />)}</div> : <p className="suave text-sm">Sem programação neste dia.</p>}
      {deISO(hoje) && null}
      </div>
    </div>
  );
}

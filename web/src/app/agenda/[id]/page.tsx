'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MapPin, Clock, CalendarPlus, Share2, ExternalLink, Users } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { DIAS, dataLonga, dinheiro, horaCurta, proximaOcorrencia, pad } from '@/lib/datas';
import type { Evento } from '@/lib/tipos';
import { BotaoVoltar, Botao, Esqueleto, Rico } from '@/components/ui';
import { SalvarEvento } from '@/components/SalvarEvento';
import { useAuth, useToast, useConfig } from '@/hooks/useApp';

export default function PaginaEvento() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { logado, perfil } = useAuth();
  const cfg = useConfig();
  const { dados: e, carregando } = useDados<Evento | null>(`evento.${id}`, async () => { const { data, error } = await supabase().from('ibnm_eventos').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  const [inscritos, setInscritos] = useState<number | null>(null);
  const [minha, setMinha] = useState<boolean>(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!e?.inscricao) return;
    supabase().rpc('ibnm_inscritos', { p_evento: e.id }).then(({ data }) => setInscritos(Number(data) || 0), () => {});
    if (logado && perfil) supabase().from('ibnm_inscricoes').select('id').eq('evento_id', e.id).eq('user_id', perfil.id).neq('status', 'cancelado').maybeSingle().then(({ data }) => setMinha(!!data), () => {});
  }, [e, logado, perfil]);

  if (carregando && !e) return <Esqueleto n={3} altura={120} />;
  if (!e) return <p className="suave">Evento não encontrado.</p>;
  const quando = proximaOcorrencia(e);
  const vagasRest = e.vagas ? Math.max(0, e.vagas - (inscritos || 0)) : null;
  const encerrado = !!(e.inscricao_ate && e.inscricao_ate < new Date().toISOString().slice(0, 10));

  const inscrever = async () => {
    if (!logado || !perfil) { location.href = `/entrar?voltar=/agenda/${e.id}`; return; }
    setOcupado(true);
    try {
      if (minha) { await supabase().from('ibnm_inscricoes').update({ status: 'cancelado' }).eq('evento_id', e.id).eq('user_id', perfil.id); setMinha(false); setInscritos((n) => Math.max(0, (n || 1) - 1)); toast('Inscrição cancelada.'); }
      else { const { error } = await supabase().from('ibnm_inscricoes').upsert({ evento_id: e.id, user_id: perfil.id, nome: perfil.nome, telefone: perfil.telefone, status: 'inscrito' }, { onConflict: 'evento_id,user_id' }); if (error) throw error; setMinha(true); setInscritos((n) => (n || 0) + 1); toast('Inscrição confirmada! 🎉'); }
    } catch (err) { toast(mensagemErro(err), 'erro'); } finally { setOcupado(false); }
  };
  const ics = () => {
    if (!quando) return;
    const f = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const fim = new Date(+quando + 2 * 3600e3);
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IBNM//App//PT', 'BEGIN:VEVENT', `UID:${e.id}@ibnm`, `DTSTART:${f(quando)}`, `DTEND:${f(fim)}`, `SUMMARY:${e.titulo}`, `LOCATION:${e.local || cfg.nome}`, `DESCRIPTION:${(e.descricao || '').replace(/\n/g, '\\n')}`, e.recorrente ? 'RRULE:FREQ=WEEKLY' : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = `${e.titulo}.ics`; a.click();
  };
  const compartilhar = async () => {
    const t = `*${e.titulo}*\n${quando ? dataLonga(quando.toISOString().slice(0, 10)) + (e.hora ? ' às ' + horaCurta(e.hora) : '') : ''}${e.local ? '\n📍 ' + e.local : ''}\n\n${location.href}`;
    if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); }
  };

  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      {e.imagem && <img src={e.imagem} alt="" className="w-full h-56 object-cover rounded-[22px] mb-4" />}
      <p className="rotulo">{e.categoria}{e.recorrente && ' · toda semana'}</p>
      <h1 className="display text-[32px] mt-1">{e.titulo}</h1>
      <div className="cartao-plano p-4 mt-4 space-y-2 text-[15px]">
        {quando && <p className="flex items-center gap-2"><Clock size={18} className="text-acento" />{e.recorrente ? `${DIAS[Number(e.dia_semana)]}s` : dataLonga(e.data)}{e.hora && ` · ${horaCurta(e.hora)}`}{e.hora_fim && ` – ${horaCurta(e.hora_fim)}`}</p>}
        {e.local && <p className="flex items-center gap-2"><MapPin size={18} className="text-acento" />{e.local}</p>}
        {e.inscricao && <p className="flex items-center gap-2"><Users size={18} className="text-acento" />{inscritos === null ? 'Inscrições abertas' : `${inscritos} inscrito${inscritos === 1 ? '' : 's'}`}{vagasRest !== null && ` · ${vagasRest} vaga${vagasRest === 1 ? '' : 's'}`}{e.valor ? ` · ${dinheiro(e.valor)}` : ' · gratuito'}</p>}
      </div>
      {e.descricao && <Rico texto={e.descricao} className="mt-5 text-[16px]" />}
      {e.liturgia && <div className="cartao-plano p-4 mt-4"><p className="rotulo mb-2">Liturgia / programação</p><Rico texto={e.liturgia} className="text-sm" /></div>}
      {e.inscricao && (
        <div className="cartao p-5 mt-5">
          <p className="rotulo">Inscrição</p>
          {encerrado ? <p className="mt-2">As inscrições foram encerradas.</p> : vagasRest === 0 && !minha ? <p className="mt-2">As vagas acabaram. 😔</p> : (
            <Botao bloco className="mt-3" variante={minha ? 'perigo' : 'acento'} ocupado={ocupado} onClick={inscrever}>{minha ? 'Cancelar minha inscrição' : logado ? 'Inscrever-se' : 'Entrar para se inscrever'}</Botao>
          )}
          {e.inscricao_ate && !encerrado && <small className="suave text-xs block mt-2">Até {dataLonga(e.inscricao_ate)}</small>}
        </div>
      )}
      <Link href={`/perguntas/${e.id}`} className="btn btn-sec btn-bloco mt-5">Perguntas sobre este evento</Link>
      <div className="flex flex-wrap gap-2 mt-6">
        <SalvarEvento id={e.id} />
        <button className="btn btn-sec flex-1" onClick={ics}><CalendarPlus size={18} />Lembrete</button>
        {e.link && <a className="btn btn-sec flex-1" href={e.link} target="_blank" rel="noopener"><ExternalLink size={18} />Link</a>}
        <button className="btn btn-prim flex-1" onClick={compartilhar}><Share2 size={18} />Enviar</button>
      </div>
    </article>
  );
}

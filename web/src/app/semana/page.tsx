'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarDays, Check, ClipboardList, ArrowUpRight, Bookmark, Trash2, BookOpen } from 'lucide-react';
import { atualizarEspaco, inicioSemana, useEspacoPessoal, alternarEvento } from '@/lib/espaco-pessoal';
import { useToast } from '@/hooks/useApp';
import { supabase } from '@/lib/supabase';
import { dataCurta, deISO, hojeISO, horaCurta, proximaOcorrencia } from '@/lib/datas';
import type { Evento } from '@/lib/tipos';
import { Sync } from '@/components/semana/Sync';
import { Cabecalho, Vazio } from '@/components/ui';

const TAREFAS = [
  { id: 'leitura', titulo: 'Separar um momento para a Bíblia', href: '/biblia' },
  { id: 'devocional', titulo: 'Ler o devocional', href: '/devocional' },
  { id: 'oracao', titulo: 'Reservar um momento de oração', href: '/oracao' },
  { id: 'encontro', titulo: 'Conferir os encontros da igreja', href: '/agenda' },
];

export default function MinhaSemana() {
  const { atalhos, eventos, tarefas } = useEspacoPessoal();
  const { toast } = useToast();
  const [semana, setSemana] = useState('');
  const [lista, setLista] = useState<Evento[]>([]);
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'erro'>('carregando');
  const [tentativa, setTentativa] = useState(0);
  const ids = eventos.join(',');
  useEffect(() => {
    setSemana(inicioSemana());
  }, []);
  useEffect(() => {
    let ativo = true;
    if (!ids) { setLista([]); setEstado('ok'); return; }
    setEstado('carregando');
    supabase().from('ibnm_eventos').select('*').eq('publicado', true).in('id', ids.split(',')).then(({ data, error }) => {
      if (!ativo) return;
      if (error) { setEstado('erro'); return; }
      setLista((data || []) as Evento[]); setEstado('ok');
    }, () => { if (ativo) setEstado('erro'); });
    return () => { ativo = false; };
  }, [ids, tentativa]);
  const chave = (id: string) => `${semana}.${id}`;
  const feitos = TAREFAS.filter((t) => tarefas[chave(t.id)]).length;
  const fim = semana ? deISO(semana) : null;
  if (fim) fim.setDate(fim.getDate() + 6);
  const alternar = (id: string) => {
    if (!semana) return;
    if (!atualizarEspaco((e) => ({ ...e, tarefas: { ...e.tarefas, [chave(id)]: !e.tarefas[chave(id)] } }))) toast('Não foi possível salvar neste aparelho.', 'erro');
  };
  return <div className="anim-entrar">
    <Cabecalho titulo="Minha semana" sub="Organize seus próximos passos no seu ritmo." grande />
    <div className="semana-resumo">
      <div className="flex items-center gap-2"><CalendarDays size={20} /><span className="rotulo">Semana atual</span></div>
      <h2 className="display text-2xl mt-2">{semana && fim ? `${dataCurta(semana)} a ${dataCurta(hojeISO(fim))}` : 'Sua semana'}</h2>
      <p className="suave text-sm mt-1">Suas escolhas ficam salvas neste aparelho. Você pode ativar a sincronização abaixo.</p>
    </div>
    <section className="mt-6">
      <div className="flex items-center gap-2 mb-3"><ClipboardList size={20} className="text-acento" /><h2 className="titulo text-xl">Práticas da semana</h2><span className="chip ml-auto">{feitos}/{TAREFAS.length}</span></div>
      <div className="cartao overflow-hidden divide-y divide-borda">
        {TAREFAS.map((t) => <div key={t.id} className="flex items-center gap-3 p-3">
          <button className={`semana-check ${tarefas[chave(t.id)] ? 'marcado' : ''}`} onClick={() => alternar(t.id)} aria-label={`Marcar: ${t.titulo}`} aria-pressed={!!tarefas[chave(t.id)]}>{tarefas[chave(t.id)] && <Check size={17} />}</button>
          <Link href={t.href} className="flex-1 font-semibold text-sm">{t.titulo}</Link><ArrowUpRight size={16} className="text-suave" />
        </div>)}
      </div>
    </section>
    <section className="mt-6">
      <div className="flex items-center gap-2 mb-3"><Bookmark size={20} className="text-acento" /><h2 className="titulo text-xl">Eventos salvos</h2></div>
      {!eventos.length ? <Vazio titulo="Nenhum evento salvo" texto="Abra um encontro na agenda e toque em Salvar." acao={<Link href="/agenda" className="btn btn-sec btn-sm">Explorar agenda</Link>} /> :
        estado === 'carregando' ? <p className="suave">Carregando eventos…</p> :
        estado === 'erro' ? <div className="cartao p-4"><p>Não foi possível carregar os eventos.</p><button className="btn btn-sec btn-sm mt-2" onClick={() => setTentativa((n) => n + 1)}>Tentar novamente</button></div> :
        <div className="space-y-2">
          {lista.map((e) => { const d = proximaOcorrencia(e); return <div key={e.id} className="cartao flex items-center gap-2 p-3">
            <Link href={`/agenda/${e.id}`} className="flex-1"><b className="block">{e.titulo}</b><small className="suave">{d ? d.toLocaleDateString('pt-BR') : 'Data a confirmar'} {e.hora && `· ${horaCurta(e.hora)}`}</small></Link>
            <button className="btn btn-fantasma btn-icone" aria-label={`Remover ${e.titulo}`} onClick={() => { if (!alternarEvento(e.id)) toast('Não foi possível remover.', 'erro'); }}><Trash2 size={17} /></button>
          </div>; })}
          {eventos.filter((id) => !lista.some((e) => e.id === id)).map((id) => <div key={id} className="cartao p-3 flex items-center justify-between"><span className="suave text-sm">Evento indisponível</span><button className="btn btn-fantasma btn-sm" onClick={() => alternarEvento(id)}>Remover</button></div>)}
        </div>}
    </section>
    <Link href="/#atalhos" className="btn btn-sec btn-bloco mt-6"><BookOpen size={18} />Personalizar atalhos</Link>
    <Sync />
    <span className="sr-only">{atalhos.length} atalhos selecionados</span>
  </div>;
}

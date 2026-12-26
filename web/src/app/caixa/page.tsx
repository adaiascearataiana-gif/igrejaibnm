'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings, CheckCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import type { Notificacao, MensagemCaixa } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

const paraRota = (link: string) => { const l = (link || '').replace(/^\.?\/?#\//, '/'); return l.startsWith('/') ? l : '/'; };

export default function PaginaCaixa() {
  const { logado, pronto } = useAuth();
  const [aba, setAba] = useState<'minhas' | 'igreja'>('minhas');
  useEffect(() => { if (pronto && !logado) setAba('igreja'); }, [pronto, logado]);
  const { dados: minhas, recarregar } = useDados<MensagemCaixa[]>(logado ? 'caixa' : null, async () => { const { data, error } = await supabase().from('ibnm_caixa').select('*').order('criado_em', { ascending: false }).limit(60); if (error) throw error; return (data || []) as MensagemCaixa[]; }, [logado, pronto]);
  const { dados: igreja, carregando } = useDados<Notificacao[]>('novidades', async () => { const { data, error } = await supabase().from('ibnm_notificacoes').select('*').order('criado_em', { ascending: false }).limit(50); if (error) throw error; return data as Notificacao[]; });
  useEffect(() => { if (aba === 'igreja') localStorage.setItem('ibnm3.novidades.visto', new Date().toISOString()); }, [aba, igreja]);
  const marcarLidas = async () => { await supabase().from('ibnm_caixa').update({ lida: true }).eq('lida', false); recarregar(); };
  const abrir = async (m: MensagemCaixa) => { if (!m.lida) { await supabase().from('ibnm_caixa').update({ lida: true }).eq('id', m.id); recarregar(); } };
  const naoLidas = (minhas || []).filter((m) => !m.lida).length;

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Notificações" direita={<Link href="/notificacoes" className="btn btn-fantasma btn-icone" aria-label="Preferências"><Settings size={20} /></Link>} />
      <div className="abas mb-4">
        <button className={`aba ${aba === 'minhas' ? 'ativa' : ''}`} onClick={() => setAba('minhas')}>Para mim{naoLidas > 0 && <span className="ml-1.5 inline-grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-perigo text-white text-[10px]">{naoLidas}</span>}</button>
        <button className={`aba ${aba === 'igreja' ? 'ativa' : ''}`} onClick={() => setAba('igreja')}>Da igreja</button>
      </div>
      {aba === 'minhas' && (!logado ? <Vazio icone="🔒" titulo="Entre para ver suas mensagens" texto="Aqui chegam avisos pessoais: quando alguém ora por você, confirmação de horários, recados do grupo." acao={<Link href="/entrar?voltar=/caixa" className="btn btn-prim btn-sm">Entrar</Link>} />
        : !minhas ? <Esqueleto n={4} altura={72} /> : !minhas?.length ? <Vazio icone="📬" titulo="Caixa vazia" texto="Quando alguém orar pelo seu pedido ou a igreja responder você, aparece aqui." /> : (
          <>
            {naoLidas > 0 && <button className="btn btn-fantasma btn-xs mb-2 ml-auto flex" onClick={marcarLidas}><CheckCheck size={14} />Marcar todas como lidas</button>}
            <div className="cartao overflow-hidden divide-y divide-borda">{minhas.map((m) => <Link key={m.id} href={paraRota(m.link)} onClick={() => abrir(m)} className={`flex gap-3 px-4 py-3 ${m.lida ? '' : 'bg-acento-suave/40'}`}><span className="text-2xl">{m.icone || '🔔'}</span><div className="min-w-0 flex-1"><b className="block font-semibold text-[15px]">{m.titulo}</b><p className="suave text-sm linha-clamp-2">{m.corpo}</p><small className="suave text-xs">{tempoRelativo(m.criado_em)}</small></div>{!m.lida && <span className="w-2.5 h-2.5 rounded-full bg-acento mt-2 flex-none" />}</Link>)}</div>
          </>
        ))}
      {aba === 'igreja' && (carregando && !igreja ? <Esqueleto n={4} altura={72} /> : !igreja?.length ? <Vazio icone="🔔" titulo="Nada por aqui ainda" texto="Ative as notificações para não perder nenhum aviso." acao={<Link href="/notificacoes" className="btn btn-sec btn-sm">Notificações</Link>} /> : (
        <div className="cartao overflow-hidden divide-y divide-borda">{igreja.map((n) => <Link key={n.id} href={paraRota(n.link)} className="flex gap-3 px-4 py-3"><span className="text-2xl">{n.icone || '🔔'}</span><div className="min-w-0 flex-1"><b className="block font-semibold text-[15px]">{n.titulo}</b><p className="suave text-sm linha-clamp-2">{n.corpo}</p><small className="suave text-xs">{tempoRelativo(n.criado_em)}</small></div></Link>)}</div>
      ))}
    </div>
  );
}

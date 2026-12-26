'use client';
import Link from 'next/link';
import { Settings, Bell, Users, Radio } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { RECURSOS, SECOES_INFO } from '@/lib/admin-recursos';
import { Cabecalho } from '@/components/ui';
import { usePodeSecao } from '@/components/admin/permissao';

export default function PainelAdmin() {
  const { perfil, ehAdm } = useAuth(); const podeSecao = usePodeSecao();
  const { dados: n } = useDados('adm.resumo', async () => {
    const sb = supabase(); const c = (t: string, f: (q: ReturnType<ReturnType<typeof sb.from>['select']>) => unknown) => { const q = sb.from(t).select('*', { count: 'exact', head: true }); f(q); return q.then((r) => r.count || 0); };
    const [ofertas, oracoes, testemunhos, pedidos, visitantes, membros, trocas, cuidado, agenda] = await Promise.all([
      c('ibnm_ofertas', (q) => q.eq('status', 'pendente')), c('ibnm_oracoes', (q) => q.eq('privado', true).eq('status', 'aberto')), c('ibnm_testemunhos', (q) => q.eq('status', 'pendente')),
      c('ibnm_radio_pedidos', (q) => q.eq('status', 'novo')), c('ibnm_pessoas', (q) => q.eq('situacao', 'visitante')), c('ibnm_perfis', () => null), c('ibnm_escala_pessoas', (q) => q.eq('pediu_troca', true)), c('ibnm_cuidado', (q) => q.eq('status', 'novo')), c('ibnm_agendamentos', (q) => q.eq('status', 'pendente')),
    ]).catch(() => [0, 0, 0, 0, 0, 0, 0, 0, 0]);
    return { ofertas, oracoes, testemunhos, pedidos, visitantes, membros, trocas, cuidado, agenda };
  });
  const secoes = Object.keys(SECOES_INFO).filter(podeSecao);
  const pend = [
    n?.ofertas ? { t: `${n.ofertas} oferta(s) para confirmar`, h: '/admin/ofertas', s: 'financeiro' } : null,
    n?.oracoes ? { t: `${n.oracoes} mensagem(ns) em sigilo para o pastor`, h: '/admin/oracoes', s: 'comunidade' } : null,
    n?.testemunhos ? { t: `${n.testemunhos} testemunho(s) aguardando aprovação`, h: '/admin/testemunhos', s: 'comunidade' } : null,
    n?.pedidos ? { t: `${n.pedidos} pedido(s) de música na rádio`, h: '/admin/radio-pedidos', s: 'radio' } : null,
    n?.trocas ? { t: `${n.trocas} pedido(s) de troca em escalas`, h: '/admin/escalas', s: 'ministerios' } : null,
    n?.cuidado ? { t: `${n.cuidado} pessoa(s) compartilharam como estão`, h: '/admin/cuidado-respostas', s: 'cuidado' } : null,
    n?.agenda ? { t: `${n.agenda} pedido(s) de conversa com o pastor`, h: '/admin/agendamentos', s: 'cuidado' } : null,
  ].filter((p): p is { t: string; h: string; s: string } => !!p && podeSecao(p.s));
  return (
    <div>
      <Cabecalho titulo="Painel" sub={ehAdm ? `Olá, ${perfil?.nome?.split(' ')[0]} — você administra tudo.` : `Áreas que você administra`} voltar={false} grande />
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="cartao p-4"><p className="rotulo">Contas no app</p><b className="display text-3xl">{n?.membros ?? '–'}</b></div>
        <div className="cartao p-4"><p className="rotulo">Visitantes</p><b className="display text-3xl">{n?.visitantes ?? '–'}</b></div>
      </div>
      {pend.length > 0 && <div className="cartao overflow-hidden divide-y divide-borda mb-4 border-l-4 border-l-ouro">{pend.map((p) => <Link key={p.h} href={p.h} className="block px-4 py-3 text-sm font-semibold">⚠️ {p.t}</Link>)}</div>}
      {ehAdm && <div className="grid grid-cols-2 gap-2 mb-4">
        <Link href="/admin/igreja" className="cartao p-4 flex items-center gap-3"><Settings className="text-acento" /><b className="font-semibold text-sm">Dados da igreja</b></Link>
        <Link href="/admin/push" className="cartao p-4 flex items-center gap-3"><Bell className="text-acento" /><b className="font-semibold text-sm">Enviar notificação</b></Link>
        <Link href="/admin/gestores" className="cartao p-4 flex items-center gap-3"><Users className="text-acento" /><b className="font-semibold text-sm">Quem administra</b></Link>
        <Link href="/radio" className="cartao p-4 flex items-center gap-3"><Radio className="text-acento" /><b className="font-semibold text-sm">Ouvir a rádio</b></Link>
      </div>}
      {!ehAdm && podeSecao('push') && <Link href="/admin/push" className="cartao p-4 flex items-center gap-3 mb-4"><Bell className="text-acento" /><b className="font-semibold text-sm">Enviar notificação</b></Link>}
      {secoes.map((s) => { const info = SECOES_INFO[s]; const rs = RECURSOS.filter((r) => r.secao === s); return (
        <section key={s} className="mb-5">
          <p className="rotulo mb-2 pl-1 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: info.cor }} />{info.icone} {info.nome}</p>
          <div className="grid grid-cols-2 gap-2">{s === 'cuidado' && <Link href="/admin/cuidado" className="cartao-plano p-3 col-span-2 flex items-center gap-3"><span className="text-2xl">🫶</span><div><b className="font-semibold text-sm block">Quem sumiu · painel do cuidado</b><small className="suave text-[11px]">Membros sem atividade, pendências e contato rápido</small></div></Link>}{rs.map((r) => <Link key={r.chave} href={`/admin/${r.chave}`} className="cartao-plano p-3"><div className="text-2xl">{r.icone}</div><b className="font-semibold text-sm block mt-1">{r.plural || r.titulo + 's'}</b>{r.descricao && <small className="suave text-[11px] block leading-tight">{r.descricao}</small>}</Link>)}</div>
        </section>); })}
    </div>
  );
}

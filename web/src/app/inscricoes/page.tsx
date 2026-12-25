'use client';
import Link from 'next/link';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, horaCurta, hojeISO } from '@/lib/datas';
import type { Evento } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Insc = { id: string; evento_id: string; qtd: number; status: string; criado_em: string; evento: Evento | null };
function Conteudo() {
  const { perfil } = useAuth(); const { toast } = useToast();
  const { dados, carregando, recarregar } = useDados<Insc[]>('minhas-inscricoes', async () => {
    const sb = supabase(); const { data, error } = await sb.from('ibnm_inscricoes').select('*').eq('user_id', perfil!.id).order('criado_em', { ascending: false }); if (error) throw error;
    const ids = (data || []).map((i) => i.evento_id); const ev = ids.length ? (await sb.from('ibnm_eventos').select('*').in('id', ids)).data || [] : [];
    return (data || []).map((i) => ({ ...i, evento: ev.find((e) => e.id === i.evento_id) || null }));
  });
  const cancelar = async (i: Insc) => {
    if (!confirm('Cancelar sua inscrição?')) return;
    const { error } = await supabase().from('ibnm_inscricoes').update({ status: 'cancelado' }).eq('id', i.id);
    if (error) toast(mensagemErro(error), 'erro'); else { toast('Inscrição cancelada.'); recarregar(); }
  };
  const hoje = hojeISO(); const futuras = (dados || []).filter((i) => i.evento && (i.evento.data || '') >= hoje && i.status !== 'cancelado'); const passadas = (dados || []).filter((i) => !futuras.includes(i));
  const Cartao = ({ i }: { i: Insc }) => (
    <div className="cartao p-4 flex gap-3">
      <div className="w-14 text-center rounded-2xl bg-acento-suave py-2 flex-none"><b className="display text-2xl text-acento leading-none">{i.evento?.data ? Number(i.evento.data.slice(8, 10)) : '–'}</b><small className="block text-[10px] uppercase font-bold text-acento">{i.evento?.data ? dataLonga(i.evento.data).split(' de ')[1]?.slice(0, 3) : ''}</small></div>
      <div className="flex-1 min-w-0"><Link href={i.evento ? `/agenda/${i.evento_id}` : '#'} className="font-semibold block truncate">{i.evento?.titulo || 'Evento removido'}</Link><small className="suave text-xs">{i.evento?.hora && horaCurta(i.evento.hora)}{i.evento?.local && ` · ${i.evento.local}`}</small><div className="flex items-center gap-2 mt-2"><span className={`chip ${i.status === 'pago' ? '' : i.status === 'cancelado' ? 'chip-neutro' : 'chip-ouro'}`}>{i.status}</span><small className="suave text-xs">{i.qtd} {i.qtd === 1 ? 'vaga' : 'vagas'}</small>{i.status !== 'cancelado' && i.evento && (i.evento.data || '') >= hoje && <button className="text-xs text-perigo font-semibold ml-auto" onClick={() => cancelar(i)}>Cancelar</button>}</div></div>
    </div>
  );
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Minhas inscrições" sub="Eventos em que você se inscreveu" />
      {carregando && !dados ? <Esqueleto n={3} /> : !dados?.length ? <Vazio icone="🎟️" titulo="Nenhuma inscrição" texto="Os eventos com inscrição aparecem na Agenda." acao={<Link href="/agenda" className="btn btn-sec btn-sm">Ver agenda</Link>} /> : (<>
        {futuras.length > 0 && <section><p className="rotulo mb-2 pl-1">Próximos</p><div className="space-y-3">{futuras.map((i) => <Cartao key={i.id} i={i} />)}</div></section>}
        {passadas.length > 0 && <section className="mt-6 opacity-70"><p className="rotulo mb-2 pl-1">Anteriores</p><div className="space-y-3">{passadas.map((i) => <Cartao key={i.id} i={i} />)}</div></section>}
      </>)}
    </div>
  );
}
export default function PaginaInscricoes() { return <RequerLogin titulo="Minhas inscrições"><Conteudo /></RequerLogin>; }

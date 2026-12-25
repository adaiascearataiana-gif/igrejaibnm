'use client';
import { Cake, MessageCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { MESES } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio, Avatar } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type P = { id: string; nome: string; foto_url: string | null; nascimento: string; telefone: string | null };
function Conteudo() {
  const { perfil } = useAuth(); const hoje = new Date(); const mes = hoje.getMonth() + 1;
  const { dados, carregando } = useDados<P[]>(`aniversariantes.${mes}`, async () => { const { data, error } = await supabase().rpc('ibnm_aniversariantes', { p_mes: mes }); if (error) throw error; return data as P[]; });
  const dia = (p: P) => Number(p.nascimento.slice(8, 10));
  const lista = (dados || []).slice().sort((a, b) => dia(a) - dia(b));
  const hojeDia = hoje.getDate();
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Aniversariantes" sub={`Quem celebra em ${MESES[mes - 1].toLowerCase()}`} />
      {carregando && !dados ? <Esqueleto n={5} altura={60} /> : !lista.length ? <Vazio icone="🎂" titulo="Ninguém faz aniversário este mês" texto="Ou os membros ainda não preencheram a data de nascimento." /> : (
        <div className="cartao overflow-hidden divide-y divide-borda">{lista.map((p) => { const eHoje = dia(p) === hojeDia; return (
          <div key={p.id} className={`flex items-center gap-3 px-4 py-3 ${eHoje ? 'bg-acento-suave' : ''}`}>
            <div className="w-10 text-center"><b className="display text-xl">{dia(p)}</b></div>
            <Avatar nome={p.nome} foto={p.foto_url || undefined} tamanho={40} />
            <div className="flex-1 min-w-0"><b className="font-semibold block truncate">{p.nome}{p.id === perfil?.id && ' (você!)'}</b>{eHoje && <small className="text-acento text-xs font-semibold flex items-center gap-1"><Cake size={12} />Hoje!</small>}</div>
            {p.telefone && p.id !== perfil?.id && <a className="btn btn-icone btn-sec" href={`https://wa.me/55${p.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(`Feliz aniversário, ${p.nome.split(' ')[0]}! 🎉 Que Deus te abençoe muito!`)}`} target="_blank" rel="noopener" aria-label="Parabenizar"><MessageCircle size={18} /></a>}
          </div>); })}</div>
      )}
    </div>
  );
}
export default function PaginaAniversariantes() { return <RequerLogin titulo="Aniversariantes"><Conteudo /></RequerLogin>; }

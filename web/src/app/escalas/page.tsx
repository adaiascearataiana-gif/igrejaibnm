'use client';
import { Check, RefreshCw, Clock, MapPin } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, horaCurta, hojeISO } from '@/lib/datas';
import type { Escala, EscalaPessoa } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { Disponibilidade } from '@/components/escalas/Disponibilidade';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Item = EscalaPessoa & { escala: Escala | null; colegas: EscalaPessoa[] };
function Conteudo() {
  const { perfil } = useAuth(); const { toast } = useToast();
  const { dados, carregando, recarregar } = useDados<Item[]>(perfil?'adm.minhas-escalas.'+perfil.id:null, async () => {
    const { data: minhas, error } = await supabase().from('ibnm_escala_pessoas').select('*').eq('user_id', perfil!.id); if (error) throw error;
    const ids = (minhas || []).map((m) => m.escala_id); if (!ids.length) return [];
    const [{ data: escalas }, { data: todos }] = await Promise.all([supabase().from('ibnm_escalas').select('*').in('id', ids).gte('data', hojeISO()).order('data'), supabase().from('ibnm_escala_pessoas').select('*').in('escala_id', ids)]);
    return (escalas || []).map((e) => { const eu = (minhas || []).find((m) => m.escala_id === e.id)!; return { ...eu, escala: e, colegas: (todos || []).filter((p) => p.escala_id === e.id && p.id !== eu.id) }; });
  });
  const responder = async (it: Item, confirmado: boolean, troca = false) => {
    const { error } = await supabase().from('ibnm_escala_pessoas').update({ confirmado, pediu_troca: troca }).eq('id', it.id);
    if (error) toast(mensagemErro(error), 'erro'); else { toast(troca ? 'Pedido de troca enviado ao líder.' : confirmado ? 'Presença confirmada! 🙌' : 'Anotado.'); recarregar(); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Minhas escalas" sub="Onde você vai servir nos próximos dias" />
      {carregando && !dados ? <Esqueleto n={3} /> : !dados?.length ? <Vazio icone="🗓️" titulo="Você não está escalado(a) por enquanto" texto="Quando o líder te escalar, aparece aqui e na tela inicial." /> : (
        <div className="space-y-3">{dados.map((it) => (
          <div key={it.id} className={`cartao p-4 ${it.confirmado ? 'ring-1 ring-acento' : ''}`}>
            <p className="rotulo">{dataLonga(it.escala!.data)}{it.escala!.hora && ` · ${horaCurta(it.escala!.hora)}`}</p>
            <b className="titulo text-xl block mt-1">{it.escala!.titulo}</b>
            <p className="text-acento font-semibold text-sm mt-0.5">{it.funcao || 'Equipe'}</p>
            {it.escala!.observacao && <p className="suave text-sm mt-2 flex items-start gap-1"><Clock size={14} className="mt-1 flex-none" />{it.escala!.observacao}</p>}
            {it.colegas.length > 0 && <p className="suave text-xs mt-2 flex items-start gap-1"><MapPin size={12} className="mt-0.5 flex-none" />Com você: {it.colegas.map((c) => `${c.nome.split(' ')[0]}${c.funcao ? ' (' + c.funcao + ')' : ''}`).join(', ')}</p>}
            <div className="flex gap-2 mt-3">
              {it.pediu_troca ? <span className="chip chip-ouro">troca solicitada</span> : it.confirmado ? <span className="chip"><Check size={12} />confirmado</span> : <button className="btn btn-acento btn-sm" onClick={() => responder(it, true)}><Check size={16} />Confirmar</button>}
              {!it.pediu_troca && <button className="btn btn-sec btn-sm" onClick={() => responder(it, false, true)}><RefreshCw size={16} />Pedir troca</button>}
            </div>
          </div>
        ))}</div>
      )}
      <Disponibilidade />
    </div>
  );
}
export default function PaginaEscalas() { return <RequerLogin titulo="Minhas escalas"><Conteudo /></RequerLogin>; }

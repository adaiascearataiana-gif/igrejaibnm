'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MapPin, Clock, MessageCircle, UserPlus, UserMinus, Users } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { DIAS, horaCurta } from '@/lib/datas';
import type { Grupo } from '@/lib/tipos';
import { BotaoVoltar, Botao, Esqueleto, Rico, Avatar } from '@/components/ui';
import { useAuth, useToast } from '@/hooks/useApp';
import { EscalasGrupo } from '@/components/escalas/EscalasGrupo';
import { EstudosGrupo } from '@/components/grupos/Estudos';
import { MuralGrupo } from '@/components/grupos/Mural';

type Membro = { user_id: string; nome: string; papel: string };

export default function PaginaGrupo() {
  const { id } = useParams<{ id: string }>();
  const { logado, perfil, pode } = useAuth(); const { toast } = useToast();
  const { dados: g, carregando } = useDados<Grupo | null>(`grupo.${id}`, async () => { const { data, error } = await supabase().from('ibnm_grupos').select('*').eq('id', id).maybeSingle(); if (error) throw error; return data; });
  const [membros, setMembros] = useState<Membro[]>([]); const [ocupado, setOcupado] = useState(false);
  const carregarMembros = () => { if (logado) supabase().from('ibnm_grupo_membros').select('user_id,nome,papel').eq('grupo_id', id).then(({ data }) => setMembros((data || []) as Membro[])); };
  useEffect(carregarMembros, [id, logado]); // eslint-disable-line react-hooks/exhaustive-deps
  if (carregando && !g) return <Esqueleto n={3} altura={120} />;
  if (!g) return <p className="suave">Grupo não encontrado.</p>;
  const souMembro = membros.some((m) => m.user_id === perfil?.id);
  const souLider = !!perfil && (g.lider_id === perfil.id || membros.some(m => m.user_id === perfil.id && ['lider','auxiliar'].includes(m.papel)) || pode('area:grupos') || pode('ministerios'));
  const gereEscalas = !!perfil && (g.lider_id === perfil.id || membros.some(m => m.user_id === perfil.id && ['lider','auxiliar'].includes(m.papel)) || pode('area:escalas') || pode('ministerios'));
  const alternar = async () => {
    if (!logado || !perfil) { location.href = `/entrar?voltar=/grupos/${id}`; return; }
    setOcupado(true);
    try {
      if (souMembro) { await supabase().from('ibnm_grupo_membros').delete().eq('grupo_id', id).eq('user_id', perfil.id); toast('Você saiu do grupo.'); }
      else { const { error } = await supabase().from('ibnm_grupo_membros').insert({ grupo_id: id, user_id: perfil.id, nome: perfil.nome }); if (error) throw error; toast(`Bem-vindo(a) ao ${g.nome}! 🎉`); }
      carregarMembros();
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const zap = g.whatsapp ? `https://wa.me/${g.whatsapp.replace(/\D/g, '').replace(/^(?!55)/, '55')}?text=${encodeURIComponent(`Olá! Vi o grupo ${g.nome} no app da IBNM e quero participar.`)}` : '';
  return (
    <article className="anim-entrar">
      <BotaoVoltar />
      <div className="rounded-[26px] overflow-hidden aspect-[16/9] bg-fundo-2 relative">{g.imagem ? <img src={g.imagem} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grad flex items-center justify-center text-6xl">{g.icone || '👥'}</div>}</div>
      <h1 className="display text-[30px] mt-4">{g.nome}</h1>
      <div className="cartao-plano p-4 mt-3 space-y-2 text-[15px]">
        {g.lider_nome && <p className="flex items-center gap-2"><Users size={18} className="text-acento" />Líder: {g.lider_nome}</p>}
        {g.dia_semana !== null && g.dia_semana !== undefined && <p className="flex items-center gap-2"><Clock size={18} className="text-acento" />{DIAS[Number(g.dia_semana)]}{g.hora && ` às ${horaCurta(g.hora)}`}</p>}
        {g.local && <p className="flex items-center gap-2"><MapPin size={18} className="text-acento" />{g.local}</p>}
      </div>
      {g.descricao && <Rico texto={g.descricao} className="mt-4" />}
      <div className="flex gap-2 mt-6">
        {zap && <a className="btn btn-sec flex-1" href={zap} target="_blank" rel="noopener"><MessageCircle size={18} />WhatsApp</a>}
        <Botao className="flex-1" variante={souMembro ? 'perigo' : 'prim'} ocupado={ocupado} onClick={alternar}>{souMembro ? <><UserMinus size={18} />Sair do grupo</> : <><UserPlus size={18} />Quero participar</>}</Botao>
      </div>
      {logado && gereEscalas && <EscalasGrupo grupoId={id} />}
      {logado && (souMembro || souLider) && <EstudosGrupo grupoId={id} gerir={souLider} membro={souMembro} />}
      {logado && souMembro && <MuralGrupo grupoId={id} souLider={g.lider_id === perfil?.id || membros.some((m) => m.user_id === perfil?.id && m.papel === 'lider')} />}
      {logado && membros.length > 0 && (
        <section className="mt-7"><p className="rotulo mb-2">Participantes ({membros.length})</p><div className="flex flex-wrap gap-2">{membros.map((m) => <span key={m.user_id} className="pill !h-9"><Avatar nome={m.nome} tamanho={22} />{m.nome.split(' ')[0]}{m.papel !== 'membro' && <small className="suave">· {m.papel}</small>}</span>)}</div></section>
      )}
    </article>
  );
}

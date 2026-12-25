'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto, Folha, Botao, Campo, Entrada, Selecao, Avatar, Vazio } from '@/components/ui';

type Sec = { id: string; chave: string; nome: string; icone: string };
type Adm = { secao_id: string; user_id: string; perfil?: { nome: string; email: string; foto_url: string | null } };
export default function PaginaGestores() {
  const { ehAdm } = useAuth(); const { toast } = useToast(); const [add, setAdd] = useState(false); const [q, setQ] = useState(''); const [secao, setSecao] = useState('');
  const { dados, carregando, recarregar } = useDados('adm.gestores', async () => {
    const sb = supabase(); const [s, a] = await Promise.all([sb.from('ibnm_secoes').select('id,chave,nome,icone').order('ordem'), sb.from('ibnm_secao_adms').select('secao_id,user_id')]);
    const ids = Array.from(new Set((a.data || []).map((x) => x.user_id))); const perfis = ids.length ? (await sb.from('ibnm_perfis').select('id,nome,email,foto_url').in('id', ids)).data || [] : [];
    return { secoes: (s.data || []) as Sec[], adms: (a.data || []).map((x) => ({ ...x, perfil: perfis.find((p) => p.id === x.user_id) })) as Adm[] };
  });
  const { dados: busca } = useDados(q.length >= 2 ? `adm.busca.${q}` : null, async () => (await supabase().from('ibnm_perfis').select('id,nome,email,foto_url').ilike('nome', `%${q}%`).limit(10)).data || []);
  if (!ehAdm) return <Vazio icone="🔒" titulo="Só o administrador geral" />;
  const conceder = async (uid: string) => { if (!secao) return toast('Escolha a área.', 'erro'); const { error } = await supabase().from('ibnm_secao_adms').upsert({ secao_id: secao, user_id: uid }); if (error) toast(mensagemErro(error), 'erro'); else { toast('Acesso concedido.'); setAdd(false); recarregar(); } };
  const revogar = async (a: Adm) => { if (!confirm('Remover este acesso?')) return; const { error } = await supabase().from('ibnm_secao_adms').delete().eq('secao_id', a.secao_id).eq('user_id', a.user_id); if (error) toast(mensagemErro(error), 'erro'); else recarregar(); };
  if (carregando && !dados) return <Esqueleto n={4} />;
  return (
    <div>
      <Cabecalho titulo="Quem administra" sub="Dê acesso a áreas específicas do painel" voltar={false} direita={<Botao tamanho="sm" onClick={() => setAdd(true)}><Plus size={16} />Conceder</Botao>} />
      {dados?.secoes.map((s) => { const lista = dados.adms.filter((a) => a.secao_id === s.id); return (
        <section key={s.id} className="mb-4"><p className="rotulo mb-1.5 pl-1">{s.icone} {s.nome}</p>
          {!lista.length ? <p className="suave text-xs pl-1">Só o administrador geral.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{lista.map((a) => <div key={a.user_id} className="flex items-center gap-3 px-4 py-2.5"><Avatar nome={a.perfil?.nome} foto={a.perfil?.foto_url || undefined} tamanho={32} /><div className="flex-1 min-w-0"><b className="font-semibold text-sm block truncate">{a.perfil?.nome || a.user_id}</b><small className="suave text-xs">{a.perfil?.email}</small></div><button className="btn btn-icone btn-fantasma text-perigo" onClick={() => revogar(a)}><Trash2 size={14} /></button></div>)}</div>}
        </section>); })}
      <Folha aberta={add} aoFechar={() => setAdd(false)} titulo="Conceder acesso">
        <Campo rotulo="Área"><Selecao value={secao} onChange={(e) => setSecao(e.target.value)}><option value="">Escolher…</option>{dados?.secoes.map((s) => <option key={s.id} value={s.id}>{s.icone} {s.nome}</option>)}</Selecao></Campo>
        <Campo rotulo="Pessoa"><Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pelo nome…" /></Campo>
        <div className="divide-y divide-borda">{(busca || []).map((p) => <button key={p.id} className="w-full flex items-center gap-2 py-2 text-left" onClick={() => conceder(p.id)}><Avatar nome={p.nome} foto={p.foto_url || undefined} tamanho={30} /><div className="min-w-0 flex-1"><b className="font-semibold text-sm block truncate">{p.nome}</b><small className="suave text-xs">{p.email}</small></div><Plus size={16} className="text-acento" /></button>)}</div>
      </Folha>
    </div>
  );
}

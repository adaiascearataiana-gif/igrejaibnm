'use client';
import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Phone, Search, Settings2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto, Vazio, Avatar, Interruptor, Folha, Botao } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Pessoa = { id: string; nome: string; foto: string; telefone: string; email: string; ministerio: string; bairro: string; nascimento: string | null };

function Conteudo() {
  const { perfil, recarregarPerfil } = useAuth(); const { toast } = useToast();
  const [q, setQ] = useState(''); const [prefAberta, setPrefAberta] = useState(false); const [ocupado, setOcupado] = useState(false);
  const prefs = (perfil?.prefs || {}) as Record<string, boolean>;
  const [p, setP] = useState({ diretorio: false, diretorio_tel: true, diretorio_email: false, diretorio_nasc: true });
  useEffect(() => { setP({ diretorio: !!prefs.diretorio, diretorio_tel: prefs.diretorio_tel !== false, diretorio_email: !!prefs.diretorio_email, diretorio_nasc: prefs.diretorio_nasc !== false }); }, [perfil]); // eslint-disable-line react-hooks/exhaustive-deps
  const { dados, carregando, recarregar } = useDados<Pessoa[]>('diretorio', async () => { const { data, error } = await supabase().rpc('ibnm_diretorio'); if (error) throw error; return (data || []) as Pessoa[]; });
  const lista = useMemo(() => { const s = q.trim().toLowerCase(); return (dados || []).filter((x) => !s || x.nome.toLowerCase().includes(s) || (x.ministerio || '').toLowerCase().includes(s) || (x.bairro || '').toLowerCase().includes(s)); }, [dados, q]);
  const salvar = async () => {
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_perfis').update({ prefs: { ...(perfil?.prefs || {}), ...p } }).eq('id', perfil!.id); if (error) throw error; toast(p.diretorio ? 'Você agora aparece no diretório.' : 'Você saiu do diretório.'); setPrefAberta(false); recarregarPerfil?.(); recarregar(); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const letras = lista.reduce<Record<string, Pessoa[]>>((acc, x) => { const l = (x.nome[0] || '#').toUpperCase(); (acc[l] ||= []).push(x); return acc; }, {});
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Diretório da igreja" sub="Só membros logados veem. Cada um escolhe se aparece e o que mostra." direita={<button className="btn btn-sec btn-sm flex-none" onClick={() => setPrefAberta(true)}><Settings2 size={16} />Privacidade</button>} />
      {!prefs.diretorio && <button onClick={() => setPrefAberta(true)} className="cartao-plano p-3 w-full text-left text-sm mb-3 border border-dashed border-acento/50">👋 Você ainda não aparece no diretório. <b className="text-acento">Toque para participar</b> e deixar outros membros encontrarem você.</button>}
      <label className="entrada flex items-center gap-2 mb-3"><Search size={18} className="text-fraco" /><input className="flex-1 bg-transparent outline-none" placeholder="Buscar por nome, ministério ou bairro" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {carregando && !dados ? <Esqueleto n={6} altura={60} /> : !lista.length ? <Vazio icone="📒" titulo="Ninguém por aqui ainda" texto="Seja o primeiro a participar do diretório." /> : (
        Object.keys(letras).sort().map((l) => <section key={l} className="mb-3"><p className="rotulo pl-1 mb-1">{l}</p><div className="cartao overflow-hidden divide-y divide-borda">
          {letras[l].map((x) => { const tel = (x.telefone || '').replace(/\D/g, ''); return (
            <div key={x.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar nome={x.nome} foto={x.foto} tamanho={42} />
              <div className="flex-1 min-w-0"><b className="font-semibold text-[15px] block truncate">{x.nome}</b><small className="suave text-xs truncate block">{[x.ministerio, x.bairro].filter(Boolean).join(' · ') || 'Membro'}</small></div>
              {tel && <><a href={`tel:${tel}`} className="btn btn-sec btn-icone btn-sm" aria-label="Ligar"><Phone size={16} /></a><a href={`https://wa.me/55${tel.replace(/^55/, '')}`} target="_blank" rel="noopener" className="btn btn-prim btn-icone btn-sm" aria-label="WhatsApp"><MessageCircle size={16} /></a></>}
            </div>); })}
        </div></section>)
      )}
      <Folha aberta={prefAberta} aoFechar={() => setPrefAberta(false)} titulo="Minha privacidade no diretório">
        <Interruptor rotulo="Aparecer no diretório" dica="Outros membros logados poderão ver seu nome e foto" checked={p.diretorio} onChange={(e) => setP({ ...p, diretorio: e.target.checked })} />
        <Interruptor rotulo="Mostrar meu telefone/WhatsApp" checked={p.diretorio_tel} onChange={(e) => setP({ ...p, diretorio_tel: e.target.checked })} disabled={!p.diretorio} />
        <Interruptor rotulo="Mostrar meu e-mail" checked={p.diretorio_email} onChange={(e) => setP({ ...p, diretorio_email: e.target.checked })} disabled={!p.diretorio} />
        <Interruptor rotulo="Mostrar meu aniversário (dia e mês)" checked={p.diretorio_nasc} onChange={(e) => setP({ ...p, diretorio_nasc: e.target.checked })} disabled={!p.diretorio} />
        <Botao bloco ocupado={ocupado} onClick={salvar} className="mt-3">Salvar</Botao>
      </Folha>
    </div>
  );
}
export default function PaginaDiretorio() { return <RequerLogin titulo="o diretório de membros"><Conteudo /></RequerLogin>; }

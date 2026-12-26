'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { registrar as registrarJornada } from '@/lib/jornada';
import { motion } from 'framer-motion';
import { Hand, Lock, EyeOff, Sparkles } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import type { Oracao } from '@/lib/tipos';
import { Cabecalho, Botao, AreaTexto, Interruptor, Esqueleto, Vazio, Folha, Avatar } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

function Conteudo() {
  const { perfil } = useAuth(); const { toast } = useToast();
  const sp = useSearchParams();
  const [aba, setAba] = useState<'mural' | 'meus'>('mural');
  useEffect(() => { if (sp.get('aba') === 'meus') setAba('meus'); }, [sp]);
  const [novo, setNovo] = useState(false);
  const [texto, setTexto] = useState(''); const [anonimo, setAnonimo] = useState(false); const [privado, setPrivado] = useState(false); const [ocupado, setOcupado] = useState(false);
  const [apoiados, setApoiados] = useState<string[]>([]);
  useEffect(() => { try { setApoiados(JSON.parse(localStorage.getItem('ibnm3.apoios') || '[]')); } catch { /* ok */ } }, []);
  const [testemunhoDe, setTestemunhoDe] = useState<Oracao | null>(null); const [testemunho, setTestemunho] = useState('');

  const { dados, carregando, recarregar } = useDados<Oracao[]>(`oracoes.${aba}`, async () => {
    let q = supabase().from('ibnm_oracoes').select('*').order('criado_em', { ascending: false }).limit(80);
    q = aba === 'meus' ? q.eq('user_id', perfil!.id) : q.eq('privado', false);
    const { data, error } = await q; if (error) throw error; return data as Oracao[];
  }, [aba]);

  const enviar = async () => {
    if (texto.trim().length < 8) return toast('Conte um pouco mais sobre o pedido.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_oracoes').insert({ user_id: perfil!.id, nome: anonimo ? 'Anônimo' : perfil!.nome, pedido: texto.trim(), anonimo, privado }); if (error) throw error; registrarJornada('oracao', true).catch(() => {}); toast('Pedido enviado. Estamos orando com você 🙏'); setTexto(''); setNovo(false); setAba('meus'); recarregar(); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const apoiar = async (o: Oracao) => {
    if (apoiados.includes(o.id)) return;
    const novos = [...apoiados, o.id]; setApoiados(novos); localStorage.setItem('ibnm3.apoios', JSON.stringify(novos)); registrarJornada('oracao', true).catch(() => {});
    await supabase().from('ibnm_oracao_apoios').insert({ oracao_id: o.id, user_id: perfil!.id }).then(() => {}, () => {});
    await supabase().from('ibnm_oracoes').update({ apoios: (o.apoios || 0) + 1 }).eq('id', o.id).then(() => {}, () => {});
    recarregar();
  };
  const responder = async () => {
    if (!testemunhoDe) return;
    const { error } = await supabase().from('ibnm_oracoes').update({ status: 'respondido', testemunho: testemunho.trim() }).eq('id', testemunhoDe.id);
    if (error) toast(mensagemErro(error), 'erro'); else { toast('Glória a Deus! Testemunho registrado ✨'); setTestemunhoDe(null); setTestemunho(''); recarregar(); }
  };

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Oração" sub="Uma igreja que ora junto" direita={<Botao tamanho="sm" onClick={() => setNovo(true)}><Hand size={16} />Pedir</Botao>} />
      <div className="flex gap-2 mb-4">{(['mural', 'meus'] as const).map((t) => <button key={t} onClick={() => setAba(t)} className={`btn btn-sm !rounded-full ${aba === t ? 'btn-prim' : 'btn-sec'}`}>{t === 'mural' ? 'Mural da igreja' : 'Meus pedidos'}</button>)}</div>
      {carregando && !dados ? <Esqueleto n={4} /> : !dados?.length ? <Vazio icone="🙏" titulo={aba === 'mural' ? 'O mural está vazio' : 'Você ainda não fez pedidos'} texto="Compartilhe um pedido e a igreja ora com você." acao={<Botao tamanho="sm" onClick={() => setNovo(true)}>Fazer um pedido</Botao>} /> : (
        <div className="space-y-3">
          {dados.map((o) => (
            <motion.div key={o.id} layout className="cartao-plano p-4">
              <div className="flex items-center gap-2">
                <Avatar nome={o.anonimo ? '?' : o.nome} tamanho={32} />
                <div className="flex-1 min-w-0"><b className="text-sm font-semibold block truncate">{o.anonimo ? 'Alguém da igreja' : o.nome}</b><small className="suave text-xs">{tempoRelativo(o.criado_em)}{o.privado && <> · <Lock size={10} className="inline" /> só o pastor</>}</small></div>
                {o.status === 'respondido' && <span className="chip chip-ouro"><Sparkles size={12} />respondido</span>}
              </div>
              <p className="mt-3 text-[15px]">{o.pedido}</p>
              {o.testemunho && <p className="mt-2 text-sm text-acento bg-acento-suave rounded-xl p-3">✨ {o.testemunho}</p>}
              <div className="flex items-center gap-2 mt-3">
                {aba === 'mural' && <button onClick={() => apoiar(o)} className={`btn btn-xs ${apoiados.includes(o.id) ? 'btn-acento' : 'btn-sec'}`}>🙏 {apoiados.includes(o.id) ? 'Orando' : 'Estou orando'}{o.apoios > 0 && ` · ${o.apoios}`}</button>}
                {aba === 'meus' && o.status !== 'respondido' && <button onClick={() => setTestemunhoDe(o)} className="btn btn-xs btn-suave"><Sparkles size={14} />Deus respondeu?</button>}
                {aba === 'meus' && o.apoios > 0 && <small className="suave text-xs">{o.apoios} pessoa{o.apoios > 1 ? 's' : ''} orando</small>}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Folha aberta={novo} aoFechar={() => setNovo(false)} titulo="Pedido de oração">
        <AreaTexto rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva com suas palavras. Pode ser curto." />
        <Interruptor rotulo="Não mostrar meu nome" dica="Aparece como “Alguém da igreja”" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} />
        <Interruptor rotulo="Só para o pastor" dica="Não aparece no mural; só a liderança vê" checked={privado} onChange={(e) => setPrivado(e.target.checked)} />
        <Botao bloco className="mt-2" ocupado={ocupado} onClick={enviar}><Hand size={18} />Enviar pedido</Botao>
        <p className="suave text-xs mt-3 flex items-center gap-1"><EyeOff size={12} />Pedidos são lidos com carinho e sigilo pela equipe de intercessão.</p>
      </Folha>
      <Folha aberta={!!testemunhoDe} aoFechar={() => setTestemunhoDe(null)} titulo="Deus respondeu! 🙌">
        <p className="suave text-sm mb-3">Conte em poucas palavras como Deus agiu — isso encoraja toda a igreja.</p>
        <AreaTexto rows={4} value={testemunho} onChange={(e) => setTestemunho(e.target.value)} placeholder="Deus respondeu assim…" />
        <Botao bloco className="mt-3" onClick={responder}>Registrar resposta</Botao>
      </Folha>
    </div>
  );
}

export default function PaginaOracao() { return <RequerLogin titulo="Pedido de oração"><Suspense fallback={<Esqueleto n={3} altura={100} />}><Conteudo /></Suspense></RequerLogin>; }

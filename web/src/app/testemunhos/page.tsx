'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { tempoRelativo } from '@/lib/datas';
import { Cabecalho, Esqueleto, Vazio, Folha, Campo, Entrada, AreaTexto, Interruptor, Botao, Avatar, Rico } from '@/components/ui';

type T = { id: string; nome: string; titulo: string; texto: string; imagem: string; anonimo: boolean; criado_em: string };
export default function PaginaTestemunhos() {
  const { logado, perfil } = useAuth(); const { toast } = useToast(); const router = useRouter();
  const [novo, setNovo] = useState(false); const [titulo, setTitulo] = useState(''); const [texto, setTexto] = useState(''); const [anonimo, setAnonimo] = useState(false); const [ocupado, setOcupado] = useState(false);
  const { dados, carregando } = useDados<T[]>('testemunhos', async () => { const { data, error } = await supabase().from('ibnm_testemunhos').select('*').eq('status', 'aprovado').order('criado_em', { ascending: false }).limit(60); if (error) throw error; return data as T[]; });
  const enviar = async () => {
    if (!logado) { router.push('/entrar?voltar=/testemunhos'); return; }
    if (titulo.trim().length < 3 || texto.trim().length < 10) return toast('Conte um pouco mais.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_testemunhos').insert({ nome: perfil!.nome, titulo: titulo.trim(), texto: texto.trim(), anonimo }); if (error) throw error; toast('Recebido! Será publicado após a revisão do pastor. ✨'); setNovo(false); setTitulo(''); setTexto(''); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Testemunhos" sub="O que Deus tem feito entre nós" direita={<Botao tamanho="sm" onClick={() => setNovo(true)}><Sparkles size={16} />Contar</Botao>} />
      {carregando && !dados ? <Esqueleto n={3} altura={140} /> : !dados?.length ? <Vazio icone="✨" titulo="Seja o primeiro a testemunhar" texto="Compartilhe o que Deus fez na sua vida." acao={<Botao tamanho="sm" onClick={() => setNovo(true)}>Contar meu testemunho</Botao>} /> : (
        <div className="space-y-4">{dados.map((t) => (
          <article key={t.id} className="cartao overflow-hidden">
            {t.imagem && <img src={t.imagem} alt="" className="w-full h-48 object-cover" />}
            <div className="p-5"><div className="flex items-center gap-2"><Avatar nome={t.anonimo ? '?' : t.nome} tamanho={30} /><small className="suave text-xs">{t.anonimo ? 'Alguém da igreja' : t.nome} · {tempoRelativo(t.criado_em)}</small></div><h3 className="titulo text-xl mt-3">{t.titulo}</h3><Rico texto={t.texto} className="mt-2 text-[15px]" /></div>
          </article>
        ))}</div>
      )}
      <Folha aberta={novo} aoFechar={() => setNovo(false)} titulo="Meu testemunho">
        <Campo rotulo="Título"><Entrada value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Deus cuidou da minha família" /></Campo>
        <Campo rotulo="Conte o que aconteceu"><AreaTexto rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
        <Interruptor rotulo="Não mostrar meu nome" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} />
        <Botao bloco ocupado={ocupado} onClick={enviar}>Enviar para revisão</Botao>
      </Folha>
    </div>
  );
}

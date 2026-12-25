'use client';
import { useState } from 'react';
import { useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Campo, Entrada, Selecao, AreaTexto, Botao } from '@/components/ui';
import Link from 'next/link';

export default function PaginaVisitante() {
  const cfg = useConfig(); const { toast } = useToast();
  const [f, setF] = useState({ nome: '', telefone: '', email: '', como_conheceu: '', observacao: '' });
  const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  const c = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });
  const enviar = async () => {
    if (f.nome.trim().length < 3) return toast('Diga seu nome, por favor.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_pessoas').insert({ ...f, situacao: 'visitante', primeira_visita: new Date().toISOString().slice(0, 10) }); if (error) throw error; setFeito(true); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  if (feito) return <div className="anim-entrar cartao p-8 text-center mt-6"><div className="text-5xl">🤗</div><h2 className="display text-2xl mt-3">Que alegria, {f.nome.split(' ')[0]}!</h2><p className="suave mt-2">Em breve alguém da nossa equipe vai falar com você. Sinta-se em casa.</p><Link href="/" className="btn btn-prim mt-6">Conhecer o app</Link></div>;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Seja bem-vindo(a)!" sub={`Deixe seu contato e a ${cfg.sigla || 'IBNM'} te recebe com carinho`} />
      <div className="cartao p-5">
        <Campo rotulo="Seu nome"><Entrada {...c('nome')} autoComplete="name" /></Campo>
        <Campo rotulo="WhatsApp"><Entrada inputMode="tel" {...c('telefone')} placeholder="(85) 9…" /></Campo>
        <Campo rotulo="E-mail (opcional)"><Entrada type="email" {...c('email')} /></Campo>
        <Campo rotulo="Como conheceu a igreja?"><Selecao {...c('como_conheceu')}><option value="">Escolher…</option><option>Convite de um amigo ou familiar</option><option>Redes sociais</option><option>Passei em frente</option><option>Rádio IBNM</option><option>Outro</option></Selecao></Campo>
        <Campo rotulo="Quer deixar um recado ou pedido de oração?"><AreaTexto rows={3} {...c('observacao')} /></Campo>
        <Botao bloco ocupado={ocupado} onClick={enviar}>Enviar</Botao>
        <p className="suave text-xs mt-3">Seus dados ficam só com a equipe de recepção da igreja.</p>
      </div>
    </div>
  );
}

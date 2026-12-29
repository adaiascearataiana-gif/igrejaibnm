'use client';
import { useState } from 'react';
import { useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Campo, Entrada, Selecao, AreaTexto, Botao } from '@/components/ui';
import Link from 'next/link';

export default function PaginaVisitante() {
  const cfg = useConfig(); const { toast } = useToast();
  const [f, setF] = useState({ nome: '', telefone: '', email: '', como_conheceu: '', observacao: '' });
  const [consentiu, setConsentiu] = useState(false);
  const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  const c = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });
  const enviar = async () => {
    if (f.nome.trim().length < 3) return toast('Diga seu nome, por favor.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_pessoas').insert({ ...f, telefone: consentiu ? f.telefone : '', email: consentiu ? f.email : '', consentimento_contato: consentiu, situacao: 'visitante', primeira_visita: new Date().toISOString().slice(0, 10) }); if (error) throw error; setFeito(true); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  if (feito) return <div className="anim-entrar cartao p-8 text-center mt-6"><div className="text-5xl">🤗</div><h2 className="display text-2xl mt-3">Que alegria, {f.nome.split(' ')[0]}!</h2><p className="suave mt-2">{consentiu ? 'Nossa equipe poderá entrar em contato com você.' : 'Sua visita foi registrada. Sinta-se em casa.'}</p><div className="flex flex-wrap justify-center gap-2 mt-6"><Link href="/agenda" className="btn btn-sec">Ver agenda</Link><Link href="/igreja" className="btn btn-sec">Conhecer a igreja</Link><Link href="/" className="btn btn-prim">Conhecer o app</Link></div></div>;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Seja bem-vindo(a)!" sub={`Conte sobre sua visita e a ${cfg.sigla || 'IBNM'} te recebe com carinho`} />
      <div className="cartao p-5">
        <Campo rotulo="Seu nome"><Entrada {...c('nome')} autoComplete="name" /></Campo>
        <label className="flex items-start gap-2 my-3 text-sm"><input type="checkbox" checked={consentiu} onChange={e=>setConsentiu(e.target.checked)}/>Autorizo a equipe da igreja a entrar em contato comigo.</label>
        {consentiu && <><Campo rotulo="WhatsApp"><Entrada inputMode="tel" {...c('telefone')} placeholder="(85) 9…" /></Campo>
        <Campo rotulo="E-mail (opcional)"><Entrada type="email" {...c('email')} /></Campo></>}
        <Campo rotulo="Como conheceu a igreja?"><Selecao {...c('como_conheceu')}><option value="">Escolher…</option><option>Convite de um amigo ou familiar</option><option>Redes sociais</option><option>Passei em frente</option><option>Rádio IBNM</option><option>Outro</option></Selecao></Campo>
        <Campo rotulo="Quer deixar um recado ou pedido de oração?"><AreaTexto rows={3} {...c('observacao')} /></Campo>
        <Botao bloco ocupado={ocupado} onClick={enviar}>Enviar</Botao>
        <p className="suave text-xs mt-3">Seus dados ficam só com a equipe de recepção da igreja.</p>
      </div>
    </div>
  );
}

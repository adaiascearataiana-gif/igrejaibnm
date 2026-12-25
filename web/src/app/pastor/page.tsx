'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Campo, Selecao, AreaTexto, Entrada, Botao } from '@/components/ui';
import Link from 'next/link';

export default function PaginaPastor() {
  const cfg = useConfig(); const { logado, perfil } = useAuth(); const { toast } = useToast(); const router = useRouter();
  const [tipo, setTipo] = useState('Conversa'); const [texto, setTexto] = useState(''); const [contato, setContato] = useState(''); const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  const wpp = (cfg.whatsapp || cfg.telefone || '').replace(/\D/g, '');
  const enviar = async () => {
    if (!logado) { router.push('/entrar?voltar=/pastor'); return; }
    if (texto.trim().length < 5) return toast('Escreva sua mensagem.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_oracoes').insert({ nome: perfil?.nome || '', pedido: `[${tipo} pastoral] ${texto.trim()}${contato ? '\nContato: ' + contato : ''}`, privado: true }); if (error) throw error; setFeito(true); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Fale com o pastor" sub="Precisa de uma conversa, oração ou aconselhamento? Estamos aqui." />
      <div className="grad rounded-[24px] p-6"><div className="text-4xl">💙</div><p className="display text-2xl mt-2">{cfg.pastor ? `Pr. ${cfg.pastor.replace(/^pr\.?\s*/i, '')}` : 'Equipe pastoral'}</p><p className="text-white/85 text-sm mt-1">Tudo o que você compartilhar aqui fica em sigilo, entre você e a equipe pastoral.</p>
        {wpp && <a className="btn bg-white text-[#0b1620] mt-4" href={`https://wa.me/55${wpp.replace(/^55/, '')}?text=${encodeURIComponent('Olá, pastor. Gostaria de conversar.')}`} target="_blank" rel="noopener"><MessageCircle size={18} />Conversar pelo WhatsApp</a>}</div>
      {feito ? <div className="cartao p-6 text-center mt-4"><div className="text-4xl">🙏</div><b className="display text-xl block mt-2">Mensagem enviada</b><p className="suave text-sm mt-1">O pastor vai receber com carinho e falar com você em breve.</p><Link href="/" className="btn btn-sec mt-4">Voltar ao início</Link></div> : (
        <div className="cartao p-5 mt-4">
          <b className="font-semibold block mb-3">Ou envie uma mensagem em sigilo pelo app</b>
          <Campo rotulo="Assunto"><Selecao value={tipo} onChange={(e) => setTipo(e.target.value)}>{['Conversa', 'Aconselhamento', 'Pedido de visita', 'Oração', 'Casamento', 'Batismo', 'Outro'].map((t) => <option key={t}>{t}</option>)}</Selecao></Campo>
          <Campo rotulo="Mensagem"><AreaTexto rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Conte com suas palavras…" /></Campo>
          <Campo rotulo="Melhor forma de contato (opcional)"><Entrada value={contato} onChange={(e) => setContato(e.target.value)} placeholder="WhatsApp, melhor horário…" /></Campo>
          <Botao bloco ocupado={ocupado} onClick={enviar}><Send size={18} />{logado ? 'Enviar em sigilo' : 'Entrar para enviar'}</Botao>
        </div>
      )}
    </div>
  );
}

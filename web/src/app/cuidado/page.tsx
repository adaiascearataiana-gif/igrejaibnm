'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HeartPulse, Send } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, AreaTexto, Interruptor, Botao } from '@/components/ui';
import { HUMORES } from '@/components/Cuidado';

export default function PaginaCuidado() {
  const { logado, perfil } = useAuth(); const cfg = useConfig(); const { toast } = useToast(); const router = useRouter();
  const [humor, setHumor] = useState(''); const [msg, setMsg] = useState(''); const [contato, setContato] = useState(true); const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  const wpp = (cfg.whatsapp || cfg.telefone || '').replace(/\D/g, '');
  const enviar = async () => {
    if (!logado) return router.push('/entrar?voltar=/cuidado');
    if (!humor) return toast('Escolha como você está.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_cuidado').insert({ nome: perfil?.nome || '', telefone: perfil?.telefone || '', humor, mensagem: msg.trim(), quer_contato: contato }); if (error) throw error; setFeito(true); localStorage.setItem('ibnm3.humor.dia', new Date().toISOString().slice(0, 10)); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Como você está?" sub="Ninguém precisa passar por nada sozinho. A igreja quer cuidar de você." />
      <div className="grad rounded-[24px] p-6"><HeartPulse size={36} /><p className="display text-2xl mt-2">Cuidado pastoral</p><p className="text-white/85 text-sm mt-1">Conte como está seu coração. Só a equipe pastoral vê, e alguém pode falar com você se quiser.</p></div>
      {feito ? <div className="cartao p-6 text-center mt-4"><div className="text-4xl">💚</div><b className="display text-xl block mt-2">Obrigado por compartilhar</b><p className="suave text-sm mt-1">{contato ? 'Alguém da equipe pastoral vai falar com você em breve.' : 'Estamos orando por você.'}</p>
        {wpp && <a className="btn btn-sec mt-4" href={`https://wa.me/55${wpp.replace(/^55/, '')}?text=${encodeURIComponent('Olá, preciso conversar com alguém da igreja.')}`} target="_blank" rel="noopener">Falar agora pelo WhatsApp</a>}<br /><Link href="/" className="btn btn-fantasma mt-2">Voltar ao início</Link></div> : (
        <div className="cartao p-5 mt-4">
          <div className="grid grid-cols-5 gap-1.5">
            {HUMORES.map((h) => <button key={h.v} onClick={() => setHumor(h.v)} className={`rounded-2xl py-2 flex flex-col items-center gap-0.5 border transition ${humor === h.v ? 'border-acento bg-acento-suave scale-105' : 'border-borda'}`}><span className="text-2xl">{h.e}</span><span className="text-[10px] font-semibold">{h.t}</span></button>)}
          </div>
          <div className="mt-4"><AreaTexto rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Quer contar o que está acontecendo? (opcional)" /></div>
          <Interruptor rotulo="Quero que alguém da igreja me procure" dica="Pastor ou equipe de cuidado entra em contato" checked={contato} onChange={(e) => setContato(e.target.checked)} />
          <Botao bloco ocupado={ocupado} onClick={enviar} className="mt-2"><Send size={18} />{logado ? 'Enviar' : 'Entrar para enviar'}</Botao>
          <p className="suave text-xs mt-3">Em caso de emergência, ligue 188 (CVV) ou 192 (SAMU). Você é importante.</p>
        </div>
      )}
    </div>
  );
}

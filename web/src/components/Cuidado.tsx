'use client';
/* "Como você está hoje?" — cartão do início (1x por dia) que alimenta o cuidado pastoral. */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { hojeISO } from '@/lib/datas';
import { registrar as registrarJornada } from '@/lib/jornada';
import { AreaTexto, Botao, Interruptor } from '@/components/ui';

export const HUMORES: { v: string; e: string; t: string }[] = [
  { v: 'otimo', e: '😄', t: 'Ótimo' }, { v: 'bem', e: '🙂', t: 'Bem' }, { v: 'mais_ou_menos', e: '😐', t: 'Mais ou menos' }, { v: 'mal', e: '😔', t: 'Mal' }, { v: 'dificil', e: '😢', t: 'Difícil' },
];

export function CartaoComoEstou() {
  const { logado, perfil } = useAuth(); const { toast } = useToast();
  const [visivel, setVisivel] = useState(false); const [humor, setHumor] = useState(''); const [msg, setMsg] = useState(''); const [contato, setContato] = useState(false); const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setVisivel(logado && localStorage.getItem('ibnm3.humor.dia') !== hojeISO()); }, [logado]);
  if (!visivel || !perfil) return null;
  const fechar = () => { localStorage.setItem('ibnm3.humor.dia', hojeISO()); setVisivel(false); };
  const enviar = async () => {
    if (!humor) return;
    setOcupado(true);
    try {
      const { error } = await supabase().from('ibnm_cuidado').insert({ nome: perfil.nome, telefone: perfil.telefone || '', humor, mensagem: msg.trim(), quer_contato: contato }); if (error) throw error;
      registrarJornada('oracao', true).catch(() => {});
      toast(humor === 'mal' || humor === 'dificil' || contato ? 'Obrigado por compartilhar. Alguém da equipe pastoral vai falar com você. 💚' : 'Que bom! Obrigado por contar. 💚');
      fechar();
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const precisa = humor === 'mal' || humor === 'dificil' || humor === 'mais_ou_menos';
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="cartao p-4 mt-4 border-l-4 border-l-[#16a34a]">
      <div className="flex items-start justify-between gap-2">
        <div><b className="font-semibold block">Como você está hoje, {perfil.nome.split(' ')[0]}?</b><small className="suave text-xs">Só a equipe pastoral vê sua resposta.</small></div>
        <button onClick={fechar} className="suave text-xs font-semibold">Agora não</button>
      </div>
      <div className="grid grid-cols-5 gap-1.5 mt-3">
        {HUMORES.map((h) => <button key={h.v} onClick={() => setHumor(h.v)} className={`rounded-2xl py-2 flex flex-col items-center gap-0.5 border transition ${humor === h.v ? 'border-acento bg-acento-suave scale-105' : 'border-borda'}`}><span className="text-2xl">{h.e}</span><span className="text-[10px] font-semibold">{h.t}</span></button>)}
      </div>
      <AnimatePresence>
        {humor && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3">
              <AreaTexto rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={precisa ? 'Quer contar o que está acontecendo? (opcional)' : 'Quer compartilhar um motivo de gratidão? (opcional)'} />
              <Interruptor rotulo="Quero que alguém da igreja me procure" checked={contato} onChange={(e) => setContato(e.target.checked)} />
              <Botao bloco ocupado={ocupado} onClick={enviar} className="mt-1">Enviar</Botao>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

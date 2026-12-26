'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CalendarCheck, MessageCircle, Send } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, hojeISO } from '@/lib/datas';
import type { Agendamento } from '@/lib/tipos';
import { Cabecalho, Campo, Selecao, AreaTexto, Entrada, Botao, Esqueleto } from '@/components/ui';
import Link from 'next/link';

const STATUS: Record<string, { t: string; c: string }> = { pendente: { t: 'Aguardando confirmação', c: 'bg-aviso/15 text-aviso' }, confirmado: { t: 'Confirmado ✓', c: 'bg-[#16a34a]/15 text-[#16a34a]' }, remarcado: { t: 'Remarcado', c: 'bg-acento-suave text-acento' }, cancelado: { t: 'Cancelado', c: 'bg-perigo/10 text-perigo' } };

function Conteudo() {
  const cfg = useConfig(); const { logado, perfil, pronto } = useAuth(); const { toast } = useToast(); const router = useRouter(); const sp = useSearchParams();
  const [aba, setAba] = useState<'mensagem' | 'agenda'>('mensagem');
  useEffect(() => { if (sp.get('aba') === 'agenda') setAba('agenda'); }, [sp]);
  const [tipo, setTipo] = useState('Conversa'); const [texto, setTexto] = useState(''); const [contato, setContato] = useState(''); const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  // agenda
  const [ag, setAg] = useState({ assunto: 'Aconselhamento', data: '', periodo: 'tarde', mensagem: '', telefone: '' });
  const { dados: meus, recarregar } = useDados<Agendamento[]>(logado ? 'agendamentos.meus' : null, async () => { const { data, error } = await supabase().from('ibnm_agendamentos').select('*').order('data', { ascending: false }).limit(10); if (error) throw error; return (data || []) as Agendamento[]; }, [logado, pronto]);
  const wpp = (cfg.whatsapp || cfg.telefone || '').replace(/\D/g, '');

  const enviar = async () => {
    if (!logado) { router.push('/entrar?voltar=/pastor'); return; }
    if (texto.trim().length < 5) return toast('Escreva sua mensagem.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_oracoes').insert({ nome: perfil?.nome || '', pedido: `[${tipo} pastoral] ${texto.trim()}${contato ? '\nContato: ' + contato : ''}`, privado: true }); if (error) throw error; setFeito(true); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const agendar = async () => {
    if (!logado) { router.push('/entrar?voltar=/pastor?aba=agenda'); return; }
    if (!ag.data) return toast('Escolha uma data.', 'erro');
    if (ag.data < hojeISO()) return toast('Escolha uma data futura.', 'erro');
    setOcupado(true);
    try {
      const { error } = await supabase().from('ibnm_agendamentos').insert({ nome: perfil?.nome || '', telefone: ag.telefone || perfil?.telefone || '', assunto: ag.assunto, data: ag.data, periodo: ag.periodo, mensagem: ag.mensagem.trim() }); if (error) throw error;
      toast('Pedido enviado! Você receberá a confirmação aqui no app.'); setAg({ ...ag, data: '', mensagem: '' }); recarregar();
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Fale com o pastor" sub="Precisa de uma conversa, oração ou aconselhamento? Estamos aqui." />
      <div className="grad rounded-[24px] p-6"><div className="text-4xl">💙</div><p className="display text-2xl mt-2">{cfg.pastor ? `Pr. ${cfg.pastor.replace(/^pr\.?\s*/i, '')}` : 'Equipe pastoral'}</p><p className="text-white/85 text-sm mt-1">Tudo o que você compartilhar aqui fica em sigilo, entre você e a equipe pastoral.</p>
        {wpp && <a className="btn btn-branco mt-4" href={`https://wa.me/55${wpp.replace(/^55/, '')}?text=${encodeURIComponent('Olá, pastor. Gostaria de conversar.')}`} target="_blank" rel="noopener"><MessageCircle size={18} />Conversar pelo WhatsApp</a>}</div>

      <div className="abas mt-4">{(['mensagem', 'agenda'] as const).map((t) => <button key={t} className={`aba ${aba === t ? 'ativa' : ''}`} onClick={() => setAba(t)}>{t === 'mensagem' ? '✉️ Mensagem sigilosa' : '📅 Agendar conversa'}</button>)}</div>

      {aba === 'mensagem' && (feito ? <div className="cartao p-6 text-center mt-4"><div className="text-4xl">🙏</div><b className="display text-xl block mt-2">Mensagem enviada</b><p className="suave text-sm mt-1">O pastor vai receber com carinho e falar com você em breve.</p><Link href="/" className="btn btn-sec mt-4">Voltar ao início</Link></div> : (
        <div className="cartao p-5 mt-4">
          <b className="font-semibold block mb-3">Envie uma mensagem em sigilo pelo app</b>
          <Campo rotulo="Assunto"><Selecao value={tipo} onChange={(e) => setTipo(e.target.value)}>{['Conversa', 'Aconselhamento', 'Pedido de visita', 'Oração', 'Casamento', 'Batismo', 'Outro'].map((t) => <option key={t}>{t}</option>)}</Selecao></Campo>
          <Campo rotulo="Mensagem"><AreaTexto rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Conte com suas palavras…" /></Campo>
          <Campo rotulo="Melhor forma de contato (opcional)"><Entrada value={contato} onChange={(e) => setContato(e.target.value)} placeholder="WhatsApp, melhor horário…" /></Campo>
          <Botao bloco ocupado={ocupado} onClick={enviar}><Send size={18} />{logado ? 'Enviar em sigilo' : 'Entrar para enviar'}</Botao>
        </div>
      ))}

      {aba === 'agenda' && (
        <>
          <div className="cartao p-5 mt-4">
            <b className="font-semibold block mb-1">Marque um horário com o pastor</b>
            <p className="suave text-xs mb-3">Você sugere o dia e o período; a secretaria confirma e você recebe o aviso no app.</p>
            <Campo rotulo="Assunto"><Selecao value={ag.assunto} onChange={(e) => setAg({ ...ag, assunto: e.target.value })}>{['Aconselhamento', 'Oração', 'Casamento', 'Batismo', 'Apresentação de criança', 'Visita', 'Outro'].map((t) => <option key={t}>{t}</option>)}</Selecao></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Dia"><Entrada type="date" min={hojeISO()} value={ag.data} onChange={(e) => setAg({ ...ag, data: e.target.value })} /></Campo>
              <Campo rotulo="Período"><Selecao value={ag.periodo} onChange={(e) => setAg({ ...ag, periodo: e.target.value })}><option value="manha">Manhã</option><option value="tarde">Tarde</option><option value="noite">Noite</option></Selecao></Campo>
            </div>
            <Campo rotulo="WhatsApp para contato"><Entrada value={ag.telefone} onChange={(e) => setAg({ ...ag, telefone: e.target.value })} placeholder={perfil?.telefone || '(85) 9…'} /></Campo>
            <Campo rotulo="Quer adiantar algo? (opcional)"><AreaTexto rows={3} value={ag.mensagem} onChange={(e) => setAg({ ...ag, mensagem: e.target.value })} /></Campo>
            <Botao bloco ocupado={ocupado} onClick={agendar}><CalendarCheck size={18} />{logado ? 'Pedir horário' : 'Entrar para agendar'}</Botao>
          </div>
          {logado && (meus && meus.length > 0 && (
            <section className="mt-5"><p className="rotulo mb-2 pl-1">Meus pedidos</p>
              <div className="cartao overflow-hidden divide-y divide-borda">{meus.map((m) => <div key={m.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2"><b className="font-semibold text-[15px]">{m.assunto}</b><span className={`pill !h-6 !text-[11px] ${STATUS[m.status]?.c}`}>{STATUS[m.status]?.t || m.status}</span></div>
                <small className="suave text-xs block">{dataLonga(m.data)} · {m.hora ? m.hora.slice(0, 5) : { manha: 'manhã', tarde: 'tarde', noite: 'noite' }[m.periodo] || m.periodo}</small>
                {m.resposta && <p className="text-sm mt-1 bg-fundo-2 rounded-xl px-3 py-2">💬 {m.resposta}</p>}
              </div>)}</div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
export default function PaginaPastor() { return <Suspense fallback={<Esqueleto n={2} altura={120} />}><Conteudo /></Suspense>; }

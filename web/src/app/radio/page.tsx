'use client';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Radio as RadioIcon, Users, Moon, Share2, Music2, Clock } from 'lucide-react';
import { useRadio } from '@/hooks/useRadio';
import { useConfig, useToast, useAuth } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { DIAS } from '@/lib/datas';
import * as Motor from '@/lib/radio-motor';
import { Cabecalho, Folha, Botao, Campo, Entrada, AreaTexto, Vazio } from '@/components/ui';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const hhmm = (h: string) => h.slice(0, 5);

export default function PaginaRadio() {
  const r = useRadio();
  const cfg = useConfig();
  const { toast } = useToast();
  const { perfil } = useAuth();
  const [pedido, setPedido] = useState(false);
  const [sonoAberto, setSonoAberto] = useState(false);
  const [dia, setDia] = useState(() => new Date().getDay());
  const rc = cfg.radio || { ativa: false };

  const grade = useMemo(() => (r.dados ? Motor.gradeDoDia(r.dados, dia) : []), [r.dados, dia]);
  const proximo = useMemo(() => (r.dados ? Motor.proximoPrograma(r.dados, Date.now(), { fuso: rc.fuso }) : null), [r.dados, rc.fuso, r.atual.faixa?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rc.ativa) return <div className="anim-entrar"><Cabecalho titulo="Rádio IBNM" /><Vazio icone="📻" titulo="A rádio está fora do ar" texto="Volte em breve — estamos preparando a programação." /></div>;

  const faixa = r.atual.faixa;
  const pct = faixa ? Math.min(100, (r.atual.offset / faixa.duracao) * 100) : 0;
  const compartilhar = async () => { const t = `📻 ${rc.nome || 'Rádio IBNM'}${faixa ? ` — tocando agora: ${faixa.titulo}${faixa.artista ? ' · ' + faixa.artista : ''}` : ''}\nOuça no app: ${location.origin}/radio`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };

  return (
    <div className="anim-entrar radio-pagina">
      <Cabecalho titulo={rc.nome || 'Rádio IBNM'} sub={rc.slogan || 'Louvor e palavra 24 horas'} voltar={false} grande direita={r.ouvintes > 0 ? <span className="chip h-8 px-3"><Users size={14} />{r.ouvintes} ouvindo</span> : undefined} />

      <motion.div layout className="hero radio-player rounded-[28px] p-6 relative overflow-hidden shadow-alta">
        <div className="absolute inset-0 opacity-50" style={{ background: 'radial-gradient(90% 70% at 90% 10%, rgba(127,240,220,.35), transparent 60%)' }} />
        <div className="relative flex flex-col items-center text-center">
          <motion.div animate={r.tocando ? { scale: [1, 1.03, 1] } : { scale: 1 }} transition={{ repeat: Infinity, duration: 2.4 }} className="w-44 h-44 rounded-[32px] grad shadow-alta overflow-hidden flex items-center justify-center">
            {faixa?.capa || rc.capa ? <img src={faixa?.capa || rc.capa} alt="" className="w-full h-full object-cover" /> : <RadioIcon size={64} className="opacity-90" />}
          </motion.div>
          <span className={`chip mt-5 ${r.modoStream ? 'chip-vivo' : 'vidro text-white'}`}>{r.modoStream ? 'AO VIVO' : r.atual.programa ? `No ar: ${r.atual.programa.titulo}` : 'Programação automática'}</span>
          <h2 className="display text-2xl mt-3 line-clamp-2">{r.modoStream ? rc.mensagem || 'Transmissão ao vivo' : faixa?.titulo || 'Carregando programação…'}</h2>
          <p className="text-white/75 mt-1">{r.modoStream ? '' : faixa?.artista || r.atual.programa?.locutor || ''}</p>
          {faixa && !r.modoStream && (
            <div className="w-full mt-4">
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-white/90 rounded-full transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} /></div>
              <div className="flex justify-between text-[11px] text-white/70 mt-1 tabular-nums"><span>{mmss(r.atual.offset)}</span><span>-{mmss(r.atual.restante)}</span></div>
            </div>
          )}
          <div className="flex items-center gap-4 mt-5">
            <button className="btn vidro btn-icone text-white" onClick={() => setSonoAberto(true)} aria-label="Temporizador"><Moon size={18} /></button>
            <button className="radio-player-play w-20 h-20 rounded-full bg-white text-[#0b2a35] flex items-center justify-center shadow-alta active:scale-95 transition" onClick={r.alternar} aria-label={r.tocando ? 'Pausar' : 'Tocar'}>
              {r.carregando && r.iniciada && !r.erro ? <span className="w-8 h-8 border-4 border-[#0b2a35]/30 border-t-[#0b2a35] rounded-full animate-spin" /> : r.tocando ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
            </button>
            <button className="btn vidro btn-icone text-white" onClick={compartilhar} aria-label="Compartilhar"><Share2 size={18} /></button>
          </div>
          {r.erro && <p className="text-xs text-white/80 mt-3">{r.erro}</p>}
          {r.sono && <p className="text-xs text-white/70 mt-2">Desliga em {r.sono} min</p>}
        </div>
      </motion.div>

      <div className="radio-detalhes">
      {!r.modoStream && r.seguinte && (
        <div className="cartao-plano p-4 mt-4 flex items-center gap-3"><Music2 className="text-acento flex-none" size={20} /><div className="min-w-0"><small className="rotulo">A seguir</small><b className="block font-semibold truncate">{r.seguinte.faixa.titulo}</b><small className="suave text-xs">{r.seguinte.faixa.artista}</small></div></div>
      )}

      <Botao variante="suave" bloco className="mt-4" onClick={() => setPedido(true)}>🎵 Pedir uma música</Botao>

      {!r.modoStream && r.dados && r.dados.grade.length > 0 && (
        <section className="mt-7">
          <div className="flex items-end justify-between mb-3"><h3 className="titulo text-[20px]">Programação</h3>{proximo && <small className="suave text-xs flex items-center gap-1"><Clock size={12} />próximo: {proximo.g.titulo} {proximo.dias ? `(${DIAS[(dia + proximo.dias) % 7]})` : ''} {hhmm(proximo.g.hora_ini)}</small>}</div>
          <div className="rolo !pb-3">{DIAS.map((d, i) => <button key={d} onClick={() => setDia(i)} className={`btn btn-xs !rounded-full ${dia === i ? 'btn-prim' : 'btn-sec'}`}>{d.slice(0, 3)}</button>)}</div>
          <div className="cartao overflow-hidden divide-y divide-borda">
            {grade.map((g) => { const noAr = r.atual.programa?.id === g.id; return <div key={g.id} className={`flex items-center gap-3 px-4 py-3 ${noAr ? 'bg-acento-suave' : ''}`}><span className="font-marca font-semibold text-sm tabular-nums w-24 flex-none">{hhmm(g.hora_ini)} – {hhmm(g.hora_fim)}</span><div className="min-w-0 flex-1"><b className="block font-semibold text-[15px] truncate">{g.titulo}</b>{g.locutor && <small className="suave text-xs">com {g.locutor}</small>}</div>{noAr && <span className="chip chip-vivo">no ar</span>}</div>; })}
            {!grade.length && <p className="suave p-4 text-sm">Programação automática o dia todo.</p>}
          </div>
        </section>
      )}

      {!r.modoStream && r.anteriores.length > 0 && (
        <section className="mt-7"><h3 className="titulo text-[20px] mb-3">Tocou há pouco</h3><div className="cartao overflow-hidden divide-y divide-borda">{r.anteriores.map((a, i) => <div key={a.faixa.id + i} className="flex items-center gap-3 px-4 py-3"><div className="w-10 h-10 rounded-lg grad flex items-center justify-center flex-none overflow-hidden">{a.faixa.capa ? <img src={a.faixa.capa} alt="" className="w-full h-full object-cover" /> : <Music2 size={16} />}</div><div className="min-w-0 flex-1"><b className="block text-sm font-semibold truncate">{a.faixa.titulo}</b><small className="suave text-xs truncate block">{a.faixa.artista}</small></div><small className="suave text-xs tabular-nums">{new Date(a.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></div>)}</div></section>
      )}

      </div>

      <Folha aberta={sonoAberto} aoFechar={() => setSonoAberto(false)} titulo="Desligar sozinha em">
        <div className="grid grid-cols-3 gap-2">{[15, 30, 45, 60, 90, 120].map((m) => <button key={m} onClick={() => { r.definirSono(m); setSonoAberto(false); toast(`A rádio desliga em ${m} minutos 🌙`); }} className={`btn btn-sec ${r.sono === m ? '!border-acento text-acento' : ''}`}>{m} min</button>)}</div>
        {r.sono && <button className="btn btn-perigo btn-bloco mt-3" onClick={() => { r.definirSono(null); setSonoAberto(false); }}>Cancelar temporizador</button>}
      </Folha>

      <FolhaPedido aberta={pedido} aoFechar={() => setPedido(false)} nomeInicial={perfil?.nome || ''} />
    </div>
  );
}

function FolhaPedido({ aberta, aoFechar, nomeInicial }: { aberta: boolean; aoFechar: () => void; nomeInicial: string }) {
  const { toast } = useToast();
  const [nome, setNome] = useState(nomeInicial); const [musica, setMusica] = useState(''); const [msg, setMsg] = useState(''); const [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    if (musica.trim().length < 2) { toast('Diga qual música você quer ouvir.', 'erro'); return; }
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_radio_pedidos').insert({ nome: nome || nomeInicial || 'Ouvinte', musica: musica.trim(), mensagem: msg.trim() }); if (error) throw error; toast('Pedido enviado! 🎶'); setMusica(''); setMsg(''); aoFechar(); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Pedir uma música">
      <Campo rotulo="Seu nome"><Entrada value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como quer ser chamado(a)" /></Campo>
      <Campo rotulo="Música"><Entrada value={musica} onChange={(e) => setMusica(e.target.value)} placeholder="Nome da música e quem canta" /></Campo>
      <Campo rotulo="Dedicatória (opcional)"><AreaTexto rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Para quem é essa música?" /></Campo>
      <Botao bloco ocupado={ocupado} onClick={enviar}>Enviar pedido</Botao>
    </Folha>
  );
}

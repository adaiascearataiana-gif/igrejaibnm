'use client';
/* Barra "Ouvir" — lê trechos em voz alta e avisa qual está sendo lido (para destacar o versículo). */
import { useEffect, useState } from 'react';
import { Headphones, Pause, Play, Square, SkipBack, SkipForward, Gauge } from 'lucide-react';
import * as Voz from '@/lib/voz';

export function BotaoOuvir({ trechos, aoMudar, rotulo = 'Ouvir', className = '' }: { trechos: string[]; aoMudar?: (indice: number) => void; rotulo?: string; className?: string }) {
  const [st, setSt] = useState<Voz.Estado>({ tocando: false, pausado: false, indice: -1, total: 0, suportado: true });
  const [vel, setVel] = useState(1);
  useEffect(() => { setVel(Voz.velocidadeAtual()); return Voz.observar((e) => { setSt(e); aoMudar?.(e.indice); }); }, [aoMudar]);
  useEffect(() => () => { Voz.parar(); }, []);
  if (!st.suportado) return null;
  if (!st.tocando) return <button className={`btn btn-sec ${className}`} onClick={() => Voz.ler(trechos)}><Headphones size={18} />{rotulo}</button>;
  const mudarVel = () => { const prox = vel >= 1.5 ? 0.8 : +(vel + 0.1).toFixed(1); setVel(prox); Voz.definirVelocidade(prox); };
  return (
    <div className={`cartao !rounded-full px-2 py-1.5 flex items-center gap-1 shadow-alta ${className}`} role="group" aria-label="Leitura em voz alta">
      <button className="btn btn-fantasma btn-icone !w-9 !h-9" onClick={() => Voz.pular(-1)} aria-label="Anterior"><SkipBack size={16} /></button>
      <button className="btn btn-prim btn-icone !w-10 !h-10 !rounded-full" onClick={() => (st.pausado ? Voz.continuar() : Voz.pausar())} aria-label={st.pausado ? 'Continuar' : 'Pausar'}>{st.pausado ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}</button>
      <button className="btn btn-fantasma btn-icone !w-9 !h-9" onClick={() => Voz.pular(1)} aria-label="Próximo"><SkipForward size={16} /></button>
      <span className="text-xs font-semibold suave tabular-nums px-1 flex-1 text-center">{st.indice + 1}/{st.total}</span>
      <button className="btn btn-fantasma btn-xs !rounded-full" onClick={mudarVel} aria-label="Velocidade"><Gauge size={14} />{vel.toFixed(1)}×</button>
      <button className="btn btn-fantasma btn-icone !w-9 !h-9" onClick={() => Voz.parar()} aria-label="Parar"><Square size={14} /></button>
    </div>
  );
}

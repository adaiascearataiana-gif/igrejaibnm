'use client';
/* Notas do culto: o roteiro da mensagem tem lacunas escritas como [[resposta]];
   o membro preenche durante a pregação e as notas ficam salvas na nuvem. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CloudOff, Eye, EyeOff, Share2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase } from '@/lib/supabase';
import { registrar as registrarJornada } from '@/lib/jornada';
import { Rico } from '@/components/ui';

type Resp = Record<string, string>;
export const temLacunas = (roteiro?: string) => /\[\[[^\]]+\]\]/.test(roteiro || '');

export function NotasCulto({ sermaoId, titulo, roteiro }: { sermaoId: string; titulo: string; roteiro: string }) {
  const { logado, pronto } = useAuth(); const { toast } = useToast();
  const [resp, setResp] = useState<Resp>({}); const [texto, setTexto] = useState('');
  const [revelar, setRevelar] = useState(false); const [salvo, setSalvo] = useState<'ok' | 'salvando' | 'local' | ''>('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chaveLocal = `ibnm3.notas.${sermaoId}`;

  // partes do roteiro: texto e lacunas
  const partes = useMemo(() => {
    const out: { t: 'txt' | 'lac'; v: string; i: number }[] = []; let i = 0; let ult = 0;
    const re = /\[\[([^\]]+)\]\]/g; let m: RegExpExecArray | null;
    while ((m = re.exec(roteiro))) { if (m.index > ult) out.push({ t: 'txt', v: roteiro.slice(ult, m.index), i: -1 }); out.push({ t: 'lac', v: m[1].trim(), i: i++ }); ult = m.index + m[0].length; }
    if (ult < roteiro.length) out.push({ t: 'txt', v: roteiro.slice(ult), i: -1 });
    return out;
  }, [roteiro]);
  const nLac = partes.filter((p) => p.t === 'lac').length;

  useEffect(() => {
    try { const l = JSON.parse(localStorage.getItem(chaveLocal) || 'null'); if (l) { setResp(l.respostas || {}); setTexto(l.texto || ''); } } catch { /* ok */ }
    if (!pronto || !logado) return;
    supabase().from('ibnm_notas_culto').select('respostas,texto').eq('sermao_id', sermaoId).maybeSingle().then(({ data }) => { if (data) { setResp((data.respostas as Resp) || {}); setTexto(data.texto || ''); } });
  }, [sermaoId, pronto, logado, chaveLocal]);

  const persistir = useCallback((r: Resp, t: string) => {
    localStorage.setItem(chaveLocal, JSON.stringify({ respostas: r, texto: t }));
    if (!logado) { setSalvo('local'); return; }
    setSalvo('salvando');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const { error } = await supabase().from('ibnm_notas_culto').upsert({ sermao_id: sermaoId, respostas: r, texto: t, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id,sermao_id' });
      setSalvo(error ? 'local' : 'ok');
      if (!error) registrarJornada('notas', true).catch(() => {});
    }, 900);
  }, [chaveLocal, logado, sermaoId]);

  const mudarResp = (i: number, v: string) => { const r = { ...resp, [i]: v }; setResp(r); persistir(r, texto); };
  const mudarTexto = (v: string) => { setTexto(v); persistir(resp, v); };
  const acertos = partes.filter((p) => p.t === 'lac' && (resp[p.i] || '').trim().toLowerCase() === p.v.toLowerCase()).length;

  const compartilhar = async () => {
    const linhas = partes.map((p) => (p.t === 'txt' ? p.v : `*${resp[p.i] || '____'}*`)).join('').replace(/\n{3,}/g, '\n\n');
    const t = `📝 *Minhas notas — ${titulo}*\n\n${linhas}${texto ? `\n\n✍️ ${texto}` : ''}\n\nApp IBNM`;
    if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); }
  };

  return (
    <div>
      {roteiro ? (
        <div className="cartao p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="rotulo">Roteiro da mensagem{nLac > 0 && ` · ${Object.values(resp).filter((v) => v.trim()).length}/${nLac} preenchidas`}</p>
            {nLac > 0 && <button className="btn btn-fantasma btn-xs" onClick={() => setRevelar((v) => !v)}>{revelar ? <EyeOff size={14} /> : <Eye size={14} />}{revelar ? 'Esconder' : 'Ver respostas'}</button>}
          </div>
          <div className="prosa text-[16px] leading-[1.9]">
            {partes.map((p, k) => p.t === 'txt' ? <Rico key={k} texto={p.v} className="inline-rico" /> : (
              <span key={k} className="inline-flex items-baseline mx-0.5">
                <input value={resp[p.i] || ''} onChange={(e) => mudarResp(p.i, e.target.value)} placeholder={revelar ? p.v : '________'} aria-label={`Lacuna ${p.i + 1}`}
                  className={`lacuna ${(resp[p.i] || '').trim().toLowerCase() === p.v.toLowerCase() ? 'lacuna-ok' : ''}`} style={{ width: `${Math.max(6, p.v.length + 2)}ch` }} />
              </span>
            ))}
          </div>
          {nLac > 0 && acertos === nLac && <p className="text-acento text-sm font-semibold mt-2 flex items-center gap-1"><Check size={16} />Você completou todas as lacunas!</p>}
        </div>
      ) : null}
      <p className="rotulo mt-4 mb-2">Minhas anotações</p>
      <textarea className="entrada" rows={6} placeholder="Escreva o que Deus falou com você…" value={texto} onChange={(e) => mudarTexto(e.target.value)} />
      <div className="flex items-center justify-between mt-2">
        <small className="suave text-xs flex items-center gap-1">
          {salvo === 'ok' && <><Check size={12} className="text-acento" />Salvo na nuvem</>}
          {salvo === 'salvando' && 'Salvando…'}
          {salvo === 'local' && <><CloudOff size={12} />{logado ? 'Salvo só neste aparelho (sem internet)' : 'Salvo só neste aparelho — entre para guardar na nuvem'}</>}
        </small>
        <button className="btn btn-sec btn-xs" onClick={compartilhar}><Share2 size={14} />Enviar notas</button>
      </div>
    </div>
  );
}

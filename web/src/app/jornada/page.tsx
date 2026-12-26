'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, BookOpen, Sun, GraduationCap, Share2 } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase } from '@/lib/supabase';
import { DIAS_CURTOS, hojeISO } from '@/lib/datas';
import { carregar, sequencia, totais, ultimosDias, CONQUISTAS, conferirConquistas, progressoConquista, type Atividade } from '@/lib/jornada';
import { Cabecalho, Esqueleto, Secao } from '@/components/ui';

export default function PaginaJornada() {
  const { logado, pronto, perfil } = useAuth(); const { toast } = useToast();
  const [ativ, setAtiv] = useState<Atividade[] | null>(null);
  const [ganhas, setGanhas] = useState<string[]>([]);
  const [extras, setExtras] = useState<{ cursos: number; notas: number }>({ cursos: 0, notas: 0 });

  useEffect(() => {
    if (!pronto) return;
    (async () => {
      const { atividades, conquistas } = await carregar(logado);
      let ex = { cursos: 0, notas: 0 };
      if (logado) {
        const [{ count: c }, { count: n }] = await Promise.all([
          supabase().from('ibnm_certificados').select('id', { count: 'exact', head: true }).eq('user_id', perfil?.id || ''),
          supabase().from('ibnm_notas_culto').select('id', { count: 'exact', head: true }),
        ]);
        ex = { cursos: c || 0, notas: n || 0 };
      }
      setExtras(ex); setAtiv(atividades);
      const novas = await conferirConquistas(atividades, conquistas, logado, ex);
      setGanhas([...conquistas, ...novas.map((x) => x.chave)]);
      if (novas.length) toast(`${novas[0].icone} Nova conquista: ${novas[0].nome}!`);
    })();
  }, [pronto, logado, perfil?.id, toast]);

  if (!ativ) return <div><Cabecalho titulo="Minha jornada" /><Esqueleto n={3} altura={120} /></div>;
  const seq = sequencia(ativ); const t = totais(ativ); const semana = ultimosDias(ativ, 7);
  const max = Math.max(1, ...semana.map((d) => d.qtd));
  const compartilhar = async () => {
    const txt = `🔥 Estou há ${seq.dias} dia${seq.dias === 1 ? '' : 's'} seguidos na Palavra com o app da IBNM!\n📖 ${t.biblia || 0} capítulos · 🌅 ${t.devocional || 0} devocionais\n\nVem comigo: https://ibnm.vercel.app`;
    if (navigator.share) { try { await navigator.share({ text: txt }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(txt); toast('Copiado!'); }
  };

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Minha jornada" sub="Um passo por dia com a Palavra" />
      <section className="hero relative overflow-hidden rounded-[28px] p-6 shadow-alta">
        <div className="absolute inset-0 opacity-60 pointer-events-none" style={{ background: 'radial-gradient(90% 70% at 90% 0%, rgba(255,170,60,.35), transparent 60%)' }} />
        <div className="relative flex items-center gap-4">
          <div className="w-20 h-20 rounded-full vidro grid place-items-center"><Flame size={40} className={seq.dias > 0 ? 'text-[#ffb347]' : 'text-white/50'} fill={seq.dias > 0 ? '#ffb347' : 'none'} /></div>
          <div>
            <p className="rotulo !text-[#7ff0dc]">Sequência atual</p>
            <p className="display text-[44px] leading-none text-white">{seq.dias} <span className="text-[20px] opacity-80">dia{seq.dias === 1 ? '' : 's'}</span></p>
            <p className="text-white/80 text-sm mt-1">{seq.hojeFeito ? 'Hoje já está garantido ✅' : seq.dias > 0 ? 'Leia hoje para não perder a sequência' : 'Leia um capítulo ou devocional para começar'}</p>
          </div>
        </div>
        <div className="relative mt-5 flex items-end gap-2 h-20">
          {semana.map((d) => { const dow = new Date(d.dia + 'T12:00:00').getDay(); const hoje = d.dia === hojeISO(); return (
            <div key={d.dia} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full rounded-t-lg bg-white/25" style={{ height: `${Math.max(6, (d.qtd / max) * 56)}px`, background: d.qtd ? '#7ff0dc' : 'rgba(255,255,255,.18)' }} />
              <span className={`text-[10px] font-marca font-semibold ${hoje ? 'text-[#7ff0dc]' : 'text-white/60'}`}>{DIAS_CURTOS[dow]}</span>
            </div>); })}
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2 mt-4">
        <Link href="/biblia" className="cartao p-3 text-center"><BookOpen size={18} className="mx-auto text-acento" /><b className="display text-2xl block mt-1">{t.biblia || 0}</b><small className="suave text-[11px]">capítulos</small></Link>
        <Link href="/devocional" className="cartao p-3 text-center"><Sun size={18} className="mx-auto text-acento" /><b className="display text-2xl block mt-1">{t.devocional || 0}</b><small className="suave text-[11px]">devocionais</small></Link>
        <Link href="/cursos" className="cartao p-3 text-center"><GraduationCap size={18} className="mx-auto text-acento" /><b className="display text-2xl block mt-1">{extras.cursos}</b><small className="suave text-[11px]">cursos</small></Link>
      </div>
      {!logado && <p className="cartao-plano p-3 mt-3 text-sm suave">Sua jornada está salva só neste aparelho. <Link href="/entrar?voltar=/jornada" className="text-acento font-semibold">Entre</Link> para guardar na nuvem e ganhar conquistas.</p>}

      <Secao titulo="Conquistas">
        <div className="grid grid-cols-2 gap-2">
          {CONQUISTAS.map((c) => { const tem = ganhas.includes(c.chave); const p = progressoConquista(c, ativ, extras); return (
            <div key={c.chave} className={`cartao-plano p-3 ${tem ? '' : 'opacity-80'}`}>
              <div className="flex items-center gap-2"><span className={`text-2xl ${tem ? '' : 'grayscale opacity-50'}`}>{c.icone}</span><div className="min-w-0"><b className="font-semibold text-sm block truncate">{c.nome}</b><small className="suave text-[11px]">{c.desc}</small></div></div>
              {!tem && <div className="h-1.5 rounded-full bg-borda mt-2 overflow-hidden"><div className="h-full bg-acento" style={{ width: `${Math.round(p * 100)}%` }} /></div>}
              {tem && <small className="text-acento text-[11px] font-semibold block mt-1">Conquistada ✓</small>}
            </div>); })}
        </div>
      </Secao>
      <button className="btn btn-prim btn-bloco mt-6" onClick={compartilhar}><Share2 size={18} />Compartilhar minha sequência</button>
    </div>
  );
}

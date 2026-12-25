'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, Share2 } from 'lucide-react';
import { livro as carregarLivro, nomeLivro, versiculoDoDia } from '@/lib/biblia';
import { Cabecalho, Botao } from '@/components/ui';
import { useToast, useConfig } from '@/hooks/useApp';

const FUNDOS = [
  { n: 'Lagoa', g: ['#018f7f', '#005d98'] }, { n: 'Entardecer', g: ['#f97316', '#7c2d12'] }, { n: 'Noite', g: ['#0b1620', '#1e3a5f'] },
  { n: 'Lavanda', g: ['#7c3aed', '#db2777'] }, { n: 'Papel', g: ['#f4ecdd', '#e7d9bd'], escuroTexto: true },
];

function Conteudo() {
  const sp = useSearchParams();
  const { toast } = useToast();
  const cfg = useConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [texto, setTexto] = useState(''); const [ref, setRef] = useState('');
  const [fundo, setFundo] = useState(0);

  useEffect(() => {
    (async () => {
      const ab = sp.get('ab'), cap = Number(sp.get('cap')), v = Number(sp.get('v'));
      if (ab && cap && v) { const caps = await carregarLivro(ab); setTexto(caps[cap - 1]?.[v - 1] || ''); setRef(`${await nomeLivro(ab)} ${cap}:${v}`); }
      else { const d = await versiculoDoDia(); setTexto(d.texto); setRef(d.ref); }
    })();
  }, [sp]);

  useEffect(() => {
    const c = canvas.current; if (!c || !texto) return;
    const ctx = c.getContext('2d')!; const W = 1080, H = 1350; c.width = W; c.height = H;
    const f = FUNDOS[fundo]; const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, f.g[0]); g.addColorStop(1, f.g[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = f.escuroTexto ? '#2b2418' : '#ffffff';
    ctx.textAlign = 'center';
    const palavras = texto.split(' '); const linhas: string[] = []; let atual = '';
    const tam = texto.length > 220 ? 44 : texto.length > 140 ? 52 : 62;
    ctx.font = `500 ${tam}px Fraunces, Georgia, serif`;
    for (const p of palavras) { const t = atual ? atual + ' ' + p : p; if (ctx.measureText(t).width > W - 200) { linhas.push(atual); atual = p; } else atual = t; }
    if (atual) linhas.push(atual);
    const alt = tam * 1.35; let y = H / 2 - (linhas.length * alt) / 2;
    ctx.globalAlpha = 0.9; ctx.font = `500 ${tam}px Fraunces, Georgia, serif`;
    linhas.forEach((l, i) => ctx.fillText((i === 0 ? '“' : '') + l + (i === linhas.length - 1 ? '”' : ''), W / 2, y + i * alt));
    y += linhas.length * alt + 30;
    ctx.globalAlpha = 1; ctx.font = `700 34px Montserrat, Inter, sans-serif`; ctx.fillText(ref.toUpperCase(), W / 2, y);
    ctx.globalAlpha = 0.7; ctx.font = `600 28px Inter, sans-serif`; ctx.fillText((cfg.sigla || 'IBNM') + ' · ' + (cfg.nome || ''), W / 2, H - 90);
  }, [texto, ref, fundo, cfg]);

  const blob = () => new Promise<Blob | null>((r) => canvas.current?.toBlob(r, 'image/png'));
  const baixar = async () => { const b = await blob(); if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `versiculo-${ref.replace(/\W+/g, '-')}.png`; a.click(); };
  const compartilhar = async () => {
    const b = await blob(); if (!b) return;
    const file = new File([b], 'versiculo.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${ref} · App IBNM` }); } catch { /* ok */ } } else { await baixar(); toast('Imagem salva! Agora é só enviar.'); }
  };

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Imagem do versículo" sub="Para compartilhar nas redes e no WhatsApp" />
      <canvas ref={canvas} className="w-full rounded-[22px] shadow-alta" style={{ aspectRatio: '4/5' }} />
      <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
        {FUNDOS.map((f, i) => <button key={f.n} onClick={() => setFundo(i)} className={`flex-none w-12 h-12 rounded-full ring-2 ${fundo === i ? 'ring-acento' : 'ring-borda'}`} style={{ background: `linear-gradient(135deg, ${f.g[0]}, ${f.g[1]})` }} aria-label={f.n} />)}
      </div>
      <div className="flex gap-2 mt-4">
        <Botao variante="sec" className="flex-1" onClick={baixar}><Download size={18} />Salvar</Botao>
        <Botao className="flex-1" onClick={compartilhar}><Share2 size={18} />Compartilhar</Botao>
      </div>
    </div>
  );
}

export default function PaginaImagem() { return <Suspense fallback={<div className="esqueleto h-80 mt-6" />}><Conteudo /></Suspense>; }

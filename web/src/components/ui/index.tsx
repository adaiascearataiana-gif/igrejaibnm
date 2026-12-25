'use client';
/* Componentes básicos de interface */
import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import clsx from 'clsx';
import { ChevronRight, Loader2, X, ChevronLeft } from 'lucide-react';

/* ---------- texto com marcação simples (**negrito**, _itálico_, listas, links) ---------- */
export function Rico({ texto, className }: { texto?: string | null; className?: string }) {
  if (!texto) return null;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let t = esc(texto)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*(?!\s)(.+?)(?<!\s)\*(?=[\s).,;:!?]|$)/g, '$1<b>$2</b>')
    .replace(/(^|[\s(])_(.+?)_(?=[\s).,;!?]|$)/g, '$1<i>$2</i>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const linhas = t.split(/\r?\n/); let out = '', lista = false;
  for (const l of linhas) {
    const li = /^\s*[-•]\s+(.*)$/.exec(l);
    if (li) { if (!lista) { out += '<ul>'; lista = true; } out += `<li>${li[1]}</li>`; continue; }
    if (lista) { out += '</ul>'; lista = false; }
    const h = /^\s*#{1,3}\s+(.*)$/.exec(l); if (h) { out += `<h4>${h[1]}</h4>`; continue; }
    const q = /^\s*&gt;\s+(.*)$/.exec(l); if (q) { out += `<blockquote>${q[1]}</blockquote>`; continue; }
    out += l.trim() === '' ? '' : `<p>${l}</p>`;
  }
  if (lista) out += '</ul>';
  t = out;
  return <div className={clsx('prosa', className)} dangerouslySetInnerHTML={{ __html: t }} />;
}

/* ---------- botão ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'prim' | 'sec' | 'acento' | 'fantasma' | 'suave' | 'perigo'; tamanho?: 'md' | 'sm' | 'xs'; ocupado?: boolean; bloco?: boolean; href?: string };
export function Botao({ variante = 'prim', tamanho = 'md', ocupado, bloco, className, children, href, ...rest }: BtnProps) {
  const cls = clsx('btn', `btn-${variante}`, tamanho !== 'md' && `btn-${tamanho}`, bloco && 'btn-bloco', className);
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button className={cls} disabled={ocupado || rest.disabled} {...rest}>{ocupado && <Loader2 size={18} className="animate-spin" />}{children}</button>;
}

/* ---------- campos ---------- */
export function Campo({ rotulo, children, dica }: { rotulo: string; children: ReactNode; dica?: string }) {
  return <label className="campo"><span>{rotulo}</span>{children}{dica && <small className="suave block mt-1 text-xs">{dica}</small>}</label>;
}
export const Entrada = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx('entrada', p.className)} />;
export const AreaTexto = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={clsx('entrada', p.className)} />;
export const Selecao = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={clsx('entrada', p.className)} />;
export function Interruptor({ rotulo, dica, ...p }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; dica?: string }) {
  return (
    <label className="interruptor">
      <span><b className="block text-[15px] font-semibold">{rotulo}</b>{dica && <small className="suave text-xs">{dica}</small>}</span>
      <input type="checkbox" {...p} />
    </label>
  );
}

/* ---------- título de seção ---------- */
export function Secao({ titulo, acao, href, children, className }: { titulo: string; acao?: string; href?: string; children: ReactNode; className?: string }) {
  return (
    <section className={clsx('mt-7', className)}>
      <div className="flex items-end justify-between mb-3">
        <h2 className="titulo text-[22px]">{titulo}</h2>
        {href && <Link href={href} className="flex items-center gap-0.5 text-sm font-semibold text-acento">{acao || 'Ver tudo'}<ChevronRight size={16} /></Link>}
      </div>
      {children}
    </section>
  );
}

/* ---------- vazio / erro / esqueleto ---------- */
export function Vazio({ icone, titulo, texto, acao }: { icone?: ReactNode; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="cartao-plano text-center px-6 py-10">
      {icone && <div className="text-4xl mb-3">{icone}</div>}
      <p className="font-semibold">{titulo}</p>
      {texto && <p className="suave text-sm mt-1">{texto}</p>}
      {acao && <div className="mt-4 flex justify-center">{acao}</div>}
    </div>
  );
}
export function Esqueleto({ n = 3, altura = 88, className }: { n?: number; altura?: number; className?: string }) {
  return <div className={clsx('space-y-3', className)}>{Array.from({ length: n }).map((_, i) => <div key={i} className="esqueleto" style={{ height: altura }} />)}</div>;
}

/* ---------- folha inferior ---------- */
export function Folha({ aberta, aoFechar, titulo, children }: { aberta: boolean; aoFechar: () => void; titulo?: string; children: ReactNode }) {
  useEffect(() => {
    if (!aberta) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [aberta, aoFechar]);
  return (
    <AnimatePresence>
      {aberta && (
        <motion.div className="folha-fundo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar}>
          <motion.div className="folha" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
            <div className="folha-alca" />
            {(titulo || true) && (
              <div className="flex items-center justify-between mb-3">
                <h3 className="titulo text-xl">{titulo}</h3>
                <button className="btn btn-fantasma btn-icone -mr-2" onClick={aoFechar} aria-label="Fechar"><X size={20} /></button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- avatar ---------- */
export function Avatar({ nome, foto, tamanho = 40, className }: { nome?: string; foto?: string; tamanho?: number; className?: string }) {
  const ini = (nome || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return (
    <div className={clsx('grad rounded-full flex items-center justify-center overflow-hidden font-bold flex-none', className)} style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.38 }}>
      {foto ? <img src={foto} alt={nome || ''} className="w-full h-full object-cover" /> : ini}
    </div>
  );
}

/* ---------- item de lista com seta ---------- */
export function ItemLista({ icone, titulo, sub, href, onClick, direita, perigo }: { icone?: ReactNode; titulo: string; sub?: string; href?: string; onClick?: () => void; direita?: ReactNode; perigo?: boolean }) {
  const corpo = (
    <>
      {icone && <span className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-none text-lg', perigo ? 'bg-perigo/10 text-perigo' : 'bg-acento-suave text-acento')}>{icone}</span>}
      <span className="flex-1 min-w-0 text-left"><b className={clsx('block font-semibold text-[15px] truncate', perigo && 'text-perigo')}>{titulo}</b>{sub && <small className="suave block text-[13px] truncate">{sub}</small>}</span>
      {direita ?? <ChevronRight size={18} className="text-fraco flex-none" />}
    </>
  );
  const cls = 'flex items-center gap-3 w-full px-4 py-3 active:bg-fundo-2 transition-colors';
  return href ? <Link href={href} className={cls}>{corpo}</Link> : <button type="button" className={cls} onClick={onClick}>{corpo}</button>;
}

/* ---------- barra de progresso ---------- */
export function Progresso({ valor, className }: { valor: number; className?: string }) {
  return <div className={clsx('h-2.5 rounded-full bg-fundo-2 overflow-hidden', className)}><motion.div className="h-full grad rounded-full" initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, valor))}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} /></div>;
}

/* ---------- cabeçalho de página interna ---------- */
export function Cabecalho({ titulo, sub, voltar = true, direita, grande }: { titulo: string; sub?: string; voltar?: boolean; direita?: ReactNode; grande?: boolean }) {
  return (
    <div className={clsx('flex items-end justify-between gap-3', grande ? 'mb-5' : 'mb-4')}>
      <div className="min-w-0">
        {voltar && <BotaoVoltar />}
        <h1 className={clsx('display font-semibold', grande ? 'text-[34px]' : 'text-[28px]')}>{titulo}</h1>
        {sub && <p className="suave text-sm mt-0.5">{sub}</p>}
      </div>
      {direita}
    </div>
  );
}
export function BotaoVoltar() {
  return <button type="button" onClick={() => (history.length > 1 ? history.back() : (location.href = '/'))} className="suave text-sm font-semibold mb-1 flex items-center gap-0.5 -ml-1"><ChevronLeft size={18} />Voltar</button>;
}

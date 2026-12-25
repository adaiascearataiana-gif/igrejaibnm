'use client';
import { useRef, useState } from 'react';
import { Upload as IcUpload, X } from 'lucide-react';
import { supabase, mensagemErro } from '@/lib/supabase';
import { useToast } from '@/hooks/useApp';

export async function enviarArquivo(arquivo: File, bucket: string, pasta: string, opts: { maxLado?: number } = {}) {
  let blob: Blob = arquivo; let ext = (arquivo.name.split('.').pop() || 'bin').toLowerCase();
  if (arquivo.type.startsWith('image/') && opts.maxLado) { blob = await reduzirImagem(arquivo, opts.maxLado); ext = 'jpg'; }
  const nome = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase().storage.from(bucket).upload(nome, blob, { upsert: true, contentType: blob.type || arquivo.type });
  if (error) throw error;
  const { data } = supabase().storage.from(bucket).getPublicUrl(nome);
  return { url: data.publicUrl, caminho: nome };
}
export function reduzirImagem(arquivo: File, maxLado: number): Promise<Blob> {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(arquivo);
    img.onload = () => { const esc = Math.min(1, maxLado / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); c.toBlob((b) => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('Falha ao processar imagem')); }, 'image/jpeg', 0.86); };
    img.onerror = () => rej(new Error('Imagem inválida')); img.src = url;
  });
}
export function medirDuracao(src: string): Promise<number> {
  return new Promise((res) => { const a = new Audio(); const t = setTimeout(() => res(0), 20000); a.preload = 'metadata'; a.onloadedmetadata = () => { clearTimeout(t); res(isFinite(a.duration) ? Math.round(a.duration * 100) / 100 : 0); }; a.onerror = () => { clearTimeout(t); res(0); }; a.src = src; });
}

type Props = { valor: string; aoMudar: (url: string, extra?: { caminho: string; duracao?: number }) => void; bucket?: string; pasta: string; aceitar?: string; tipo?: 'imagem' | 'audio' | 'arquivo'; maxLado?: number };
export function Upload({ valor, aoMudar, bucket = 'igreja-publico', pasta, aceitar, tipo = 'imagem', maxLado = 1600 }: Props) {
  const ref = useRef<HTMLInputElement>(null); const [ocupado, setOcupado] = useState(false); const { toast } = useToast();
  const escolher = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return; setOcupado(true);
    try { const r = await enviarArquivo(f, bucket, pasta, { maxLado: tipo === 'imagem' ? maxLado : undefined }); const duracao = tipo === 'audio' ? await medirDuracao(r.url) : undefined; aoMudar(r.url, { caminho: r.caminho, duracao }); }
    catch (err) { toast(mensagemErro(err), 'erro'); } finally { setOcupado(false); if (ref.current) ref.current.value = ''; }
  };
  return (
    <div className="flex items-center gap-3">
      {valor && tipo === 'imagem' && <img src={valor} alt="" className="w-16 h-16 rounded-xl object-cover" />}
      {valor && tipo === 'audio' && <audio src={valor} controls className="h-9 max-w-[200px]" />}
      {valor && tipo === 'arquivo' && <a href={valor} target="_blank" rel="noopener" className="text-sm underline truncate max-w-[180px]">arquivo</a>}
      <input ref={ref} type="file" className="hidden" accept={aceitar || (tipo === 'imagem' ? 'image/*' : tipo === 'audio' ? 'audio/*' : undefined)} onChange={escolher} />
      <button type="button" className="btn btn-sec btn-sm" disabled={ocupado} onClick={() => ref.current?.click()}><IcUpload size={16} />{ocupado ? 'Enviando…' : valor ? 'Trocar' : 'Enviar'}</button>
      {valor && <button type="button" className="btn btn-icone btn-fantasma" onClick={() => aoMudar('')} aria-label="Remover"><X size={16} /></button>}
    </div>
  );
}

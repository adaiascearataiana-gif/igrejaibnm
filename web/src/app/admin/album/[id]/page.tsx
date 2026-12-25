'use client';
import { useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2, Star } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Esqueleto, Botao } from '@/components/ui';
import { enviarArquivo } from '@/components/admin/Upload';

type F = { id: string; url: string; legenda: string; ordem: number };
export default function PaginaAlbum() {
  const { id } = useParams<{ id: string }>(); const { toast } = useToast(); const ref = useRef<HTMLInputElement>(null); const [prog, setProg] = useState<string | null>(null);
  const { dados, carregando, recarregar } = useDados(`adm.album.${id}`, async () => { const sb = supabase(); const [a, f] = await Promise.all([sb.from('ibnm_albuns').select('*').eq('id', id).maybeSingle(), sb.from('ibnm_fotos').select('*').eq('album_id', id).order('ordem')]); return { album: a.data, fotos: (f.data || []) as F[] }; });
  const enviar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files || []); if (!arquivos.length) return; let ordem = dados?.fotos.length || 0; let ok = 0;
    for (let i = 0; i < arquivos.length; i++) {
      setProg(`${i + 1}/${arquivos.length}`);
      try { const r = await enviarArquivo(arquivos[i], 'igreja-publico', `albuns/${id}`, { maxLado: 1800 }); const { error } = await supabase().from('ibnm_fotos').insert({ album_id: id, url: r.url, ordem: ++ordem }); if (error) throw error; ok++; } catch (err) { toast(mensagemErro(err), 'erro'); }
    }
    setProg(null); if (ref.current) ref.current.value = ''; toast(`${ok} foto(s) enviada(s).`);
    if (dados?.album && !dados.album.capa && ok) { const { data } = await supabase().from('ibnm_fotos').select('url').eq('album_id', id).order('ordem').limit(1).maybeSingle(); if (data) await supabase().from('ibnm_albuns').update({ capa: data.url }).eq('id', id); }
    recarregar();
  };
  const apagar = async (f: F) => { if (!confirm('Excluir esta foto?')) return; const { error } = await supabase().from('ibnm_fotos').delete().eq('id', f.id); if (error) toast(mensagemErro(error), 'erro'); else recarregar(); };
  const capa = async (f: F) => { const { error } = await supabase().from('ibnm_albuns').update({ capa: f.url }).eq('id', id); if (error) toast(mensagemErro(error), 'erro'); else { toast('Capa definida.'); recarregar(); } };
  const legenda = async (f: F) => { const l = prompt('Legenda', f.legenda || ''); if (l === null) return; await supabase().from('ibnm_fotos').update({ legenda: l }).eq('id', f.id); recarregar(); };
  if (carregando && !dados) return <Esqueleto n={2} altura={120} />;
  if (!dados?.album) return <p className="suave">Álbum não encontrado.</p>;
  return (
    <div>
      <Cabecalho titulo={`🖼️ ${dados.album.titulo}`} sub={`${dados.fotos.length} fotos`} voltar={false} direita={<Botao tamanho="sm" ocupado={!!prog} onClick={() => ref.current?.click()}><Plus size={16} />{prog ? `Enviando ${prog}` : 'Fotos'}</Botao>} />
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={enviar} />
      {!dados.fotos.length ? <p className="suave text-sm text-center py-10">Nenhuma foto. Toque em "Fotos" para enviar várias de uma vez.</p> : (
        <div className="grid grid-cols-3 gap-1.5">{dados.fotos.map((f) => <div key={f.id} className="relative aspect-square rounded-xl overflow-hidden group"><img src={f.url} alt="" className="w-full h-full object-cover" onClick={() => legenda(f)} />{dados.album.capa === f.url && <span className="absolute top-1 left-1 chip text-[10px] py-0.5"><Star size={10} />capa</span>}<div className="absolute bottom-1 right-1 flex gap-1"><button className="w-7 h-7 rounded-full bg-black/60 text-white grid place-items-center" onClick={() => capa(f)} aria-label="Definir capa"><Star size={13} /></button><button className="w-7 h-7 rounded-full bg-black/60 text-white grid place-items-center" onClick={() => apagar(f)} aria-label="Excluir"><Trash2 size={13} /></button></div></div>)}</div>
      )}
    </div>
  );
}

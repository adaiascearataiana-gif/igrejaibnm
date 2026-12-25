'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { QrCode, Check } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import { Cabecalho, Entrada, Botao, Esqueleto } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

type Pres = { id: string; codigo: string; criado_em: string; ibnm_checkin_codigos?: { titulo: string; data: string } | null };
function Conteudo() {
  const { perfil } = useAuth(); const { toast } = useToast(); const sp = useSearchParams();
  const [codigo, setCodigo] = useState(sp.get('c')?.toUpperCase() || ''); const [ocupado, setOcupado] = useState(false); const [ok, setOk] = useState<string | null>(null);
  const { dados, carregando, recarregar } = useDados<Pres[]>('presencas', async () => { const { data, error } = await supabase().from('ibnm_presencas').select('id,codigo,criado_em,ibnm_checkin_codigos(titulo,data)').eq('user_id', perfil!.id).order('criado_em', { ascending: false }).limit(30); if (error) throw error; return data as unknown as Pres[]; });
  const marcar = async (c = codigo) => {
    const cod = c.trim().toUpperCase(); if (cod.length < 3) return toast('Digite o código mostrado no telão.', 'erro');
    setOcupado(true);
    try { const { data, error } = await supabase().rpc('ibnm_fazer_checkin', { p_codigo: cod }); if (error) throw error; const r = data as { ok: boolean; erro?: string; titulo?: string }; if (!r.ok) throw new Error(r.erro); setOk(r.titulo || 'Presença registrada'); setCodigo(''); recarregar(); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  useEffect(() => { const c = sp.get('c'); if (c && perfil) marcar(c); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [perfil]);
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Check-in" sub="Marque sua presença no culto ou evento" />
      {ok ? <div className="cartao p-8 text-center"><div className="w-16 h-16 rounded-full bg-acento text-white grid place-items-center mx-auto"><Check size={32} /></div><b className="display text-2xl block mt-4">Presença confirmada!</b><p className="suave mt-1">{ok}</p><Botao variante="sec" className="mt-5" onClick={() => setOk(null)}>Fechar</Botao></div> : (
        <div className="cartao p-5"><div className="flex items-center gap-3"><span className="w-12 h-12 rounded-2xl grad grid place-items-center"><QrCode size={22} /></span><p className="text-sm suave">Digite o código exibido no telão ou aponte a câmera para o QR da entrada.</p></div>
          <Entrada className="mt-4 text-center text-2xl font-marca tracking-[0.3em] uppercase" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={8} autoCapitalize="characters" />
          <Botao bloco className="mt-3" ocupado={ocupado} onClick={() => marcar()}>Marcar presença</Botao></div>
      )}
      <p className="rotulo mt-6 mb-2 pl-1">Minhas presenças</p>
      {carregando && !dados ? <Esqueleto n={3} altura={56} /> : !dados?.length ? <p className="suave text-sm pl-1">Nenhuma presença registrada ainda.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{dados.map((p) => <div key={p.id} className="px-4 py-3 flex items-center gap-3"><Check size={16} className="text-acento" /><div className="flex-1 min-w-0"><b className="font-semibold block truncate">{p.ibnm_checkin_codigos?.titulo || p.codigo}</b><small className="suave text-xs">{dataLonga(p.ibnm_checkin_codigos?.data || p.criado_em.slice(0, 10))}</small></div></div>)}</div>}
    </div>
  );
}
export default function PaginaCheckin() { return <RequerLogin titulo="Check-in"><Suspense fallback={<Esqueleto n={2} />}><Conteudo /></Suspense></RequerLogin>; }

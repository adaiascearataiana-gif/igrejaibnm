'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { horaCurta } from '@/lib/datas';
import { Cabecalho, Esqueleto } from '@/components/ui';

export default function PaginaPresencas() {
  const { codigo } = useParams<{ codigo: string }>(); const [qr, setQr] = useState('');
  const { dados, carregando } = useDados(`adm.presencas.${codigo}`, async () => { const sb = supabase(); const [c, p] = await Promise.all([sb.from('ibnm_checkin_codigos').select('*').eq('codigo', codigo).maybeSingle(), sb.from('ibnm_presencas').select('id,nome,criado_em').eq('codigo', codigo).order('criado_em', { ascending: false })]); return { cod: c.data, lista: p.data || [] }; }, [], );
  useEffect(() => { QRCode.toDataURL(`${location.origin}/checkin?c=${codigo}`, { margin: 1, width: 360 }).then(setQr); }, [codigo]);
  if (carregando && !dados) return <Esqueleto n={3} />;
  if (!dados?.cod) return <p className="suave">Código não encontrado.</p>;
  return (
    <div>
      <Cabecalho titulo={dados.cod.titulo} sub={`${dados.lista.length} presenças`} voltar={false} direita={<button className="btn btn-sec btn-sm" onClick={() => print()}>Projetar</button>} />
      <div className="cartao p-6 text-center">{qr && <img src={qr} alt="QR" className="mx-auto w-56 h-56" />}<p className="display text-5xl tracking-[0.2em] mt-4">{codigo}</p><p className="suave text-sm mt-2">Abra o app → Mais → Check-in e digite o código, ou aponte a câmera para o QR.</p></div>
      <p className="rotulo mt-6 mb-2 pl-1">Quem marcou presença</p>
      {!dados.lista.length ? <p className="suave text-sm pl-1">Ninguém ainda.</p> : <div className="cartao overflow-hidden divide-y divide-borda">{dados.lista.map((p) => <div key={p.id} className="px-4 py-2.5 flex justify-between text-sm"><b className="font-semibold">{p.nome || '(sem nome)'}</b><small className="suave">{horaCurta(p.criado_em.slice(11, 16))}</small></div>)}</div>}
    </div>
  );
}

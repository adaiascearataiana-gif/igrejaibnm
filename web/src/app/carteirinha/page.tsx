'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import { useAuth, useConfig } from '@/hooks/useApp';
import { dataLonga } from '@/lib/datas';
import { Cabecalho, Avatar } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';

function Conteudo() {
  const { perfil } = useAuth(); const cfg = useConfig(); const [qr, setQr] = useState('');
  useEffect(() => { if (perfil) QRCode.toDataURL(`ibnm:${perfil.id}`, { margin: 0, width: 240, color: { dark: '#ffffff', light: '#00000000' } }).then(setQr); }, [perfil]);
  if (!perfil) return null;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Carteirinha" sub="Sua identificação de membro" direita={<button className="btn btn-sec btn-sm" onClick={() => print()}><Printer size={16} />Imprimir</button>} />
      <div className="grad rounded-[28px] p-6 relative overflow-hidden shadow-alta" style={{ aspectRatio: '1.586' }}>
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" /><div className="absolute -right-4 bottom-4 w-24 h-24 rounded-full bg-white/10" />
        <div className="relative h-full flex flex-col justify-between">
          <div className="flex items-center justify-between"><div><p className="font-marca font-bold tracking-widest text-sm">{cfg.sigla || 'IBNM'}</p><p className="text-white/80 text-[11px]">{cfg.nome}</p></div><img src="/icons/logo-claro.png" alt="" className="w-10 h-10 object-contain" /></div>
          <div className="flex items-end gap-4">
            <Avatar nome={perfil.nome} foto={perfil.foto_url} tamanho={64} className="ring-2 ring-white/60" />
            <div className="flex-1 min-w-0"><p className="display text-xl truncate">{perfil.nome}</p><p className="text-white/80 text-xs">{perfil.situacao || 'Membro'}{perfil.ministerio && ` · ${perfil.ministerio}`}</p>{perfil.membro_desde && <p className="text-white/70 text-[11px]">Membro desde {dataLonga(perfil.membro_desde).split(', ')[1]}</p>}{perfil.matricula && <p className="text-white/70 text-[11px]">nº {perfil.matricula}</p>}</div>
            {qr && <img src={qr} alt="QR" className="w-16 h-16" />}
          </div>
        </div>
      </div>
      <p className="suave text-xs text-center mt-4">Apresente esta carteirinha na secretaria ou nos eventos da igreja. O QR identifica você no check-in.</p>
    </div>
  );
}
export default function PaginaCarteirinha() { return <RequerLogin titulo="Carteirinha"><Conteudo /></RequerLogin>; }

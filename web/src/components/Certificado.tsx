'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Curso } from '@/lib/tipos';

export function Certificado({ nome, curso, numero, data, igreja, pastor, url }: { nome: string; curso: Curso; numero: number; data: string; igreja: string; pastor?: string; url: string }) {
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(url, { margin: 0, width: 120 }).then(setQr); }, [url]);
  return (
    <div className="certificado bg-white text-[#0b1620] rounded-[22px] p-6 sm:p-10 shadow-alta relative overflow-hidden" style={{ border: '10px double #018f7f' }}>
      <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #018f7f, transparent 70%)' }} />
      <img src="/icons/logo.png" alt="" className="w-14 h-14 mx-auto" />
      <p className="text-center font-marca text-[11px] tracking-[.3em] uppercase mt-3 text-[#018f7f]">Certificado de conclusão</p>
      <p className="text-center text-sm mt-5">A <b>{igreja}</b> certifica que</p>
      <p className="display text-center text-[30px] sm:text-[38px] leading-tight mt-2">{nome}</p>
      <p className="text-center text-sm mt-4">concluiu com aproveitamento o curso</p>
      <p className="titulo text-center text-xl sm:text-2xl mt-1 text-[#018f7f]">{curso.titulo}</p>
      <p className="text-center text-xs mt-1 text-[#0b1620]/70">{curso.carga_horaria > 0 && `Carga horária: ${curso.carga_horaria}h · `}{curso.professor && `Professor(a): ${curso.professor}`}</p>
      <div className="mx-auto mt-8 w-48 border-t border-[#0b1620]/50 pt-1 text-center text-xs">{pastor ? `Pr. ${pastor.replace(/^pr\.?\s*/i, '')}` : 'Pastor'}</div>
      <div className="flex items-end justify-between mt-5 gap-4">
        <div className="text-[11px] leading-snug text-[#0b1620]/70"><p>Emitido em {data}</p><p>Certificado nº <b>{String(numero).padStart(5, '0')}</b></p><p className="mt-1">Valide em ibnm.vercel.app/certificado/{numero}</p></div>
        {qr && <img src={qr} alt="QR de validação" className="w-16 h-16 flex-none" />}
      </div>
    </div>
  );
}

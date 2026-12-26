'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useConfig } from '@/hooks/useApp';
import { supabase } from '@/lib/supabase';
import { dataLonga } from '@/lib/datas';
import type { Curso } from '@/lib/tipos';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';
import { Certificado } from '@/components/Certificado';

export default function ValidarCertificado() {
  const { numero } = useParams<{ numero: string }>(); const cfg = useConfig();
  const [d, setD] = useState<{ nome: string; emitido_em: string; numero: number; ibnm_cursos: Curso } | null | undefined>(undefined);
  useEffect(() => { supabase().from('ibnm_certificados').select('nome,emitido_em,numero,ibnm_cursos(*)').eq('numero', Number(numero)).maybeSingle().then(({ data }) => setD((data as unknown as typeof d) || null)); }, [numero]);
  if (d === undefined) return <Esqueleto n={1} altura={300} />;
  if (!d) return <div><Cabecalho titulo="Certificado" /><Vazio icone="❌" titulo="Certificado não encontrado" texto={`Não existe certificado nº ${numero}.`} /></div>;
  return (
    <div className="anim-entrar">
      <div className="nao-imprimir"><Cabecalho titulo="Certificado válido ✓" sub={`Emitido pela ${cfg.nome}`} /></div>
      <Certificado nome={d.nome} curso={d.ibnm_cursos} numero={d.numero} data={dataLonga(d.emitido_em.slice(0, 10))} igreja={cfg.nome} pastor={cfg.pastor} url={`https://ibnm.vercel.app/certificado/${d.numero}`} />
    </div>
  );
}

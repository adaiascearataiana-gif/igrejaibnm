'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import type { ReactNode } from 'react';

/** Envolve telas de membro: mostra convite para entrar quando a pessoa não está logada. */
export function RequerLogin({ children, titulo }: { children: ReactNode; titulo?: string }) {
  const { logado, pronto } = useAuth();
  const caminho = usePathname();
  if (!pronto) return <div className="esqueleto h-40 mt-6" />;
  if (logado) return <>{children}</>;
  return (
    <div className="anim-entrar">
      <div className="cartao p-8 text-center mt-6">
        <div className="w-16 h-16 rounded-full bg-acento-suave text-acento flex items-center justify-center mx-auto"><LockKeyhole size={28} /></div>
        <h2 className="titulo text-2xl mt-4">Área do membro</h2>
        <p className="suave mt-2">{titulo ? `Entre para acessar: ${titulo}.` : 'Entre na sua conta para continuar.'} Leva menos de um minuto.</p>
        <Link href={`/entrar?voltar=${encodeURIComponent(caminho)}`} className="btn btn-prim btn-bloco mt-6">Entrar ou criar conta</Link>
        <Link href="/" className="btn btn-fantasma btn-bloco mt-2">Voltar ao início</Link>
      </div>
    </div>
  );
}

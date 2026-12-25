'use client';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useApp';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { Vazio, Esqueleto } from '@/components/ui';

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { pronto, ehGestor } = useAuth(); const caminho = usePathname();
  return (
    <RequerLogin titulo="Painel">
      {!pronto ? <Esqueleto n={3} /> : !ehGestor ? <Vazio icone="🔒" titulo="Área restrita" texto="Seu usuário não administra nenhuma área do app." acao={<Link href="/" className="btn btn-sec btn-sm">Voltar</Link>} /> : (
        <div className="anim-entrar">
          {caminho !== '/admin' && <Link href="/admin" className="text-sm font-semibold text-acento inline-flex items-center gap-0.5 mb-2"><ChevronLeft size={16} />Painel</Link>}
          {children}
        </div>
      )}
    </RequerLogin>
  );
}

'use client';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useApp';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { Vazio, Esqueleto } from '@/components/ui';
import { usePodeRecurso, usePodeSecao } from '@/components/admin/permissao';

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { pronto, ehGestor, ehAdm, ehPrincipal, pode: tem } = useAuth();
  const caminho = usePathname();
  const pode = usePodeRecurso(); const secao = usePodeSecao();
  const especial: Record<string, [string, string]> = {
    curso: ['cursos', 'conteudo'], album: ['albuns', 'comunidade'],
    grupo: ['grupos', 'ministerios'], escala: ['escalas', 'ministerios'],
    playlist: ['radio-playlists', 'radio'], presencas: ['checkin', 'secretaria'],
  };
  const parte = caminho.split('/')[2] || '';
  const permitido = parte === 'radio' ? ['radio-config','radio-musicas','radio-playlists','radio-grade','radio-pedidos'].some((r) => tem('area:' + r))
    : parte === 'gestores' ? ehPrincipal
    : ['igreja','auditoria','indicadores'].includes(parte) ? ehAdm
    : parte === 'perguntas' ? tem('area:perguntas')
    : parte === 'ebd' ? tem('ebd')
    : parte === 'voluntariado' ? tem('area:voluntarios') || tem('cuidado')
    : parte === 'push' ? secao('push')
    : parte === 'cuidado' ? secao('cuidado')
    : especial[parte] ? pode(...especial[parte])
    : true;
  return <RequerLogin titulo="Painel">
    {!pronto ? <Esqueleto n={3} /> : !ehGestor || !permitido
      ? <Vazio titulo="Área restrita" texto="Seu usuário não administra esta área." acao={<Link href="/" className="btn btn-sec btn-sm">Voltar</Link>} />
      : <div className="anim-entrar">
        {caminho !== '/admin' && <Link href="/admin" className="text-sm font-semibold text-acento inline-flex items-center gap-0.5 mb-2"><ChevronLeft size={16} />Central de gestão</Link>}
        {children}
      </div>}
  </RequerLogin>;
}

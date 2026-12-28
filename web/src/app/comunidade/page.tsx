'use client';
import Link from 'next/link';
import { Users, HandHeart, HeartHandshake, MessageCircle, Heart, Camera, HandHelping, Vote, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Cabecalho } from '@/components/ui';

const AREAS: { titulo: string; texto: string; href: string; icone: LucideIcon; cor: string }[] = [
  { titulo: 'Grupos e ministérios', texto: 'Encontre pessoas e conheça os grupos da igreja.', href: '/grupos', icone: Users, cor: 'verde' },
  { titulo: 'Mural de oração', texto: 'Compartilhe pedidos e ore pela comunidade.', href: '/oracao', icone: HandHeart, cor: 'rosa' },
  { titulo: 'Cuidado pastoral', texto: 'Converse com a equipe pastoral com privacidade.', href: '/pastor', icone: HeartHandshake, cor: 'azul' },
  { titulo: 'Quero servir', texto: 'Conheça as áreas de voluntariado.', href: '/servir', icone: HandHelping, cor: 'ambar' },
  { titulo: 'Testemunhos', texto: 'Leia e compartilhe histórias de gratidão.', href: '/testemunhos', icone: MessageCircle, cor: 'violeta' },
  { titulo: 'Galeria', texto: 'Relembre encontros e celebrações em fotos.', href: '/galeria', icone: Camera, cor: 'azul' },
  { titulo: 'Enquetes', texto: 'Participe das consultas da igreja.', href: '/enquetes', icone: Vote, cor: 'verde' },
];

export default function Comunidade() {
  return <div className="anim-entrar">
    <Cabecalho titulo="Comunidade" sub="Pessoas, cuidado e serviço na IBNM." voltar={false} grande />
    <div className="comunidade-destaque">
      <Heart size={25} />
      <div><h2 className="display text-2xl">Caminhar juntos</h2><p className="text-sm text-white/85 mt-1">Encontre um grupo, compartilhe uma oração ou descubra como servir.</p></div>
    </div>
    <h2 className="titulo text-xl mt-6 mb-3">Áreas da comunidade</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      {AREAS.map(({ titulo, texto, href, icone: Icone, cor }) => <Link href={href} key={href} className="cartao p-4 flex items-start gap-3">
        <span className={'atalho-icone ' + cor}><Icone size={22} /></span>
        <span className="flex-1 min-w-0"><b className="block font-semibold">{titulo}</b><small className="suave block mt-1">{texto}</small></span>
        <ArrowUpRight size={17} className="text-suave flex-none" />
      </Link>)}
    </div>
  </div>;
}

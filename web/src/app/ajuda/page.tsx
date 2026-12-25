'use client';
import { useState } from 'react';
import { ChevronDown, MessageCircle, Mail } from 'lucide-react';
import { useConfig } from '@/hooks/useApp';
import { CFG } from '@/lib/config';
import { Cabecalho } from '@/components/ui';
import Link from 'next/link';

const FAQ = [
  ['Como instalo o app no celular?', 'No Android, toque em "Instalar" no menu do navegador ou use o atalho em Mais → Instalar. No iPhone, abra no Safari, toque em Compartilhar e em "Adicionar à Tela de Início".'],
  ['A Bíblia funciona sem internet?', 'Sim. Em Bíblia → Baixar tudo você guarda os 66 livros no aparelho. Favoritos, destaques e planos também ficam salvos no celular.'],
  ['Como ouvir a rádio em segundo plano?', 'Toque em play na Rádio IBNM e pode bloquear a tela — o áudio continua. Use o timer de sono para parar sozinho.'],
  ['Como faço uma oferta?', 'Em Ofertar você escolhe o tipo e o valor, e o app gera um PIX copia-e-cola ou QR. Depois registre a oferta para aparecer em Minhas ofertas.'],
  ['Como entro num grupo?', 'Em Grupos, escolha o grupo e toque em Participar. O líder recebe e você passa a ver o WhatsApp e os avisos do grupo.'],
  ['Não recebo notificações', 'Em Mais → Notificações, ative e permita no navegador. No iPhone é preciso o app instalado na tela inicial (iOS 16.4+).'],
  ['Como apago minha conta?', 'Vá em Perfil → rolar até o fim → "Excluir minha conta", ou fale com a secretaria.'],
];
export default function PaginaAjuda() {
  const cfg = useConfig(); const [aberto, setAberto] = useState<number | null>(null);
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Ajuda" sub="Dúvidas frequentes" />
      <div className="cartao overflow-hidden divide-y divide-borda">{FAQ.map(([p, r], i) => <div key={i}><button className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left font-semibold" onClick={() => setAberto(aberto === i ? null : i)}>{p}<ChevronDown size={18} className={`flex-none suave transition ${aberto === i ? 'rotate-180' : ''}`} /></button>{aberto === i && <p className="suave text-sm px-4 pb-4">{r}</p>}</div>)}</div>
      <p className="rotulo mt-6 mb-2 pl-1">Ainda precisa de ajuda?</p>
      <div className="grid grid-cols-2 gap-2">
        {cfg.whatsapp && <a className="btn btn-sec" href={`https://wa.me/55${cfg.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener"><MessageCircle size={18} />WhatsApp</a>}
        {cfg.email && <a className="btn btn-sec" href={`mailto:${cfg.email}`}><Mail size={18} />E-mail</a>}
      </div>
      <p className="suave text-xs text-center mt-8">App IBNM v{CFG.VERSAO} · <Link href="/privacidade" className="underline">Privacidade</Link></p>
    </div>
  );
}

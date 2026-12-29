import type { Metadata } from 'next';
import { Cabecalho } from '@/components/ui';
export const metadata: Metadata = { title: 'Privacidade' };
export default function PaginaPrivacidade() {
  return (
    <article className="anim-entrar prose-ibnm">
      <Cabecalho titulo="Privacidade" sub="Como cuidamos dos seus dados" />
      <div className="cartao p-5 space-y-4 text-[15px] leading-relaxed">
        <p><b>Quem somos.</b> Este aplicativo é mantido pela Igreja Batista Nova Metrópole (IBNM) para comunicação com membros e visitantes.</p>
        <p><b>O que coletamos.</b> Apenas o que você informa: nome, e-mail, telefone, data de nascimento, foto e dados opcionais do perfil; pedidos de oração, inscrições em eventos, registros de ofertas (sem dados bancários) e presença em grupos.</p>
        <p><b>Para quê.</b> Identificar você no app, organizar escalas e grupos, enviar avisos e lembretes que você ativar, e emitir recibos quando pedir.</p>
        <p><b>Onde ficam.</b> Em servidores do Supabase, com acesso restrito por regras de segurança: só você e a equipe autorizada da igreja veem seus dados. Favoritos, destaques e planos de leitura ficam no aparelho. Em Minha semana, você pode optar por sincronizar atalhos, eventos salvos e práticas com sua conta, desativar a sincronização ou apagar a cópia.</p>
        <p><b>Compartilhamento.</b> Não vendemos nem cedemos dados a terceiros. Pedidos de oração marcados como privados ficam visíveis apenas à equipe pastoral. Perguntas para estudos são anônimas para a comunidade e os moderadores. O identificador da conta é desvinculado após 30 dias.</p>
        <p><b>Seus direitos.</b> Você pode ver, corrigir ou excluir seus dados a qualquer momento em Perfil, ou pedindo à secretaria. Ao excluir a conta, removemos o perfil e anonimizamos registros históricos.</p>
        <p><b>Notificações.</b> Só enviamos se você ativar, e pode desativar quando quiser em Mais → Notificações.</p>
        <p className="suave text-xs">Atualizado em dezembro de 2026.</p>
      </div>
    </article>
  );
}

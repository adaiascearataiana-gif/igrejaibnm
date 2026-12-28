# Renovação do app IBNM

## Entregue nesta etapa

- Página inicial responsiva com destaque para a Palavra, arte vetorial própria e acesso rápido personalizável.
- Navegação para computador e celular com acesso direto à comunidade.
- Minha semana com práticas opcionais e eventos salvos na agenda.
- Comunidade com acesso a grupos, oração, cuidado pastoral, voluntariado, testemunhos, galeria e enquetes.
- Catálogo pesquisável em Explorar, com recursos agrupados e ajustes de acessibilidade.
- Estilos Tailwind processados pelo PostCSS e atualização da versão do cache do app.

Os atalhos, eventos salvos e marcações da semana ficam no navegador ou aparelho. Eles não são sincronizados entre aparelhos e podem ser apagados ao limpar os dados do navegador. Os eventos são consultados no cadastro existente. Nenhuma tabela nova é necessária nesta etapa.

## Referências consultadas

- [Subsplash](https://www.subsplash.com/product/custom-church-apps) apresenta planos de leitura, mensagens, grupos e notificações.
- [Tithely](https://help.tithe.ly/hc/en-us/articles/41089298111383-Learn-More-About-Tithely-Custom-Church-App) descreve mural de oração, comunicação e transmissão.
- [Pushpay](https://pushpay.com/product/mobile-app/) destaca inscrições, necessidades de voluntariado e gestão de grupos.

As referências serviram de inspiração para priorizar fluxos que já existem na IBNM.

## Próximas propostas

| Prioridade | Proposta | Dependências |
| --- | --- | --- |
| Alta | Sincronizar a semana e os atalhos entre aparelhos | Preferências por usuário com regras de acesso e opção de apagar |
| Alta | Enviar lembretes de eventos salvos | Consentimento explícito, preferências de frequência e serviço de notificações |
| Alta | Calendário de necessidades de voluntários | Vagas, responsáveis, aprovação e proteção dos dados de contato |
| Média | Trilhas de estudo em grupo | Curadoria pastoral e ligação entre aulas, textos e encontros |
| Média | Perguntas anônimas durante estudos e cultos | Moderação, limites de envio e política de retenção |
| Média | Recepção de visitantes com roteiro de próximos passos | Consentimento para contato e equipe responsável |
| Média | Painel de programação para líderes | Permissões por ministério e histórico de alterações |
| Baixa | Indicadores agregados de uso | Política de privacidade e métricas sem exposição de dados pastorais |

IBNM e MM IBNM continuam separados. Qualquer futura migração deve usar somente objetos com prefixo `ibnm_` e preservar os dados do outro aplicativo.

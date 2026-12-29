# Renovação do app IBNM

## Entregue nesta etapa

- Página inicial responsiva com destaque para a Palavra, arte vetorial própria e acesso rápido personalizável.
- Navegação para computador e celular com acesso direto à comunidade.
- Minha semana com práticas opcionais e eventos salvos na agenda.
- Comunidade com acesso a grupos, oração, cuidado pastoral, voluntariado, testemunhos, galeria e enquetes.
- Catálogo pesquisável em Explorar, com recursos agrupados e ajustes de acessibilidade.
- Estilos Tailwind processados pelo PostCSS e atualização da versão do cache do app.

Os atalhos, eventos salvos e marcações da semana ficam no aparelho por padrão. A versão 3.2 permite sincronização opcional com a conta e lembretes na caixa do aplicativo. Os eventos são consultados no cadastro existente.

## Referências consultadas

- [Subsplash](https://www.subsplash.com/product/custom-church-apps) apresenta planos de leitura, mensagens, grupos e notificações.
- [Tithely](https://help.tithe.ly/hc/en-us/articles/41089298111383-Learn-More-About-Tithely-Custom-Church-App) descreve mural de oração, comunicação e transmissão.
- [Pushpay](https://pushpay.com/product/mobile-app/) destaca inscrições, necessidades de voluntariado e gestão de grupos.

A [ChMeetings](https://www.chmeetings.com/all-features/) também destaca inscrições, disponibilidade e prevenção de conflitos nas escalas.

As referências serviram de inspiração para priorizar fluxos que já existem na IBNM.

## Propostas e situação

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

## Central de gestão e permissões

A Central de gestão reúne os recursos administrativos por setor, com busca e pendências permitidas para a conta. A gestão de acessos permite selecionar uma pessoa cadastrada e marcar recursos individuais, como Mídia e mensagens, Agenda semanal e eventos ou Escalas.

### Implantação

1. Faça backup do projeto Supabase e teste em ambiente de homologação.
2. Execute `sql/06-permissoes-por-recurso.sql` depois das migrações anteriores.
3. A migração escolhe como administrador principal a conta com `is_adm = true` mais antiga. Confira a escolha com `select p.id, p.nome, p.email from public.ibnm_administracao_principal a join public.ibnm_perfis p on p.id = a.user_id;`.
4. Se a conta principal precisar ser outra, um operador autorizado do banco pode atualizar `ibnm_administracao_principal.user_id` para o ID de uma conta já administradora, após conferir sua identidade. Os demais administradores gerais mantêm acesso operacional.
5. Publique o app e entre com a conta principal em Central de gestão → Gerenciar acessos.

As permissões antigas por setor continuam válidas até serem removidas. Na tela de acessos elas aparecem separadamente para revisão. O principal pode desmarcá-las e selecionar recursos individuais antes de salvar. A migração não modifica tabelas do MM IBNM.

As regras são verificadas pelo banco. A gestão de grupos não permite atribuir liderança a alguém sem autorização de liderança, pois esse papel também dá acesso às escalas do grupo. A edição de configurações gerais permanece com administradores gerais.

## Referências adicionais

- [Planning Center](https://www.planningcenter.com/app) reúne recursos de gestão e tarefas no aplicativo administrativo.
- [Permissões do Planning Center](https://help.planningcenter.com/en/136857-permissions-in-calendar.html) detalha acessos específicos para o calendário.
- [My ChurchSuite](https://support.churchsuite.com/article/106-what-is-my-churchsuite-overview) descreve inscrições, grupos, escalas e trocas por função.

A Central de gestão usa a organização por recursos e permissões como referência. As listas administrativas carregam 40 registros por página, com busca no servidor. A página inicial carrega o conteúdo principal e os complementos separadamente.

## Validação

A compilação de produção e a verificação TypeScript foram concluídas. As regras da migração foram exercitadas em PostgreSQL local de teste com um esquema simulado, incluindo concessão, revogação, bloqueio de escrita em outro recurso e tentativa de autopromoção. A validação final com as políticas e dados reais deve ocorrer em homologação no Supabase.

A versão 3.2 implementa sincronização opcional, lembretes, oportunidades de serviço, EBD, perguntas moderadas, auditoria e indicadores. A recepção solicita consentimento para contato. A grade da rádio tem prévia semanal e aviso de sobreposição.

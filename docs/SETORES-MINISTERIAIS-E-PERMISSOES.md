# Expansão dos setores IBNM e modelo de acessos

Data: 29/12/2026  
Branch: `feat/secretaria-igreja-completa`

## Objetivo

Transformar a Central de Gestão em um painel de toda a igreja. Além da Secretaria, Conteúdo, Cuidado Pastoral, Comunidade, Ministérios, Financeiro, EBD e Rádio que já existem, a evolução passa a contemplar:

- Ação Social
- Patrimônio
- Ministério Infantil
- Missões
- Ministério de Jovens
- Ministério de Mulheres
- Ministério de Homens
- Famílias
- Evangelismo
- Diaconia
- Recepção e Acolhimento
- Comunicação
- Intercessão

As áreas foram organizadas como setores independentes, com identidade, descrição e recursos próprios na Central administrativa.

## Modelo de acesso

A implementação segue o modelo de delegação do MM IBNM, aproveitando o mecanismo de permissões por recurso que o IBNM já possui:

1. O ADM principal permanece com acesso global, inclusive às configurações e à Gestão de acessos.
2. O ADM principal pesquisa uma pessoa cadastrada e libera as áreas que ela poderá administrar.
3. Cada área é representada por uma chave `area:<setor>` no catálogo `ibnm_secoes`.
4. O usuário secundário só recebe acesso aos recursos para os quais recebeu a permissão correspondente.
5. O banco reforça o controle por RLS; esconder um botão ou uma tela não é considerado segurança.
6. As permissões antigas por setor continuam preservadas; esta entrega não revoga acessos existentes.

**Atenção:** a permissão delegada nesta primeira etapa é por área/recurso e concede as operações disponíveis naquele módulo. A separação adicional entre consultar, cadastrar, editar, excluir, aprovar e exportar será uma evolução posterior, com matriz de autorização própria.

## Recursos criados nesta etapa

### Ação Social
- Projetos sociais: responsáveis, público-alvo, período e situação.
- Atendimentos: registro de apoio, encaminhamento, retorno e responsável.
- Doações: entradas, quantidades distribuídas, origem e validade.

Os registros de atendimento são dados pessoais e devem ficar limitados aos usuários que receberam a área Ação Social.

### Patrimônio
- Inventário de bens, código patrimonial, categoria, localização, responsável, estado e aquisição.
- Movimentações: entrada, transferência, empréstimo, devolução, manutenção e baixa.

### Ministério Infantil
- Turmas, salas, faixa etária, professor e auxiliar.
- Cadastro de crianças e responsáveis.
- Frequência por data, entrega e retirada.
- Autorizações de imagem, saída, passeio e outros registros.

Os dados de crianças exigem cuidado especial. A área deve ser liberada somente a pessoas responsáveis pelo ministério; não incluir dados médicos ou informações sensíveis desnecessárias. A igreja deve definir consentimento, guarda e retenção dos documentos de autorização.

### Outras frentes ministeriais
Foi criada uma estrutura de atividades separada por área para Missões, Jovens, Mulheres, Homens, Famílias, Evangelismo, Diaconia, Recepção, Comunicação e Intercessão. Cada área possui uma chave de acesso independente e não enxerga as atividades das demais.

## Arquivos desta etapa

- `sql/16-expansao-setores-ministeriais.sql`: migração aditiva das novas tabelas, catálogo de permissões, RLS, índices e auditoria.
- `web/src/lib/admin-recursos.ts`: recursos para a Central administrativa.
- `web/src/app/admin/page.tsx`: categorias e ícones dos novos setores.
- `web/src/app/admin/[recurso]/page.tsx`: seletores de vínculo entre projetos, turmas, crianças e bens.
- `web/src/components/admin/permissao.ts`: compatibilidade entre a chave de permissão e os módulos agrupados.
- `web/src/app/admin/gestores/page.tsx`: agrupamento das novas áreas na tela do ADM principal.

## Proteções e limites

- Todos os novos objetos usam prefixo `ibnm_`; nenhuma tabela sem prefixo foi alterada.
- A migração é aditiva: não apaga nem renomeia tabelas ou registros existentes.
- RLS está habilitada nas novas tabelas.
- A auditoria registra tabela, operação, identificador do registro e ator, sem copiar o conteúdo dos dados pessoais.
- Nenhuma migração foi executada no Supabase de produção.
- Nenhum deploy de produção ou merge na `main` foi realizado.
- Não há confirmação do estado real do banco, das permissões atuais nem de quais migrações estão aplicadas.

## Validação obrigatória antes de liberar

1. Confirmar backup e estado real das migrações 01–16 em ambiente de homologação.
2. Conferir qual conta está registrada como ADM principal e revisar contas antigas com `is_adm=true`; não presumir que todo ADM antigo seja secundário.
3. Testar com uma conta principal, uma conta secundária com cada área e uma conta sem acesso.
4. Confirmar que Ação Social, Patrimônio e Ministério Infantil não ficam acessíveis a quem não recebeu a área.
5. Testar integridade dos vínculos (projeto, bem, turma e criança), RLS, auditoria e comportamento mobile.
6. Definir responsáveis, consentimentos e política de retenção para cadastros infantis e atendimentos sociais.

## Próximas pendências

- Concluir atas e assembleias, convocações, quórum, pautas, deliberações e livro de atas.
- Concluir cartas, declarações, certidões, numeração e PDF.
- Finalizar processos de batismo, transferência, reconciliação, desligamento e falecimento.
- Completar famílias e vínculos familiares no cadastro de membros.
- Completar revistas e estoque da EBD.
- Criar relatórios integrados da Secretaria e de cada setor, com exportação autorizada.
- Criar protocolo de documentos, correspondências, tarefas e prazos.
- Implementar testes automatizados e uma matriz de permissões por ação.
- Homologar em ambiente de teste antes de solicitar qualquer alteração de produção.

Este documento descreve o que foi adicionado ao código da branch e o que ainda depende de validação. A existência da migração no GitHub não significa que as tabelas já existam no Supabase.

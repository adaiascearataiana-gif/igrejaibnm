# Secretaria IBNM — etapa 2: governança e registros oficiais

Data: 29/12/2026  
Branch: `feat/secretaria-igreja-completa`

## Módulos adicionados ao código

### Atas e assembleias
- Assembleias ordinárias, extraordinárias, reuniões de conselho e outras.
- Convocação, pauta, local, mesa diretora e quórum previsto.
- Lista de presença, com referência de assinatura.
- Deliberações e resultado de votação.
- Livro de atas com numeração automática.
- Ata aprovada fica imutável no banco; exclusão ou alteração após aprovação é bloqueada. Retificações devem ser registradas em documento complementar, não por sobrescrita.

### Documentos oficiais
- Registro de cartas, declarações, certidões e segundas vias.
- Numeração automática, destinatário, conteúdo, validade e referência do PDF.
- Cancelamento exige justificativa e registra data; documento cancelado não pode ser reativado.

A geração do PDF com identidade visual, assinatura digital e QR de validação ainda é uma pendência; esta etapa registra o documento e o link do arquivo quando já existir.

### Protocolo
- Entrada e saída de correspondências.
- Número automático, origem, destino, assunto, responsável, prazo e situação.
- Campo para link do arquivo e histórico/observações.

### Processos eclesiásticos
- Batismo, membresia, transferência, reconciliação, desligamento, falecimento e outros.
- Situação, responsável, data, igreja de origem/destino e justificativa.
- O fluxo registra o nome de referência sem promover visitante a membro nem alterar automaticamente o perfil existente.

### Famílias
- Cadastro do núcleo familiar e contatos.
- Integrantes, parentesco e responsável familiar.
- Nesta primeira versão os integrantes são registros próprios, sem abrir leitura ampla da tabela de perfis de membros. Um vínculo seguro e mínimo com o cadastro central pode ser acrescentado depois.

### Revistas e estoque EBD
- Catálogo por editora, categoria, faixa etária, trimestre, ano e edição.
- Estoque mínimo e custo unitário.
- Movimentações de entrada, distribuição, devolução e perda.
- Trigger transacional atualiza o saldo automaticamente e impede estoque negativo.

## Segurança

- Novas tabelas usam prefixo `ibnm_`.
- Novas áreas delegáveis: `area:atas`, `area:documentos-oficiais`, `area:protocolo`, `area:processos-eclesiasticos`, `area:familias` e `area:revistas`.
- RLS habilitada em todas as novas tabelas; privilégios de `anon` e `authenticated` são revogados antes de conceder somente SELECT/INSERT/UPDATE/DELETE a `authenticated`.
- O acesso é verificado por área no banco. O ADM principal mantém o acesso global pela regra já existente.
- Não foi adicionada política que amplie a leitura de `ibnm_perfis` ou `ibnm_pessoas`. Os formulários usam dados mínimos próprios para não abrir contatos e endereços a setores sem necessidade.
- Auditoria registra metadados das operações, sem copiar o texto das atas ou dados pessoais para os logs.

## Migração

Arquivo: `sql/17-secretaria-atas-protocolo-familias-revistas.sql`

A migração 17 depende da base já existente (migrações anteriores, tabelas `ibnm_perfis`, `ibnm_pessoas`, `ibnm_ebd_salas`, funções de acesso e auditoria). Foi escrita como migração aditiva, mas ainda não foi aplicada ao Supabase. A existência do arquivo no GitHub não significa que as tabelas estejam disponíveis no ambiente.

## Testes de homologação necessários

1. ADM principal cria e consulta todos os registros.
2. ADM secundário com `area:atas` cria assembleia, presença, deliberação e rascunho de ata; não acessa documentos, protocolo ou EBD sem essas áreas.
3. Ata aprovada não pode ser editada ou excluída por API ou interface.
4. Cancelamento de documento sem justificativa falha; com justificativa registra data.
5. Movimentações de revista atualizam estoque; distribuição acima do saldo falha; edição e exclusão revertem o saldo anterior corretamente.
6. Usuário sem `area:revistas` não consulta catálogo nem movimentações.
7. Verificar RLS e auditoria com perfis reais em ambiente de homologação.

Nenhum SQL foi executado, nenhum dado foi alterado, e nenhum deploy de produção ou merge foi realizado.

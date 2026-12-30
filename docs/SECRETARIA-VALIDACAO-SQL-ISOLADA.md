# Secretaria IBNM — preparação de validação SQL isolada

Data da inspeção: 30/12/2026

## Estado confirmado
- A migration `sql/20-hardening-autorizacao-e-aprovacao-atas.sql` declara dependência das migrations 03, 06 e 17.
- A migration 17 cria `public.ibnm_secretaria_atas`, os campos `aprovada_em` e `aprovada_por`, e instala o trigger `ibnm_secretaria_ata_proteger`.
- O teste `sql/tests/20-hardening-autorizacao-e-aprovacao-atas.test.sql` verifica as funções de seção, confirma o trigger ativo na tabela real e exercita a função em tabela temporária. O script termina com `ROLLBACK`.
- O workflow `.github/workflows/ibnm-ci.yml` executa `npm ci`, lint e build em `web/`; não inicializa PostgreSQL/Supabase nem executa o teste SQL.
- Não foi localizado `supabase/config.toml` na raiz nem em `web/`.
- O CI #52809724597 concluiu com sucesso em 30/12/2026: instalação de dependências, lint e build. Esse resultado não representa execução de SQL.

## Limite da validação
A migration 20 e seu teste SQL ainda não estão homologados em banco isolado. Não declarar a migration validada apenas com base no CI web.

## Próxima etapa segura
1. Identificar os nomes e conteúdos exatos das migrations 03 e 06 e as dependências de `auth.uid()`, `auth.users`, roles e schemas Supabase.
2. Preparar uma configuração Supabase/PostgreSQL isolada, sem segredo ou conexão de produção.
3. Aplicar somente as migrations necessárias nesse banco descartável, em ordem, e executar `sql/tests/20-hardening-autorizacao-e-aprovacao-atas.test.sql`.
4. Guardar logs e resultado do teste como artefatos de CI.
5. Manter qualquer falha como bloqueio; não executar SQL no projeto Supabase de produção.

## Proteção de escopo
Este registro é documental. Nenhuma migration foi aplicada, nenhum dado foi lido ou alterado em Supabase, e não houve merge ou deploy.


## Mapeamento adicional de pré-requisitos — inspeção 30/12/2026

A leitura direta das migrations 16, 17 e 20 confirma que o bootstrap isolado não pode ser criado apenas com tabelas vazias:

- Migration 16 pressupõe `public.ibnm_secoes`, `public.ibnm_tem_secao(text)`, `public.ibnm_toque()` e `public.ibnm_auditar_alteracao()`. Também usa os roles `anon` e `authenticated`.
- Migration 17 referencia `auth.users(id)`, `auth.uid()`, `gen_random_uuid()`, `public.ibnm_secoes` e triggers/funções anteriores.
- Migration 20 depende de `public.ibnm_e_principal()`, `public.ibnm_secao_adms`, `public.ibnm_secoes`, `auth.uid()` e da tabela `public.ibnm_secretaria_atas` criada na migration 17.
- O teste SQL da migration 20 precisa de um contexto Auth simulado que permita exercitar `auth.uid()` e o papel `authenticated`, sem usar usuários ou credenciais de produção.

**Bloqueio mantido:** os nomes e conteúdos exatos das migrations 03 e 06 ainda não foram localizados na branch nem no índice de busca do GitHub. Não substituir esses arquivos por stubs inventados: isso poderia mascarar dependências e produzir um falso resultado positivo. A preparação de PostgreSQL isolado fica suspensa até recuperar os arquivos reais ou uma fonte canônica equivalente.

## Evidência adicional de CI

O CI web mais recente consultado para o HEAD desta branch concluiu com sucesso (instalação, lint e build). Ele não executa migrations nem o teste SQL; portanto, o status de homologação SQL continua **não validado**.


## Recuperação de histórico — arquivo legado não equivalente

Foi localizado, no commit histórico `a7b424eacbba5c4fd905c371b36d7e93a34ac8ba`, o arquivo `sql/03-v2.sql` (blob `68bc412b336b1ce28d41f6f0814aa9e1e9dcd521`). Ele cria `ibnm_secoes`, `ibnm_secao_adms`, `ibnm_tem_secao` e `ibnm_minhas_secoes`, mas declara depender de `sql/01-base.sql` e usa o modelo administrativo legado `ibnm_is_adm()`.

Esse arquivo **não pode ser tratado como a migration 03 exigida pela migration 20 atual**: a migration 20 depende de `ibnm_e_principal()`, muda deliberadamente a regra de administrador global e precisa da migration 06 correspondente ao modelo atual. A migration 03-v2 histórica não define `ibnm_e_principal()` e tem contratos de segurança diferentes. Ela serve como evidência histórica, não como substituta.

A busca no histórico e no conteúdo indexado não encontrou a migration 06 nem a migration 03 atual correspondente. O teste de banco permanece bloqueado até obter os arquivos exatos do conjunto atual.


## Conferência direta na branch do PR — 30/12/2026

A conferência foi repetida diretamente na branch `feat/secretaria-igreja-completa`:

- O caminho `sql/03-v2.sql` existe nessa branch (blob `791c25220e58fe0b3e5edb7c5c0e4da55b8bee61`, 49.399 caracteres). O conteúdo cria `ibnm_tem_secao` e `ibnm_minhas_secoes`, mas **não define `ibnm_e_principal()`**. O cabeçalho ainda declara dependência de `01-base.sql` e o arquivo contém regras administrativas legadas. Portanto, sua presença na branch não resolve a dependência da migration 20 atual.
- O caminho `sql/06-v2.sql` não existe nessa branch (consulta direta retornou 404).
- A busca no código padrão do GitHub por `ibnm_e_principal` não retornou arquivo correspondente; essa busca não cobre branches, então não é prova de inexistência em todo o histórico.

**Conclusão operacional:** não criar um arquivo 06 presumido, não adaptar o 03-v2 legado por aproximação e não executar a migration 20. O bloqueio é reproduzível e permanece até recuperar os scripts canônicos corretos.


## Correção do mapeamento: migration 06 canônica localizada — 30/12/2026

A listagem direta de `sql/` na branch mostrou que o nome canônico da migration 06 **não** é `06-v2.sql`, mas `06-permissoes-por-recurso.sql`. O arquivo foi recuperado e inspecionado:

- `sql/03-v2.sql`, blob `791c25220e58fe0b3e5edb7c5c0e4da55b8bee61`: cria `ibnm_tem_secao`, `ibnm_minhas_secoes` e funções relacionadas; declara depender de `01-base.sql`. Não define `ibnm_e_principal()`.
- `sql/06-permissoes-por-recurso.sql`, blob `7e47fc30041a8ab596cb30c2d0bbdd39e0aab71d`: migration de administração principal e permissões por recurso; define `public.ibnm_e_principal()`, além de funções de proteção e gestão de permissões. O cabeçalho exige execução depois das migrations 01 a 05.
- `sql/17-secretaria-atas-protocolo-familias-revistas.sql`, blob `b24220a79129cfa3ca933d6c3feaa677af0b071d`: cria a estrutura de atas usada pela migration 20.

A hipótese de que a migration 06 estava ausente foi, portanto, corrigida: o arquivo existia com nome diferente. A migration 03 atual da branch também foi localizada; ela é a `03-v2.sql`, mas deve ser executada em seu encadeamento declarado, não isoladamente.

### Sequência de dependências para homologação

O cabeçalho de 06 exige 01–05. A 03-v2 declara dependência de 01-base. A 20 requer as estruturas/funções de seção da 03, a função `ibnm_e_principal()` da 06 e a tabela/trigger de atas da 17. Logo, o conjunto de validação deve usar os scripts canônicos 01 a 20, em ordem, ou um fixture isolado comprovadamente equivalente; não basta executar somente 03, 06, 17 e 20.

**Ainda não executado:** não há ambiente PostgreSQL/Supabase local disponível nesta sessão (psql, Docker e Supabase CLI não encontrados na inspeção anterior). O workflow atual também não executa SQL. A próxima etapa é provisionar um banco descartável com extensão e schema Auth simulados de forma fiel, aplicar a sequência completa e rodar o teste da 20. Nenhum script foi aplicado em Supabase real.


## Primeira execução automatizada em PostgreSQL descartável — 30/12/2026

Foi adicionado o workflow `.github/workflows/ibnm-sql-homologation.yml` e o fixture `sql/tests/homologation-bootstrap.sql`. O job usa um serviço PostgreSQL 16 efêmero no GitHub Actions, com schemas mínimos de compatibilidade `auth` e `storage`; não acessa Supabase real nem produção. A conta de homologação é criada antes da migration 01 e seu perfil principal é semeado entre as migrations 05 e 06.

**Evidência da execução 52829787705:** bootstrap concluído; migrations 01 e 02 foram aplicadas; a migration 03 parou na criação da policy `ibnm_storage_publico_enviar`, pois referencia `public.ibnm_pode_publicar()`, função inexistente naquele ponto do encadeamento. A migration 03 não declara essa função entre suas definições e a migration 01 também não a define. O PostgreSQL retornou:

```
ERROR: function public.ibnm_pode_publicar() does not exist
STATEMENT: create policy ibnm_storage_publico_enviar ...
```

**Correção de fixture confirmada:** a primeira tentativa havia parado antes, na coluna `storage.buckets.file_size_limit`; o fixture foi atualizado para refletir a coluna utilizada pela migration 02. Na execução seguinte, esse obstáculo foi superado e o bloqueio real da migration 03 foi exposto.

**Bloqueio atual:** não inventar `ibnm_pode_publicar()` nem substituir por `ibnm_is_adm()`/outra permissão sem recuperar a regra de negócio pretendida. É necessário localizar sua definição canônica em histórico/artefato anterior ou obter decisão explícita sobre a semântica correta. Até isso ocorrer, migrations 03–20 e o teste da 20 permanecem não homologados. O workflow está preparado para repetir a sequência assim que o contrato for corrigido.


### Verificação do histórico canônico de 03

A leitura de `main` confirmou que `sql/03-v2.sql` tem o mesmo blob SHA `791c25220e58fe0b3e5edb7c5c0e4da55b8bee61` da branch do PR. O histórico do caminho retorna somente os commits de 14/12 e 25/12/2026; a versão atual contém a chamada a `ibnm_pode_publicar()` sem definição no próprio arquivo, em `01-base.sql` ou nos scripts 02–05 executados antes dela. Portanto, não há uma versão canônica alternativa recuperada no histórico atual desse caminho. A regra de autorização precisa ser reconstruída a partir de uma fonte de negócio/documentação confiável, não inferida pelo nome.


### Investigação complementar de `ibnm_pode_publicar()` — 30/12/2026

A busca foi ampliada para as branches `main`, `codex/ibnm-experiencia-comunidade` e branches históricas `arena/*`. Os arquivos disponíveis `sql/03-v2.sql` são iguais pelo blob SHA `791c25220e58fe0b3e5edb7c5c0e4da55b8bee61` na maioria das branches verificadas; uma versão histórica anterior tem SHA `68bc412b336b1ce28d41f6f0814aa9e1e9dcd521`, mas também contém a chamada sem definição. A busca do símbolo e a inspeção de `sql/01-base.sql` e `sql/02-radio.sql` a `sql/05-v3-1-ajustes.sql` não localizaram a implementação da função.

O código de aplicação fornece contexto, mas não a regra completa:

- `web/src/components/admin/Upload.tsx` usa o bucket público `igreja-publico` como padrão e aceita uma pasta informada pelo chamador.
- `web/src/components/admin/permissao.ts` delega a autorização de telas por área/recurso, mas é código de interface e não pode substituir RLS.
- `web/src/lib/admin-recursos.ts` associa uploads a recursos/áreas de conteúdo, porém não define uma regra única de publicação equivalente à função SQL ausente.
- A policy da migration 03 combina a função com uma exceção de propriedade para caminhos `perfis/<uid>/` e `testemunhos/<uid>/`. Isso demonstra a intenção de permitir uploads próprios nesses prefixos e uma capacidade adicional de publicação geral, mas não identifica com segurança quais áreas/cargos recebem essa capacidade.

**Conclusão:** a semântica observável é “pode publicar/enviar conteúdo geral no bucket público”, com exceção separada para upload próprio de perfil/testemunho. Não é possível afirmar se a função deveria liberar apenas ADM principal, qualquer gestor de Conteúdo, administradores de outras áreas, ou uma combinação. A função não será criada por aproximação.

**Fontes ainda necessárias:** migration/backup anterior ao arquivo atual, dump do schema em homologação que contenha a função, histórico Git fora das branches acessíveis, ou decisão explícita do responsável funcional sobre a matriz de cargos/áreas. O workflow descartável permanece intencionalmente bloqueado na migration 03 até essa definição.


### Busca cruzada no MM IBNM

Também foram inspecionados os repositórios conectados `adaiascearataiana-gif/mmibnmapp` e `adaiascearataiana-gif/mmibnm-partituras`. No primeiro, foram consultados `MMIBNM-SQL-completo.sql`, `SQL-PARA-RODAR-AGORA.sql`, `SQL_ATUALIZACAO_04-11.sql` e os módulos `seguranca.js`/ `papeis.js`; nenhum contém `ibnm_pode_publicar()`. O segundo não expõe arquivos SQL/JS/TS na árvore principal consultada. A busca cruzada não recuperou uma definição original e não autoriza inferir a regra por semelhança com o MM IBNM.

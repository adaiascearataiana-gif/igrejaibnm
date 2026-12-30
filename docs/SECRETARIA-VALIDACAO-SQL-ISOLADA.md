# Secretaria IBNM — preparação de validação SQL isolada

Data da inspeção: 30/12/2026

## Estado confirmado

- A migration `sql/20-hardening-autorizacao-e-aprovacao-atas.sql` declara dependência das migrations 03, 06 e 17.
- A migration 17 cria `public.ibnm_secretaria_atas`, os campos `aprovada_em` e `aprovada_por`, e instala o trigger `ibnm_secretaria_ata_proteger`.
- O teste `sql/tests/20-hardening-autorizacao-e-aprovacao-atas.test.sql` verifica as funções de seção, confirma que o trigger está ativo na tabela real e exercita a função em uma tabela temporária. O script termina com `ROLLBACK`.
- O workflow `.github/workflows/ibnm-ci.yml` executa somente `npm ci`, lint e build em `web/`; não inicializa PostgreSQL/Supabase nem executa os testes SQL.
- Não foi localizado `supabase/config.toml` na raiz nem em `web/`.
- O ambiente de execução desta rodada não disponibiliza `psql`, Docker ou Supabase CLI.

## Limite da validação

O CI verde comprova lint e build da aplicação web, não a execução das migrations nem do teste SQL. Não declarar a migration 20 homologada até executar o teste em um banco isolado que contenha as dependências reais de Auth/Supabase e as migrations 03, 06, 17 e 20.

## Próxima etapa segura

1. Inventariar os nomes e conteúdos exatos das migrations 03 e 06 e todas as dependências de `auth.uid()`, `auth.users`, roles e schemas Supabase.
2. Definir uma configuração Supabase local/CI isolada, sem qualquer segredo ou conexão de produção.
3. Aplicar somente as migrations necessárias nesse banco descartável, em ordem, e executar `sql/tests/20-hardening-autorizacao-e-aprovacao-atas.test.sql`.
4. Guardar logs do banco e resultado do teste como artefatos do CI.
5. Manter qualquer falha como bloqueio; não executar SQL no projeto Supabase de produção.

## Proteção de escopo

Este registro é documental. Nenhuma migration foi aplicada, nenhum dado foi lido ou alterado em Supabase, e não houve merge ou deploy nesta rodada.

# Gestão IBNM — atualização da homologação SQL

Data: 2027-01-01  
Repositório: `adaiascearataiana-gif/igrejaibnm`  
PR principal: [#10 — Implementação: Secretaria e gestão completa dos setores IBNM](https://github.com/adaiascearataiana-gif/igrejaibnm/pull/10)

## Resultado da nova execução

A execução **IBNM SQL homologation #11**, run `52834755319`, foi concluída com falha no job `Migrations 01–20 on disposable PostgreSQL`.

Evidência do log do job `163553156499`:

- O bootstrap do PostgreSQL descartável concluiu.
- As migrations `sql/01-base.sql` e `sql/02-radio.sql` avançaram.
- A execução parou em `sql/03-v2.sql:717`.
- Erro literal: `function public.ibnm_pode_publicar() does not exist`.
- A instrução que falhou tenta criar a policy `ibnm_storage_publico_enviar` em `storage.objects`, para o bucket `igreja-publico`.
- As etapas de seed do primeiro ADM, migrations 06–20 e teste de regressão da migration 20 foram ignoradas por causa da falha anterior.

A falha reproduz a mesma lacuna já documentada na execução #10. O banco usado pelo workflow é um PostgreSQL descartável; nenhum banco de produção foi acessado nessa execução.

## Busca de código nesta rodada

A busca atual no repositório `igrejaibnm` por `ibnm_pode_publicar` e por `pode_publicar` retornou zero resultados. Isso não prova inexistência em backups, bancos antigos, cópias locais ou referências Git inacessíveis.

## CI separado da interface

A PR #13, de testes de parsing de datas, continua com CI aprovado no run `52974204427` (Tests, Typecheck, Lint e Build). Esse resultado valida a branch/commit da PR #13, mas não substitui a homologação SQL da PR #10.

## Decisão de segurança mantida

- Não criar uma implementação presumida de `ibnm_pode_publicar()`.
- Não substituir a função por `ibnm_tem_secao`, `ibnm_is_adm` ou `ibnm_pode_arquivo` sem equivalência comprovada.
- Não aplicar migrations 16–20 no Supabase de produção.
- Não alterar policies, funções, buckets, arquivos ou permissões do banco compartilhado.
- Manter a homologação bloqueada até recuperar a definição original ou aprovar explicitamente a matriz de publicação no bucket `igreja-publico`.

## Próximo passo técnico

Recuperar uma fonte autoritativa da regra de publicação (backup SQL, export histórico do banco ou documentação aprovada). Se a fonte não existir, a regra deve ser especificada e aprovada antes de qualquer implementação, seguida de testes positivos e negativos no PostgreSQL descartável.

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


## Revalidação da homologação em 01/01/2027

A PR #10 foi novamente verificada no commit `00d46493a21e445652432c371d7c7a6f28b529f8`.

- GitHub Actions **IBNM SQL homologation**, run `53184722437`, job `164696230243`: falha reproduzida no PostgreSQL descartável.
- O log confirma que `sql/01-base.sql` e `sql/02-radio.sql` avançam e a execução para em `sql/03-v2.sql:717`.
- Erro literal: `function public.ibnm_pode_publicar() does not exist`.
- O CI de interface da mesma PR, run `53184722424`, concluiu com sucesso; ele não substitui a homologação SQL.

A falha reproduz a lacuna histórica já registrada. Nenhuma função foi criada, nenhuma migration/policy foi alterada e o teste ocorreu somente no PostgreSQL descartável do workflow. A homologação continua bloqueada até a recuperação de fonte autoritativa ou aprovação expressa da matriz de publicação.


## Critérios de entrada para recuperar a definição original

Para evitar repetir buscas já concluídas em branches e migrations acessíveis, a próxima rodada deve começar somente quando houver uma nova fonte de evidência ou uma autorização formal. São fontes aceitáveis para análise histórica:

- export SQL/backup do projeto Supabase referente ao período em que a policy foi criada;
- dump PostgreSQL de ambiente antigo, com procedência e data identificadas;
- commit, patch ou arquivo original fornecido pelo responsável que contenha a definição;
- registro documental aprovado que especifique integralmente a regra de publicação do bucket `igreja-publico`.

Ao receber a fonte, preservar o artefato original, registrar origem/data/hash quando disponível e comparar a definição com a policy em `sql/03-v2.sql`. Um nome semelhante, outra função de autorização ou apenas a existência de uma área administrativa não constitui prova de equivalência.

Sem uma dessas fontes, o estado permanece **bloqueado**: não criar função substituta, não alterar policy e não avançar a homologação das migrations dependentes.

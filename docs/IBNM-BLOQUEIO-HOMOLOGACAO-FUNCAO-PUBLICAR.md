# Bloqueio da homologação SQL — função de publicação ausente

Data da verificação: 30/12/2026  
Repositório: `adaiascearataiana-gif/igrejaibnm`  
Branch: `feat/secretaria-igreja-completa`  
Commit verificado: `40c59196e1fc82b834efe0cfead58e6c213334cb`

## Evidência reproduzível

A execução GitHub Actions **IBNM SQL homologation #10** (run `52833761975`) falhou no job `Migrations 01–20 on disposable PostgreSQL`, durante a etapa `Apply base migrations 01–05`.

O log registra:

- Arquivo: `sql/03-v2.sql`
- Linha: 717
- Erro: `function public.ibnm_pode_publicar() does not exist`
- A função é chamada pela policy `ibnm_storage_publico_enviar` no bucket `igreja-publico`, para autorizar publicação além dos prefixos pessoais `perfis/<uid>/` e `testemunhos/<uid>/`.

A pesquisa no código versionado acessível não encontrou uma definição dessa função. As migrations-base 01–05 verificadas também não a definem.

## Por que não foi criada uma substituta automática

O nome da função não determina a regra de negócio. Substituí-la por `ibnm_is_adm()`, `ibnm_tem_secao('secretaria')` ou outra condição presumida poderia conceder ou negar publicação a perfis indevidos.

A policy também é aplicada ao Storage compartilhado com o MM IBNM. Uma alteração incorreta pode afetar uploads e permissões de outros módulos.

## Próximo passo necessário

Antes de corrigir a migration, obter a definição histórica/autoritativa da função ou aprovar explicitamente a matriz de quem pode publicar no bucket `igreja-publico`.

A definição precisa esclarecer:
1. quais perfis podem publicar conteúdo geral;
2. se há diferença entre ADM principal, ADM delegado e responsáveis de área;
3. quais áreas/recursos podem publicar;
4. se a permissão depende de sessão autenticada e de delegação ativa;
5. como a regra se relaciona com os prefixos pessoais já permitidos.

Depois disso, criar a função com `SECURITY DEFINER` ou `INVOKER` conforme a necessidade comprovada, `search_path` fixo, grants mínimos e testes positivos/negativos no PostgreSQL descartável.

## Estado e limites

- Nenhuma função foi inventada.
- Nenhuma migration foi aplicada ao Supabase de produção.
- Nenhuma tabela, policy, bucket ou objeto foi alterado.
- Nenhum recurso do MM IBNM foi alterado.
- A homologação permanece bloqueada até a regra ser recuperada ou aprovada.

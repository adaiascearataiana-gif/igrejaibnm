# Auditoria de Storage e isolamento — Secretaria IBNM

Data inicial: 29/12/2026. Revisão adicional: 30/12/2026. Consultas Supabase somente leitura; branch inspecionada: `feat/secretaria-igreja-completa`.

## Limites

O Supabase e o Storage são compartilhados com o MM IBNM. Nenhuma política, bucket, arquivo, tabela, função ou dado foi alterado. Este documento não autoriza executar SQL em produção. Mudanças em políticas compartilhadas exigem coordenação com o responsável do MM IBNM.

## Buckets observados

| Bucket | Público | Objetos observados |
|---|---:|---:|
| `anexos` | Sim | 1 |
| `audios` | Sim | 0 |
| `comprovantes` | Não | 0 |
| `fotos` | Sim | 8 |
| `igreja` | Não | 0 |
| `igreja-publico` | Sim | 0 |
| `partituras` | Sim | 0 |
| `radio` | Sim | 16 |

O único objeto de `anexos` está sob a pasta raiz `financeiro`. Nome, URL e conteúdo foram omitidos. Como o bucket é público, uma URL pública pode permitir leitura sem passar pelas políticas RLS de SELECT. O responsável deve classificar esse arquivo antes de qualquer mudança.

## Políticas compartilhadas — revisão dos modos RLS

Revisão em 30/12/2026, consultando `pg_policy.polpermissive`. As políticas `mm_arq_trava_ler`, `mm_arq_trava_enviar`, `mm_arq_trava_trocar`, `mm_arq_trava_apagar` e `mm_arq_trava_sem_login` são **RESTRICTIVE**, não PERMISSIVE. Elas não concedem acesso por si mesmas: acrescentam condições às operações que já tenham uma política permissiva autorizadora. A redação anterior deste documento, que sugeria ampliação de acesso por essas políticas, fica substituída por esta revisão.

No bucket privado `igreja`:
- O bucket está vazio na consulta (0 objetos).
- Para `anon`, `mm_arq_trava_sem_login` é restritiva e não foi encontrada política permissiva anônima que autorize operações nesse bucket. Privilégios SQL concedidos à role, isoladamente, não superam RLS.
- Para `authenticated`, as políticas permissivas específicas observadas são `ibnm_storage_privado_ler`, `ibnm_storage_privado_enviar` e `ibnm_storage_privado_apagar`. Seus predicados limitam leitura/envio/remoção a ADM, arquivos EBD autorizados e, no prefixo de comprovantes, ao proprietário ou à seção autorizada. Não foi encontrada política permissiva de UPDATE para esse bucket.
- A leitura estática das políticas não substitui testes com contas reais e objetos de homologação. Como o bucket está vazio e não há delegações secundárias cadastradas, o isolamento completo por perfil ainda precisa ser homologado.

As políticas permissivas de leitura pública encontradas para `igreja-publico` e `radio` correspondem aos buckets configurados como públicos. Não foi identificada política de escrita anônima nesses buckets. Nenhuma política compartilhada foi alterada.

## Outros pontos

- `anexos` é público e contém um objeto em `financeiro/`; revisar classificação e necessidade de exposição pública.
- `fotos` é público. Embora existam políticas permissivas autenticadas de INSERT, UPDATE e DELETE com condição de bucket, as políticas restritivas `mm_arq_trava_*` também se aplicam e acrescentam condições de membro, propriedade/prefixo ou seção. Validar com contas de teste antes de qualquer alteração.
- `comprovantes` é privado. `comprov_ins` é permissiva para INSERT autenticado no bucket, mas `mm_arq_trava_enviar` é restritiva e acrescenta condição de membro e propriedade/owner ou seção financeira. SELECT também é condicionado por owner ou seção financeira; DELETE tem política própria de administrador.
- `igreja-publico` e `radio` são públicos por configuração e têm políticas próprias.
- Tabelas `ibnm_louvor` e `ibnm_setlists` continuam no banco compartilhado. A consulta encontrou `ibnm_setlists_ler` com condição `true` para SELECT autenticado e `ibnm_louvor_ler` permitindo registros ativos ou usuários com seção ministerial. Ocultar menus/rotas não comprova isolamento PostgREST. Não alterar tabelas/policies musicais sem autorização conjunta.

## Código de upload

`web/src/components/admin/Upload.tsx` usa `igreja-publico` como bucket padrão e obtém URL pública com `getPublicUrl`. O catálogo usa o componente para imagens/áudios/arquivos de conteúdo publicado; transparência declara `igreja-publico` explicitamente e músicas da Rádio declaram `radio`.

Os campos de documentos da Visitação, Diaconia e Conselho Fiscal na migração 19 são campos texto/URL, não um fluxo de upload privado implementado. Antes de ativar essas áreas, criar fluxo explícito privado: bucket/prefixo próprio, validação de autorização, download autenticado ou URL assinada curta e auditoria. Não reutilizar o bucket público.

## RPCs com EXECUTE anônimo revisadas

- `ibnm_is_adm()`: consulta perfil por `auth.uid()`; sem sessão, não encontra ADM.
- `ibnm_tem_secao(text)`: verifica ADM ou delegação vinculada ao `auth.uid()`; anônimo não recebe seção.
- `ibnm_minhas_secoes()`: anônimo recebe array vazio; ADM principal recebe seções; demais recebem delegações.
- `ibnm_sermao_visto(uuid)`: incrementa visualizações por ID sem sessão ou verificação de publicação. Risco de manipulação de contadores; confirmar comportamento público e avaliar mitigação antiabuso.
- `ibnm_radio_tocou(uuid)`: registra execução de música ativa por ID sem sessão. Pode ser intencional na Rádio; não alterar sem mapear frontend e responsável.

Não houve revogação em lote de EXECUTE. Disponibilidade anônima, isoladamente, não prova vazamento de dados.

## Plano de correção — não executado

1. Inventariar consumidores dos buckets no IBNM e MM IBNM.
2. Classificar objetos por sensibilidade sem reproduzir nomes/conteúdo em relatórios.
3. Definir buckets privados e prefixos específicos para documentos restritos da Secretaria.
4. Criar políticas por área/ação e testar SELECT, INSERT, UPDATE e DELETE.
5. Coordenar revisão das políticas compartilhadas com o responsável do MM IBNM.
6. Homologar com ADM principal, ADM secundário autorizado, secundário sem autorização, membro e anônimo.
7. Somente após backup, homologação e autorização, planejar migração de arquivos e ajuste de políticas.

## Estado

- Nenhuma política, bucket ou arquivo alterado.
- Nenhuma migração aplicada.
- Nenhum objeto do MM IBNM modificado.
- Isolamento completo de Storage e PostgREST permanece não comprovado.

## Privilégios SQL amplos — hardening pendente

Consulta adicional em 30/12/2026: as roles `anon` e `authenticated` possuem privilégio SQL `TRUNCATE` em 92 de 104 tabelas do schema `public`. RLS está habilitada em todas as tabelas encontradas nessa verificação, mas **RLS não protege contra TRUNCATE**. As duas roles têm `rolcanlogin=false`; a API REST/PostgREST não oferece TRUNCATE como operação CRUD comum, e não foi encontrada função `SECURITY DEFINER` em `public` com comando TRUNCATE no corpo. Portanto, foi identificado excesso de privilégio para hardening, não uma exploração via API demonstrada.

As migrations 16–19 novas revogam todos os privilégios de `anon` e `authenticated` em suas tabelas antes de conceder somente CRUD a `authenticated`, o que evita repetir esse padrão nas tabelas novas. Não revogar em lote os privilégios legados do banco compartilhado: primeiro mapear consumidores, funções e dependências do MM IBNM, depois planejar ajuste coordenado e homologado.

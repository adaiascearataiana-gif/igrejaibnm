# Auditoria de Storage e isolamento — Secretaria IBNM

Data: 29/12/2026. Consultas Supabase somente leitura; branch inspecionada: `feat/secretaria-igreja-completa`.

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

## Políticas compartilhadas que ampliam acesso

Foram encontradas no schema `storage` as políticas legadas `mm_arq_trava_ler`, `mm_arq_trava_enviar`, `mm_arq_trava_trocar` e `mm_arq_trava_apagar`. Para buckets fora da lista de exceções (`audios`, `fotos`, `anexos`, `partituras`, `comprovantes`), as condições permitem operações de membros autenticados. Assim, no bucket privado `igreja`, podem ampliar o acesso além das regras IBNM `ibnm_storage_privado_ler`, `ibnm_storage_privado_enviar` e `ibnm_storage_privado_apagar`.

Políticas permissivas aplicáveis podem se combinar; uma regra restritiva isolada não neutraliza outra política permissiva. **O isolamento dos arquivos privados da Secretaria no bucket `igreja` não está comprovado.** Nenhuma regra foi alterada porque isso poderia afetar o MM IBNM.

## Outros pontos

- `anexos` é público e contém um objeto em `financeiro/`; revisar classificação e necessidade de exposição pública.
- `fotos` é público e possui políticas autenticadas de INSERT, UPDATE e DELETE condicionadas essencialmente ao bucket. Testar alcance efetivo antes de qualquer alteração.
- `comprovantes` é privado, mas `comprov_ins` permite INSERT autenticado condicionado ao bucket, sem verificação de owner/prefixo. SELECT é mais restrito por owner ou seção financeira.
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

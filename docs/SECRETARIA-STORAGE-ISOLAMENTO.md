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


## Revisão adicional — documentos oficiais, anexos e uploads (30/12/2026)

Esta revisão confrontou o código de upload, as telas de impressão, as migrations 17 e 19 e o catálogo real do Storage. A consulta ao Supabase foi somente leitura.

### 1. Comportamento atual do componente de upload

O arquivo `web/src/components/admin/Upload.tsx`:

- usa `igreja-publico` como bucket padrão;
- envia com `upsert: true`;
- retorna `getPublicUrl()`, portanto grava uma URL pública no registro;
- não aplica uma lista própria de tipos MIME/extensões permitidos nem limite de tamanho no componente;
- o atributo `accept` é apenas uma orientação do seletor do navegador e não substitui validação no servidor/Storage;
- o nome é montado a partir da pasta/chave recebida, horário e sufixo aleatório.

Conclusão: este componente é apropriado apenas para materiais destinados à publicação e para buckets cujas políticas foram desenhadas para isso. Não deve ser usado para documentos fiscais, atas restritas, processos eclesiásticos, dados infantis, visitação ou diaconia.

### 2. Estado real dos buckets na nova consulta

| Bucket | Público | Limite configurado | Observação |
|---|---:|---:|---|
| `anexos` | Sim | Não informado | Há objeto legado em pasta financeira; classificação continua pendente |
| `audios` | Sim | 20 MiB | Conteúdo de áudio |
| `comprovantes` | Não | Não informado | Políticas próprias de proprietário/Financeiro |
| `fotos` | Sim | Não informado | Políticas compartilhadas e restritivas |
| `igreja` | Não | Não informado | Políticas atuais cobrem ADM, EBD autorizado e prefixo de comprovantes; não há autorização específica da Secretaria |
| `igreja-publico` | Sim | Não informado | Leitura pública; usado pelo componente genérico |
| `partituras` | Sim | Não informado | Recurso compartilhado com MM IBNM |
| `radio` | Sim | 50 MiB | Recurso compartilhado com MM IBNM |

Não foram criados buckets, alterados limites ou modificadas políticas.

### 3. Lacuna confirmada no modelo documental

- Migration 17 cria `ibnm_secretaria_documentos_emitidos.arquivo_url` e `ibnm_secretaria_protocolos.arquivo_url` como texto, sem mecanismo de upload privado associado.
- Migration 19 mantém `documentos_url` / `documento_url` como campos de link nos registros fiscais e patrimoniais; não define fluxo privado de anexos por registro.
- A tela de documento oficial e a tela de ata constroem uma prévia HTML e chamam `window.print()` no navegador. Não há geração de PDF no servidor, assinatura digital verificável, QR de validação nem trilha de download/visualização comprovada no código analisado.
- A tabela preexistente `ibnm_documentos` tem `id`, `tipo`, `nome`, `dados` (JSONB), `texto`, `criado_por` e `criado_em`. Não possui coluna dedicada de caminho/objeto nem os estados de emissão/cancelamento e numeração sequencial da nova tabela. Pode haver conteúdo documental em `dados`/`texto`, mas a compatibilidade não foi comprovada. Não duplicar nem reutilizar até comparar finalidade, RLS e consumidores.

### 4. Risco adicional: upsert em Storage

O upload genérico usa `upsert: true`. No Supabase Storage, substituir um objeto requer permissões compatíveis de INSERT, SELECT e UPDATE, além das políticas aplicáveis. O bucket privado `igreja` não apresentou política permissiva de UPDATE na auditoria anterior. Portanto, não se deve prometer substituição de arquivo nesse bucket sem desenhar e testar as policies corretas. Para documentos oficiais, a regra de negócio deve preferir versionamento imutável e novo anexo/retificação, não sobrescrever silenciosamente um documento emitido.

### 5. Desenho técnico recomendado — ainda não implementado

Antes de habilitar anexos confidenciais da Secretaria, criar uma proposta isolada e aditiva, com aprovação e homologação próprias:

1. Definir bucket privado dedicado da Secretaria (ou prefixo segregado formalmente aprovado), sem reutilizar os buckets públicos nem os recursos do MM IBNM.
2. Guardar apenas metadados e caminho interno no banco; não persistir URL pública.
3. Nomear objetos com identificador não previsível do registro e versão, sem nome de pessoa, telefone, CPF ou assunto no caminho.
4. Validar MIME real, extensão, tamanho e autorização no servidor; rejeitar formatos executáveis e arquivos não permitidos.
5. Usar políticas Storage com autorização por ação e registro, compatíveis com a matriz granular aprovada. A RLS da linha do banco, isoladamente, não protege o objeto no Storage.
6. Para leitura, gerar URL assinada de curta duração somente após validar a sessão e a permissão do registro; não expor URL permanente.
7. Tornar documentos emitidos imutáveis: anexos versionados, cancelamento/retificação com justificativa e trilha de auditoria.
8. Registrar quem anexou, substituiu/versionou, visualizou, baixou, aprovou ou cancelou; evitar registrar conteúdo sensível nos logs.
9. Testar upload, leitura, substituição, exclusão e acesso direto por URL com ADM principal, delegado autorizado, delegado sem função, usuário sem acesso e anônimo.
10. Planejar retenção, backup, restauração e descarte conforme política documental da igreja.

### 6. Critérios de homologação ainda pendentes

- [ ] Definir a classificação documental e os prazos de retenção.
- [ ] Aprovar os perfis e operações que podem consultar, anexar, baixar, aprovar e cancelar cada classe documental.
- [ ] Comparar `ibnm_documentos` com o novo catálogo de documentos emitidos/protocolos antes de decidir integração ou coexistência.
- [ ] Projetar migration futura e políticas privadas sem tocar no banco compartilhado nesta etapa.
- [ ] Implementar testes automatizados de autorização e Storage.
- [ ] Validar restauração de anexos e consistência entre metadados e objetos.

**Limites mantidos:** nenhuma migration aplicada; nenhum bucket, objeto, política, dado, Auth ou recurso do MM IBNM alterado; nenhum merge ou deploy de produção.


## Inventário complementar de consumidores de upload — 30/12/2026

A revisão percorreu os componentes administrativos e páginas de detalhe identificados no tree da branch, além do catálogo de recursos.

### Pontos de envio encontrados

- `web/src/app/admin/album/[id]/page.tsx`: envia fotos de álbuns para `igreja-publico` no prefixo `albuns/<id>` e grava a URL em `ibnm_fotos`. É conteúdo de álbum/publicação; o bucket é público.
- `web/src/app/admin/radio/page.tsx`: capa enviada por `Upload` com bucket `radio`, público e compartilhado com o MM IBNM.
- `web/src/lib/admin-recursos.ts`: campos de imagem para conteúdo de publicação (palavras, avisos, eventos, sermões, cursos, testemunhos, grupos, álbuns e campanhas) usam o componente genérico; os campos de áudio de sermões usam o mesmo componente. Os destinos sem bucket explícito herdam `igreja-publico`.
- O PDF de transparência e material de curso usam o tipo `arquivo` no componente genérico e permanecem em bucket público. São publicações, não documentos de acesso restrito.
- Não foi encontrado uso do componente `Upload` para visitação, registros infantis, diaconia, documentos oficiais, protocolo ou Conselho Fiscal. Esses registros mantêm campos texto/URL.

A varredura das páginas administrativas não encontrou outros consumidores diretos de `enviarArquivo()` ou `storage.from()` além do envio de fotos de álbuns; a capa da Rádio é o outro uso direto do componente `Upload` fora do catálogo CRUD. Esta conclusão é limitada ao código-fonte rastreado na branch e deve ser repetida se novos arquivos/consumidores forem adicionados.

### Comparação de `ibnm_documentos` com o novo catálogo

Consulta somente leitura ao banco compartilhado em 30/12/2026:

- `ibnm_documentos` existe, RLS habilitada, uma política permissiva `ibnm_documentos_adm` para `authenticated` em todas as operações, condicionada por `ibnm_tem_secao('secretaria')`.
- A tabela contém `id`, `tipo`, `nome`, `dados` (JSONB), `texto`, `criado_por` e `criado_em`; contagem atual observada: 0 linhas.
- `ibnm_secretaria_documentos_emitidos` e `ibnm_secretaria_protocolos` ainda não existem no banco porque a migration 17 continua pendente.
- O novo catálogo é semanticamente mais específico: emissão com numeração, destinatário, datas, conteúdo, URL de arquivo, estado e cancelamento; protocolo registra movimento, origem/destino, assunto, responsável, prazo e estado.
- A semelhança de finalidade geral não prova equivalência estrutural nem ausência de consumidores legados. Como a tabela antiga está vazia, isso reduz o risco de migração de linhas, mas não substitui auditoria de consultas, RPCs, frontend legado, integrações e grants.

**Decisão segura:** não renomear, apagar, migrar, reutilizar nem criar compatibilidade automática nesta etapa. Antes de escolher coexistência ou substituição, mapear todos os consumidores da tabela antiga e comparar os formulários/documentos legados com os novos requisitos de emissão e protocolo.

### Próximas tarefas técnicas

1. Rastrear referências de `ibnm_documentos` em todo o histórico e nas pastas `legado/`, `web/` e funções Supabase.
2. Confirmar grants e comportamento da política antiga com perfis de teste; não inferir autorização completa só pela policy.
3. Projetar uma migration futura para metadados de anexos privados e uma API/RPC autenticada para upload/download, sem gravar URL pública.
4. Separar anexos de documentos emitidos: emissão imutável, versão/retificação e trilha de auditoria.
5. Manter migrations 16–19 pendentes até aprovação, backup, testes e coordenação com MM IBNM.

**Estado desta revisão:** apenas leitura do banco e do código. Nenhuma migration, tabela, policy, bucket, arquivo ou dado foi alterado.


### Consumidor legado confirmado de `ibnm_documentos`

Uma leitura adicional de `legado/js/admin-extra.js` encontrou a função `abaDocumentos(corpo)`, que mantém CRUD ativo sobre `ibnm_documentos` e emite certificados de batismo, apresentação de criança e declarações de membro. A função usa `DB.Tabela` para listar/salvar e `imprimirDocumento()` para gerar a impressão no navegador.

Esse achado confirma que a tabela antiga não é apenas resíduo de banco: há uma tela administrativa legada que depende dela. A nova interface Next.js usa `ibnm_secretaria_documentos_emitidos` e `ibnm_secretaria_protocolos`, com finalidade e campos mais específicos. Mesmo com zero linhas na tabela antiga, não é seguro remover a tabela nem desativar o CRUD legado até determinar se o app legado continua acessível, como os usuários entram nele e se há links/deep links em uso.

Plano adicional de compatibilidade:
- Identificar o ponto de entrada/roteamento do painel legado e se a aba Documentos ainda é alcançável por usuários.
- Comparar os três tipos documentais legados com os tipos e modelos da nova Secretaria, incluindo os dados JSONB `dados`.
- Definir estratégia de transição: manter leitura histórica, migrar apenas após mapeamento e validação, ou manter coexistência documentada.
- Não sincronizar automaticamente as tabelas nem fazer dual-write: isso poderia gerar duplicidade, numeração divergente ou perda de integridade.

### Cobertura de testes automatizados existente

O workflow `.github/workflows/ibnm-ci.yml` executa `npm ci`, `npm run lint` e `npm run build`. O `web/package.json` não declara script de testes nem framework de testes. Portanto, CI verde confirma lint/build, mas não executa testes automatizados de regras de acesso, CRUD, formulários, upload/Storage ou fluxos documentais. Essa cobertura precisa ser construída antes da homologação final.


### Privilégios SQL da tabela legada `ibnm_documentos`

Consulta adicional a `information_schema.role_table_grants` em 30/12/2026 encontrou privilégios de `TRUNCATE` para `anon` e `authenticated` nessa tabela, além dos privilégios CRUD. A política RLS da tabela não protege a operação TRUNCATE. As roles não podem login diretamente e a API PostgREST não expõe TRUNCATE como operação CRUD comum; não foi demonstrado caminho de exploração por API nesta revisão. Ainda assim, é excesso de privilégio que deve ser incluído no hardening coordenado do banco compartilhado. Nenhuma revogação foi executada.

### Estado da validação do commit de documentação

O commit `14bf2e300bcf0d3e832c16092c83f2884c288916` foi relido e a presença das novas seções foi confirmada. Na consulta de 30/12/2026, as execuções GitHub Actions #109 (push) e #110 (pull request) estavam em andamento; a etapa de lint havia começado na execução push. O check Vercel permanecia `pending` e não havia deployment correspondente listado pela consulta de deployments naquele momento. Não declarar validação final até concluir os checks.

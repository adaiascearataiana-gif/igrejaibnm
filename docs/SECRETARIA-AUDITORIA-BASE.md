# Auditoria inicial — Secretaria IBNM

Data da verificação: 29/12/2026  
Repositório: `adaiascearataiana-gif/igrejaibnm`  
Branch-base verificada: `main`  
SHA de `main`: `d8a0e7b8a701ba4d30ea59bc243b30d6ab3f967e`  
Branch desta evolução: `feat/secretaria-igreja-completa`  
SHA verificado da branch: `45f6a4e9ac3c4f6235b434afa8ca4a25eed69c75`  
PR: [#10 — Planejamento: Central completa da Secretaria IBNM](https://github.com/adaiascearataiana-gif/igrejaibnm/pull/10)

## 1. Escopo e limites

Esta é uma leitura estática do código e dos arquivos versionados. Ela não comprova o estado real do banco Supabase, quais migrações já foram aplicadas, a configuração efetiva de RLS/Storage em produção nem o comportamento em execução. Nenhum SQL foi executado e nenhum dado de produção foi alterado.

## 2. Fundação técnica encontrada

- Aplicação web em `web/`, com Next.js `16.5.3`, React `19.3.1`, TypeScript e Tailwind CSS `4.3.3`.
- Supabase JS `2.121.0`.
- Scripts declarados: `dev`, `build`, `start` e `lint`. Não há script de testes automatizados declarado no `package.json` verificado.
- O README informa Vercel com Root Directory `web` e Supabase do projeto compartilhado `mmibnm`.
- As regras em `web/AGENTS.md` determinam que o IBNM e o MM IBNM permaneçam separados e que somente objetos com prefixo `ibnm_` sejam criados/alterados por este app. Tabelas sem prefixo, Auth compartilhado e recursos do outro app não devem ser modificados.
- A configuração do cliente está em `web/src/lib/config.ts`; o cliente Supabase usa a chave pública e sessão persistida no navegador. Segredos administrativos não devem ser colocados no frontend.

## 3. Módulos já identificados no código

Rotas encontradas em `web/src/app` incluem administração, agenda, aniversariantes, avisos, caixa, campanhas, carteirinha, certificado, check-in, comunidade, cuidado, cursos, diretório, EBD, escalas, grupos, inscrições, louvor, mídia, ofertas, oração, pastor, perfil, rádio, servir, testemunhos, transparência, visitante e voluntariado, entre outras.

A central administrativa usa `RECURSOS` em `web/src/lib/admin-recursos.ts` e permissões por recurso. O cadastro de visitantes usa `ibnm_pessoas`; o cadastro de contas/perfis de membros usa `ibnm_perfis`. O recurso de membros está marcado como sem criação e sem exclusão no CRUD genérico, o que é coerente com o vínculo às contas de autenticação, mas limita o fluxo de secretaria a partir dessa tela.

O módulo EBD já tem telas de salas e gestão, e as migrações versionadas incluem estruturas para EBD. Há também cursos, certificados, inscrições, escalas, auditoria e prestação de contas.

## 4. Migrações versionadas

Foram encontrados 15 arquivos SQL numerados de `01-base.sql` a `15-avisos-escalas.sql`, cobrindo base, rádio, discipulado/cuidado, permissões, auditoria/sincronização, EBD, voluntariado, recepção/consentimento, estudos, escalas e avisos.

**Importante:** a presença de um arquivo SQL no GitHub não prova que ele foi aplicado no Supabase. A última migração efetivamente aplicada permanece não confirmada e deve ser verificada antes de qualquer nova migração.

## 5. Lacunas funcionais identificadas para a Secretaria

Na leitura das rotas e do catálogo administrativo atuais, não foram localizados módulos próprios e completos para:

1. Livro de atas e assembleias: convocação, pauta, quórum, presença, deliberações, aprovação, assinatura, numeração e retificação.
2. Protocolo de correspondências/documentos recebidos e enviados, com responsável, prazo, encaminhamento e histórico.
3. Emissão e registro de cartas, declarações e certidões, com numeração, segunda via, cancelamento e PDF.
4. Processos eclesiásticos de batismo, transferência, reconciliação, desligamento e falecimento, com histórico e documentos.
5. Cadastro de famílias e vínculos familiares, com permissões adequadas para dados pessoais.
6. Catálogo e estoque de revistas EBD, distribuição por classe/aluno, devoluções e inventário.
7. Relatórios completos da secretaria: rol por situação, movimentações, visitantes acompanhados, batismos, transferências, documentos emitidos e atas.
8. Fluxo de aprovação e guarda de documentos oficiais, com versões e trilha de auditoria específica.

Os recursos atuais de pessoas e perfis cobrem parte do cadastro, mas não substituem esses fluxos. Os cursos e certificados existentes também não equivalem a um registro eclesiástico de batismo ou transferência.

## 6. Riscos e verificações pendentes

- Confirmar no Supabase, em modo somente leitura, quais tabelas, políticas RLS, buckets e funções `ibnm_*` realmente existem e quais migrações foram aplicadas.
- Revisar as políticas de cada tabela de dados pessoais, principalmente perfis, pessoas/visitantes, inscrições, cuidado e registros administrativos.
- Verificar as regras de acesso por recurso e o comportamento com contas de secretário, auxiliar, pastor, professor e administrador.
- Criar testes automatizados para permissões/RLS e fluxos críticos; o `package.json` verificado não declara suíte de testes.
- Validar backups e restauração antes de qualquer mudança de esquema.
- Confirmar os requisitos estatutários da igreja para quórum, aprovação e assinatura de atas antes de codificar regras imutáveis.

## 7. Próxima sequência técnica recomendada

1. Fechar o inventário de tabelas, políticas, funções, buckets, permissões e telas já existentes.
2. Criar uma matriz de acesso por perfil e por ação (consultar, criar, editar, aprovar, exportar).
3. Projetar a fundação aditiva da secretaria: navegação, trilha de auditoria e armazenamento privado de documentos.
4. Implementar primeiro o fluxo de membros e processos eclesiásticos sem substituir `ibnm_perfis` nem converter visitantes automaticamente.
5. Em seguida, atas/assembleias e documentos oficiais; depois revistas/estoque EBD e relatórios.
6. Validar tudo em ambiente de homologação, com testes de RLS, backup e rollback.

## 8. CI e estado da PR

A PR #10 foi verificada aberta, em rascunho e marcada como mergeável no momento da consulta. Não foi encontrado run de GitHub Actions associado ao SHA da branch consultado nesta verificação. Isso não deve ser interpretado como CI aprovado. A PR continua sendo documentação e auditoria; não contém implementação funcional dos módulos listados acima.

---
Este relatório registra evidências do repositório no SHA informado. Deve ser atualizado quando novos commits, migrações ou validações de ambiente forem realizados.


## 9. Verificação somente leitura do Supabase (29/12/2026)

Projeto confirmado pelo conector: `mmibnm` (`whtbzermbyuxicswyvsy`), PostgreSQL 17.11, estado `ACTIVE_HEALTHY`. O projeto é compartilhado com o MM IBNM; as consultas abaixo foram somente leitura.

- A última migração registrada no banco é `20261229094933` / `ibnm_avisos_escalas`, correspondente à sequência versionada até a migração 15. As migrações 16, 17, 18 e 19 desta branch ainda não estão aplicadas. A consulta somente leitura também confirmou que as tabelas novas da migração 19 ainda não existem.
- O catálogo tem 48 seções ativas e 30 recursos delegáveis neste momento; as novas chaves ainda não existem no banco.
- Há 9 perfis, 1 conta com `is_adm=true`, 1 administrador principal configurado e nenhuma pessoa com acesso delegado. Nenhum nome, e-mail ou identificador pessoal foi copiado para este relatório.
- As tabelas novas de Ação Social, Patrimônio, Ministério Infantil e atividades ministeriais ainda não existem no banco.
- Já existe `ibnm_documentos`, atualmente sem registros, com política RLS que exige a seção `secretaria`. Antes de criar uma segunda estrutura de documentos oficiais, avaliar a extensão/reutilização dessa tabela.
- `ibnm_ebd_relatorios` também já existe, sem registros no momento da consulta; deve ser aproveitada na expansão dos relatórios EBD.
- Os avisos de RLS sem política incluem tabelas sem acesso direto a `anon`/`authenticated` (por exemplo, tabelas internas com privilégios revogados). Ainda assim, os avisos devem ser revisados individualmente e não removidos em lote.
- Os Advisors também reportaram funções `SECURITY DEFINER` executáveis por `anon`, funções com `search_path` mutável e extensões no schema `public`. São achados preexistentes que exigem triagem individual antes de qualquer correção.

A verificação inicial confirmou que a migração 16 ainda não havia sido aplicada. Na atualização de 29/12/2026, a leitura da tabela de migrações confirmou que a sequência continua na migração 15; as migrações 16–19 seguem pendentes. Nenhum dado ou configuração foi alterado durante esta inspeção.


## 10. Triagem adicional de segurança Supabase (somente leitura, 29/12/2026)

- Foram encontrados 10 objetos com RLS habilitada e sem política direta. Em 7 deles, `anon` e `authenticated` também não têm privilégios de tabela; são estruturas internas/fechadas e não devem receber políticas genéricas.
- Três tabelas sem política ainda possuem privilégios SQL para `anon`/`authenticated`: `ibnm_radio_ouvintes`, `ibnm_radio_tocadas` e `respostas_disponibilidade`. Como não há política RLS, o acesso direto continua bloqueado por padrão. A última tabela não tem prefixo `ibnm_` e é compartilhada: não alterar. As duas tabelas de rádio devem ser revisadas junto aos RPCs que atualizam/consultam contagens antes de qualquer revogação.
- Há 65 funções `SECURITY DEFINER` com EXECUTE herdado por `anon`: 26 estão associadas a triggers e não são RPCs chamáveis diretamente; 39 são funções invocáveis e precisam de classificação individual. Não revogar em lote, pois algumas são usadas pelo app público.
- As três funções sem `search_path` fixo são `is_adm()`, `set_first_adm()` e `tem_papel(text)`. `set_first_adm()` é função de trigger; as outras duas consultam a identidade autenticada. O schema `public` não concede CREATE a `anon` nem a `authenticated`, reduzindo o risco de substituição de objetos no caminho de busca. Ainda assim, é recomendável definir `search_path` explicitamente e revisar privilégios de execução.
- Funções públicas observadas incluem verificações que retornam falso para sessão anônima, agregados públicos e rotinas de check-in que exigem `auth.uid()`. Isso não substitui revisão funcional de cada RPC, especialmente relatórios agregados, EBD e enquetes.
- A função nova `ibnm_secretaria_indicadores()` foi desenhada como `SECURITY INVOKER`, com execução apenas para `authenticated`, para herdar a RLS das tabelas e não ampliar acesso.

**Próxima ação de segurança:** mapear as 39 RPCs invocáveis aos pontos de chamada do app, confirmar quais precisam de acesso anônimo e criar migrações corretivas pontuais somente após teste de regressão. Nenhuma política, privilégio ou função do Supabase foi alterada nesta auditoria.



## 11. Auditoria de autorização por área e dados sensíveis (30/12/2026)

Esta atualização foi feita por leitura estática da branch `feat/secretaria-igreja-completa` e consultas Supabase somente leitura. As migrations 16–19 continuam pendentes no banco compartilhado; portanto, as políticas abaixo foram avaliadas no SQL versionado, não exercitadas em tabelas implantadas.

### 11.1 O que o SQL efetivamente protege

- Migration 16 habilita RLS, revoga privilégios de `anon` e `authenticated`, concede CRUD a `authenticated` e cria políticas por chave de área para Ação Social, Patrimônio, Infantil e atividades ministeriais.
- Migration 19 aplica o mesmo padrão a Recepção, Visitação, Diaconia, Fiscal e conferências patrimoniais. As tabelas de diretoria/gestão filtram a área registrada na própria linha.
- As políticas de escrita usam `USING` e `WITH CHECK`, impedindo que o usuário autorizado em uma área altere a linha para outra área sem autorização.
- `ibnm_secretaria_indicadores()` é `SECURITY INVOKER`, sem execução concedida a `anon`; sua leitura depende das permissões/RLS do chamador.

### 11.2 Limitação importante: delegação ainda é por área inteira

O catálogo administrativo e as policies concedem o mesmo escopo de CRUD a todos os delegados de uma área. Exemplos confirmados:

- Infantil: uma única chave cobre turmas, cadastro de crianças, frequência, responsáveis/telefones e autorizações.
- Ação Social: uma única chave cobre projetos, doações e atendimentos com nome, telefone e descrição do apoio.
- Diaconia: uma única chave cobre escalas e atendimentos com necessidade, prioridade e observações restritas.
- Visitação: a chave própria cobre agenda, responsável, resumo e observações restritas.
- Fiscal: a chave própria cobre prestações, valores, links de documentos e pareceres.

Isso é isolamento entre áreas, mas ainda não é autorização granular por função nem por operação. Não se deve considerar os dados infantis ou os atendimentos como compartimentados entre coordenadores, professores, auxiliares e equipes até existir uma matriz explícita e policies/RPCs que a imponham no banco.

### 11.3 Documentos fiscais e armazenamento

Os formulários fiscais versionados recebem `documentos_url` e `documento_url` como texto/link. Não há, nesses recursos, comprovação de upload para bucket privado nem de autorização por documento. Links externos ou públicos podem contornar a proteção da linha RLS. Antes de homologar, definir armazenamento privado, metadados, política de leitura por área/registro e URLs assinadas de curta duração. Não alterar buckets compartilhados do MM IBNM nesta etapa.

### 11.4 Divergência de autorização em RPC preexistente

A função `ibnm_sem_atividade(integer)` retorna nome, telefone, foto e última atividade quando o chamador possui `cuidado` **ou** `secretaria`. A rota administrativa `/admin/cuidado` é protegida por `cuidado`. Portanto, a RPC oferece um caminho de leitura mais amplo que a tela para quem possui apenas Secretaria. O comportamento foi identificado no SQL existente; não foi modificado porque é função histórica do banco compartilhado e a decisão de negócio (se Secretaria pode consultar esses dados) precisa ser confirmada.

### 11.5 Matriz mínima exigida antes de homologação

Definir por área e perfil as operações independentes:

| Área | Perfis que precisam ser definidos | Operações a separar |
|---|---|---|
| Infantil | Coordenação, professor, auxiliar, recepção/retirada | Ver turma, ver dados de responsáveis, registrar frequência, consultar autorizações, registrar entrega/retirada |
| Ação Social | Coordenação, triagem, atendimento, estoque | Ver projetos, registrar atendimento, ver contatos, registrar doações, consultar histórico |
| Diaconia | Coordenação, escala, equipe de atendimento | Ver escala, assumir atendimento, ver necessidade, atualizar encaminhamento, consultar observação restrita |
| Visitação | Coordenação, visitante/equipe designada | Criar solicitação, ver agenda própria/equipe, atribuir responsável, registrar retorno, consultar observação restrita |
| Fiscal | Conselho, relator, secretário de apoio | Ver prestação, anexar documento, elaborar parecer, aprovar/assinar, exportar |

Critérios técnicos para fechar a matriz:
1. Cada ação sensível deve ser validada no banco (RLS ou RPC), não somente escondida na interface.
2. Separar leitura de dados pessoais/observações, criação, edição, exclusão, aprovação e exportação.
3. Quando aplicável, limitar registros à turma, equipe, visita ou atendimento atribuído ao usuário.
4. Auditar mudanças de autorização, leitura/exportação de documentos sensíveis e decisões de aprovação.
5. Testar acesso permitido e negado com sessões reais de ADM principal, delegado por área, delegado por função e usuário sem delegação, incluindo chamadas PostgREST/RPC diretas.
6. Não adicionar papéis presumidos nem executar migrations até a matriz ser aprovada e o ambiente de homologação autorizado.

### 11.6 Estado e limites desta atualização

- Nenhuma alteração foi feita no Supabase, Storage, Auth ou MM IBNM.
- Nenhuma migration foi aplicada.
- Nenhum merge ou deploy de produção foi realizado.
- A PR continua draft; lint/build/CI anteriores não substituem testes de RLS ou testes de autorização por perfil.

## 12. Auditoria de upload, documentos e Storage (30/12/2026)

Verificação da branch atual `feat/secretaria-igreja-completa` (HEAD observado: `1473f3359caaabf6107d4897cb5d5deef26159df`) e consultas somente leitura ao projeto Supabase compartilhado. Nenhuma política, bucket, arquivo ou dado foi alterado.

### 12.1 Fluxo de upload no frontend

- `web/src/components/admin/Upload.tsx` usa `igreja-publico` como bucket padrão.
- A função `enviarArquivo()` chama `upload(..., { upsert: true })` e retorna `getPublicUrl()`; portanto, o valor persistido no formulário é uma URL pública, não uma referência privada com autorização por registro.
- `Crud.tsx` aceita campos `imagem`, `audio` e `arquivo` e encaminha `bucket`/pasta quando definidos. A ausência de `bucket` mantém o padrão público.
- Os campos fiscais `documentos_url` e `documento_url` são atualmente texto/link; não há fluxo de upload privado configurado para eles.

**Conclusão:** o componente atual não deve ser usado para documentos oficiais, atas assinadas, documentos fiscais, autorizações infantis, visitação ou atendimentos diaconais. A proteção RLS da linha no banco não protege o conteúdo apontado por uma URL pública.

### 12.2 Estado real dos buckets consultados

| Bucket | Público | Objetos | Observação |
|---|---:|---:|---|
| `igreja-publico` | Sim | 0 | A leitura de objetos é pública; não guardar conteúdo restrito. |
| `igreja` | Não | 0 | Bucket privado existente; policies atuais cobrem ADM, comprovantes do próprio usuário e arquivos EBD, não todas as novas áreas administrativas. |
| `comprovantes` | Não | 0 | Privado; não presumir que seja bucket genérico da Secretaria. |
| `anexos` | Sim | 1 | Bucket público com objeto existente; não classificar nem mover sem identificar finalidade e autorização. |
| `fotos` | Sim | 8 | Público; adequado somente para conteúdo que possa ser divulgado. |
| `audios`, `partituras`, `radio` | Sim | 0, 0, 16 | Buckets públicos ligados a mídia; não reutilizar para documentos administrativos. |

### 12.3 Políticas Storage relevantes

- `igreja-publico` possui policy de SELECT para `public`; qualquer objeto colocado ali deve ser tratado como publicável.
- `igreja` é privado e tem policies de SELECT/INSERT/UPDATE/DELETE com condições específicas. A leitura cobre proprietário, ADM, comprovantes em escopo próprio/Ofertas e arquivos EBD; não há autorização específica para Secretaria, Fiscal, Infantil, Visitação ou Diaconia.
- A policy `ibnm_pode_arquivo(name, bucket_id)` condiciona operações de arquivo por área, mas não foi presumida como autorização para os novos documentos; as regras precisam ser testadas e ampliadas em migration futura, após aprovação.
- Policies restritivas do MM IBNM permanecem instaladas. Não foram modificadas nem contornadas.

### 12.4 Desenho obrigatório antes de habilitar documentos privados

1. Usar bucket privado dedicado ou extensão cuidadosamente delimitada do bucket privado existente, após revisão conjunta com o MM IBNM.
2. Persistir no banco apenas bucket, caminho do objeto, tipo documental, registro relacionado, autor, data, tamanho, MIME e estado; nunca persistir URL assinada como identificador permanente.
3. Emitir URL assinada curta somente após verificar no servidor/RPC a permissão do usuário para aquele registro e documento.
4. Restringir caminho por área e identificador do registro; impedir que um usuário troque o ID/caminho para obter documento de outro atendimento.
5. Separar upload, leitura, substituição e exclusão; exigir autorização específica para cada operação e auditar metadados da ação sem copiar conteúdo sensível para logs.
6. Validar MIME real, extensão, tamanho, nomes aleatórios e proteção contra arquivos executáveis; definir limites por tipo documental.
7. Proibir exclusão física de documentos oficiais emitidos; usar cancelamento/retificação e preservar histórico.
8. Testar acesso negado por URL direta, usuário sem seção, delegado de outra área, delegado da mesma área sem atribuição, ADM principal e usuário anônimo.

### 12.5 Próximas correções planejadas (não aplicadas)

- Criar contrato de upload privado separado do componente de mídia pública, sem alterar o comportamento de fotos/áudio já utilizado pelo app.
- Criar metadados e RPC/endpoint autorizado para emissão de URL assinada com validade curta.
- Definir políticas por área, registro e papel para Fiscal, Secretaria, Infantil, Visitação e Diaconia.
- Migrar campos fiscais de texto livre para referência documental estruturada, preservando compatibilidade e dados legados.
- Só então conectar os formulários de documentos oficiais e anexos fiscais ao fluxo privado.

### 12.6 Estado da auditoria

- Consultas ao Supabase foram somente leitura.
- Nenhum arquivo existente foi aberto, copiado, movido ou exposto.
- Nenhuma policy, bucket, migration, tabela, Auth ou recurso do MM IBNM foi alterado.
- A solução privada ainda não está implementada; esta seção registra o risco e o desenho necessário, não certifica armazenamento seguro para documentos novos.


## 13. Auditoria complementar de RPCs, privilégios SQL e compatibilidade (30/12/2026)

Verificação somente leitura do projeto Supabase compartilhado `mmibnm`, após o commit `47eff91e5af1fc43a39bda41799ce637883573db`. Nenhuma função, tabela, permissão, política, dado ou recurso do MM IBNM foi alterado.

### 13.1 RPCs SECURITY DEFINER

- O catálogo atual retorna 119 funções `SECURITY DEFINER`; 65 têm privilégio `EXECUTE` para `anon`.
- Parte dessas funções são funções de trigger ou verificadores públicos que retornam falso sem sessão. A contagem bruta não deve ser tratada como 65 vulnerabilidades.
- Foi confirmada, porém, uma exposição concreta na função `ibnm_ebd_resumo()`: ela é `SECURITY DEFINER`, aceita execução por `anon` e devolve IDs das salas ativas, contagem de alunos e nomes dos professores ativos. A consulta não exige `auth.uid()`; portanto, a política RLS das tabelas subjacentes não protege esse retorno. Antes da homologação, confirmar se a divulgação pública dos nomes de professores foi intencional e, se não for, corrigir por revogação de EXECUTE para anon ou por validação de sessão/permissão, após teste dos consumidores.
- `ibnm_dashboard()` também aceita EXECUTE por `anon`, mas a condição atual retorna objeto vazio quando não há identidade autenticada. Para usuários autenticados com a seção legada `secretaria` ou `financeiro`, a função entrega um único agregado que inclui ofertas/valores financeiros e métricas de outras áreas. Isso cria escopo mais amplo do que uma matriz de acesso por setor; dividir os indicadores por permissão antes de liberar delegações de secretaria.
- `ibnm_salvar_acessos()` não aceita EXECUTE por `anon` e valida `ibnm_e_principal()` antes de alterar delegações. A função `ibnm_e_principal()` também não aceita EXECUTE por `anon`.

### 13.2 Privilégios de tabela que RLS não neutraliza

Consulta ao catálogo PostgreSQL encontrou 104 tabelas com RLS habilitada. Em 92 delas, `anon` e `authenticated` têm privilégio de `TRUNCATE`; em 92, `anon` também tem `DELETE`, e em 93 `authenticated` tem `DELETE`. RLS não filtra `TRUNCATE`; por isso, esse privilégio não deve ser considerado protegido pelas policies de linha. A API REST comum não expõe uma operação TRUNCATE, mas os GRANTs são excessivos e devem ser saneados em uma migração controlada, após inventário dos consumidores e validação de dependências. Não executar revogação em lote no banco compartilhado.

### 13.3 Isolamento do MM IBNM

- `ibnm_louvor` e `ibnm_setlists` continuam com RLS habilitada, mas sem FORCE RLS e com GRANTs amplos para `anon` e `authenticated`, inclusive `TRUNCATE`.
- A policy de leitura de `ibnm_louvor` permite registros ativos a usuários autenticados; a policy de leitura de `ibnm_setlists` usa condição `true` para autenticados. Assim, o bloqueio de menu/rota no frontend não representa isolamento de dados no banco.
- Estes objetos pertencem ao escopo compartilhado com o MM IBNM. Não alterar sem identificação formal de propriedade e autorização específica.

### 13.4 Estruturas existentes que podem ser duplicadas

- A tabela `ibnm_documentos` já existe, está vazia na leitura anterior, tem campos `tipo`, `nome`, `dados`, `texto`, autor e data, RLS habilitada e policy para `secretaria`. A migração 17 cria `ibnm_secretaria_documentos_emitidos`, com numeração, cancelamento e validade. Antes de aplicar, decidir formalmente entre estender a estrutura existente ou manter dois catálogos com finalidades claramente distintas.
- `ibnm_ebd_relatorios` também já existe, com RLS e policy para EBD/professor. A migração 18/19 acrescenta indicadores que consultam outras tabelas, sem incorporar explicitamente esses relatórios. Mapear o uso atual para evitar um segundo fluxo de relatórios desconectado.

### 13.5 Revisão estática das migrações 16–19

- As quatro migrações estão delimitadas por `BEGIN`/`COMMIT`; as tabelas novas usam prefixo `ibnm_`; não foi identificado `DROP TABLE` nem comando de exclusão em massa no conteúdo revisado.
- Migrações 16, 17 e 19 habilitam RLS, revogam privilégios de tabela de `anon`/ `authenticated` e concedem CRUD apenas a `authenticated`; migração 18 usa `SECURITY INVOKER` e não concede execução a `anon`.
- `CREATE TABLE IF NOT EXISTS` e `CREATE INDEX IF NOT EXISTS` tornam partes do script repetíveis, mas não validam se uma tabela preexistente tem todas as colunas, constraints e tipos esperados. A idempotência é parcial, não substitui teste de schema limpo e de reexecução.
- A migração 17 usa `ON DELETE CASCADE` para presenças/deliberações de assembleias e integrantes de famílias. Se a assembleia/família for excluída, os filhos são apagados; a regra de retenção de registros oficiais deve ser decidida antes da homologação. Atas ligadas à assembleia usam `ON DELETE RESTRICT`.
- As novas tabelas de documentos oficiais, atas, atendimento, infantil, visitação e fiscal ainda precisam de desenho de Storage privado. Campos de URL/texto não garantem privacidade do arquivo.

### 13.6 Estado de entrega e bloqueios

- Branch de trabalho verificada: `feat/secretaria-igreja-completa`, SHA `47eff91e5af1fc43a39bda41799ce637883573db`; PR #10 aberta, draft, base `main`.
- GitHub Actions: duas execuções do CI concluídas com sucesso no SHA `47eff91e5af1fc43a39bda41799ce637883573db`.
- A consulta de Vercel não encontrou projeto vinculado ao repositório/commit; a URL Preview anteriormente comentada pelo bot não foi confirmada como deployment atual.
- Migrações 16–19 continuam pendentes no Supabase; não foram executadas.
- Bloqueios prioritários: exposição de `ibnm_ebd_resumo()` para anônimo; GRANTs de TRUNCATE em tabelas com RLS; isolamento de `ibnm_louvor`/`ibnm_setlists`; escopo agregado de `ibnm_dashboard()`; decisão sobre `ibnm_documentos`; testes reais de autorização por perfil.
- Nenhuma correção de banco foi aplicada. O avanço desta auditoria não autoriza merge, deploy ou alteração do MM IBNM.


## 14. Verificação dos consumidores e políticas da EBD (30/12/2026)

Revisão adicional do frontend e do catálogo Supabase, em modo somente leitura.

### 14.1 RPCs e consumidores localizados

- `ibnm_ebd_resumo()` é `SECURITY DEFINER`, aceita `EXECUTE` de `anon` e retorna sala ativa, quantidade de alunos ativos e nomes dos professores ativos. A consulta não faz verificação de autenticação; `ibnm_tem_secao('ebd')` apenas amplia a consulta para salas inativas de quem tem permissão.
- Não foi encontrado consumidor de `ibnm_ebd_resumo()` no conjunto de páginas e bibliotecas frontend revisado. A tela pública da EBD consulta diretamente `ibnm_ebd_salas` com filtro `ativo=true` e matrículas do usuário autenticado; a tela de sala usa `ibnm_ebd_gestor` e `ibnm_ebd_buscar_perfis`. Portanto, não há justificativa identificada no frontend atual para a RPC de resumo permanecer pública. Confirmar consumidores externos/legados antes de alterar o GRANT.
- `ibnm_ebd_gestor(p_sala)` e `ibnm_ebd_professor(p_sala)` também aceitam EXECUTE de `anon`, mas retornam booleano derivado de `auth.uid()`; sem identidade autenticada, a verificação de professor não encontra vínculo. Ainda assim, restringir RPCs a authenticated é a opção de menor exposição se não houver consumidor público.
- `ibnm_ebd_buscar_perfis(p_busca)` não permite EXECUTE anônimo e exige `ibnm_tem_secao('ebd')`, limitando a busca a 15 resultados e a nomes de perfis.

### 14.2 Políticas RLS da EBD

- As quatro tabelas `ibnm_ebd_salas`, `ibnm_ebd_matriculas`, `ibnm_ebd_aulas` e `ibnm_ebd_presencas` têm RLS habilitada, mas FORCE RLS desabilitado.
- Salas: leitura por `anon` e `authenticated` de salas ativas; gestão por `authenticated` com `ibnm_tem_secao('ebd')`.
- Matrículas: leitura pelo próprio titular (`user_id = auth.uid()`) ou gestor; gestão por professor/gestor conforme `ibnm_ebd_gestor`.
- Aulas: leitura por gestor ou membro da sala; escrita por gestor.
- Presenças: leitura pelo titular da matrícula ou gestor; escrita por gestor de aula e vínculo na mesma sala.
- A tela de administração de indicadores chama `ibnm_indicadores_gerais()`, que é `SECURITY DEFINER`, não aceita EXECUTE anônimo e exige `ibnm_is_adm()`. Não é o mesmo RPC amplo `ibnm_dashboard()`.

### 14.3 Conclusão operacional

O achado da RPC `ibnm_ebd_resumo()` permanece como exposição de dados de professores a anônimos, sem consumidor frontend identificado. Não alterei GRANTs ou policies; confirmar se existe consumidor legado externo e, em seguida, preparar correção pontual com teste de regressão. A leitura pública de salas ativas é uma política separada e deve ser avaliada conforme o conteúdo público que a igreja deseja divulgar.


## 15. Lacuna de homologação automatizada (30/12/2026)

- O workflow `.github/workflows/ibnm-ci.yml` executa Node 22, `npm ci`, `npm run lint` e `npm run build`.
- O `web/package.json` declara somente scripts `dev`, `build`, `start` e `lint`; não há script de teste automatizado.
- A árvore do branch não contém arquivos reconhecíveis de testes unitários, integração ou E2E (Playwright/Cypress/Jest/Vitest).
- Logo, CI verde comprova lint e compilação de produção, mas não comprova autorização real, isolamento entre áreas, fluxos de cadastro/edição, retenção de documentos, integridade das atas ou comportamento mobile.
- Antes de homologação, criar uma suíte mínima com usuários/fixtures de teste isolados: ADM principal, ADM delegado por área, membro sem delegação, visitante/anon e professor EBD; testar acesso permitido/negado no frontend e diretamente no Supabase (RLS/RPC), além de regressões dos fluxos principais. Não executar estes testes contra dados reais de produção.
- Execuções recentes: SHA `a1688988247985491465542765aa4e96856e5981` concluiu duas verificações CI com sucesso; no SHA atual `4c5837ac22d69ed90cf2c1aa5479482928c9f9c3`, a execução `52747043434` estava em andamento no momento da consulta.

# Secretaria IBNM — etapa 3: relatórios e documentos imprimíveis

Data: 29/12/2026  
Branch: `feat/secretaria-igreja-completa`

## Relatórios por área

Foi criada a rota `/admin/relatorios`, disponível ao ADM principal e aos usuários secundários que tenham pelo menos uma das áreas liberadas.

- Mostra apenas indicadores correspondentes às permissões da conta.
- Métricas agregadas de Ação Social, Patrimônio, Ministério Infantil, Atas, Documentos, Protocolo, Processos eclesiásticos, Famílias, Revistas EBD e atividades ministeriais.
- Exportação CSV com apenas os indicadores visíveis para o usuário.
- Impressão da página para salvar em PDF pelo navegador.
- Cada cartão leva a um recurso que o usuário realmente pode abrir.

A função `ibnm_secretaria_indicadores()` é `SECURITY INVOKER`, tem EXECUTE concedido a `authenticated` e depende da RLS das tabelas. A migração 18 deve ser aplicada somente depois das migrações 16 e 17, em homologação.

## Documentos e atas imprimíveis

- Documentos oficiais têm ação **Imprimir / PDF** na listagem.
- Atas têm ação **Imprimir / PDF** na listagem.
- As páginas imprimíveis usam a identificação configurada atualmente: Igreja Batista em Nova Metrópole (IBNM), Caucaia/CE.
- O navegador abre a impressão e permite salvar como PDF.
- Documentos cancelados não aparecem com ação normal de impressão e recebem marcação de cancelamento caso a página seja aberta diretamente.
- Atas aprovadas são marcadas como aprovadas; rascunhos e revisões são identificados.

**Limite desta etapa:** o PDF é produzido pelo diálogo de impressão do navegador. Ainda não existe geração de arquivo PDF no servidor, assinatura digital, QR de validação, armazenamento privado automático ou numeração por série/ano.

## Segurança e dados

- Relatórios retornam somente contagens e agregados; não incluem nomes, telefones, endereços ou texto de atas.
- A visibilidade de cartões usa as mesmas permissões da Central administrativa.
- A função SQL é executada como invocador e respeita RLS.
- A auditoria adicional do Supabase identificou 39 RPCs `SECURITY DEFINER` invocáveis por `anon`; não foram alteradas em lote. O relatório de auditoria registra a triagem e a necessidade de revisão individual.
- Nenhuma migração foi aplicada ao banco e nenhum dado foi modificado.

## Arquivos

- `sql/18-indicadores-secretaria.sql`
- `web/src/app/admin/relatorios/page.tsx`
- `web/src/app/admin/documentos-oficiais/[id]/imprimir/page.tsx`
- `web/src/app/admin/atas/[id]/imprimir/page.tsx`
- `web/src/app/admin/layout.tsx`
- `web/src/app/admin/page.tsx`
- `web/src/lib/admin-recursos.ts`

## Pendências seguintes

1. Geração real de PDF no servidor com modelos oficiais e armazenamento privado.
2. QR/código de validação e assinatura dos responsáveis.
3. Numeração sequencial por tipo, série e ano, com controle de concorrência.
4. Filtros de período e exportação detalhada por relatório.
5. Vínculo familiar ao rol de membros por uma visão mínima e segura, sem expor a ficha inteira.
6. Matriz de permissões por ação e aprovação em duas etapas para registros sensíveis.
7. Homologação das migrações 16, 17 e 18 com usuários de cada perfil, antes de qualquer implantação.

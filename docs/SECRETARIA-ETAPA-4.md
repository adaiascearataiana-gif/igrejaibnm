# Etapa 4 — Acolhimento, cuidado, diaconia, Conselho Fiscal e gestões

Data: 29/12/2026  
Branch: `feat/secretaria-igreja-completa`

## Recursos preparados

### Recepção
- Cadastro de visitantes e data da primeira visita.
- Origem do contato, bairro, responsável, próxima ação e situação do acompanhamento.
- Telefone/e-mail condicionados ao consentimento explícito de contato.
- Escalas de recepção com equipe, horário, função e responsável.

### Visitação
- Agenda domiciliar, hospitalar, telefônica e online.
- Responsável, equipe, status, retorno e próxima ação.
- Observações restritas e orientação para não armazenar diagnósticos ou detalhes íntimos.
- Acesso delegado independente em `area:visitacao`.

### Diaconia
- Escalas por culto/evento, horário, função e setor.
- Solicitações de apoio, prioridade, responsável, encaminhamento e retorno.
- Dados separados e protegidos por `area:diaconia`.

### Conselho Fiscal
- Prestações de contas por competência e período.
- Receitas, despesas e saldo calculado no banco.
- Situação de análise, documentos de suporte e responsável.
- Pareceres favoráveis, com ressalvas ou desfavoráveis; recomendações e documentos.
- Área `area:fiscal` separada do Financeiro: não concede leitura automática de ofertas ou lançamentos.

### Ministério de Homens e Ministério de Mulheres
Cada ministério tem recursos próprios e independentes:
- Diretoria, cargos e composição de cada mandato.
- Situação de titulares, substitutos, afastados e mandatos encerrados.
- Planejamento e registros de gestão.
- Homens: encontros, estudos, discipulado, mentoria, paternidade/família, evangelismo, retiros, ação solidária e formação de liderança.
- Mulheres: encontros, estudos, discipulado, mentoria, acolhimento, maternidade/família, retiros, ação solidária e formação de liderança.
- Participantes previstos/presentes, orçamento, resultados e observações.
- RLS filtra as linhas pelo setor `homens` ou `mulheres`.

### Patrimônio — conferência física
- Relação com o bem cadastrado.
- Data e responsável pela conferência.
- Local e estado encontrados.
- Registro de divergência, justificativa e foto.
- Histórico de conferências sem alterar automaticamente o inventário mestre.

## Música e MM IBNM
O módulo de música permanece deliberadamente fora desta plataforma. Os recursos legados de louvor e setlists são preservados, mas removidos do menu público “Explorar”, bloqueados na Central e nas rotas administrativas; as rotas antigas exibem somente um aviso informativo. A integração futura está documentada como atalho/API segura, sem duplicação de dados ou alterações no projeto MM IBNM.

## Migração 19
Arquivo: `sql/19-recepcao-visitacao-diaconia-fiscal-gestoes-inventario.sql`

- Cria tabelas próprias com prefixo `ibnm_`.
- RLS habilitada e acesso concedido somente a `authenticated` com política por área.
- Registros sensíveis separados; auditoria aplicada.
- Indicadores agregados adicionais usam `SECURITY INVOKER` e respeitam RLS.
- Não foi aplicada ao Supabase. Consulta somente leitura confirmou que as novas tabelas ainda não existem e que a última migração registrada continua sendo `ibnm_avisos_escalas`.

## Validação
- GitHub Actions `IBNM CI` executou instalação, lint e build de produção.
- A PR permanece aberta e em rascunho.
- Nenhuma alteração de produção, merge, migração ou alteração no MM IBNM foi realizada.

## Próximas etapas
1. Aguardar CI final do último SHA e preview Vercel.
2. Revisar políticas RLS e fluxos com usuários de cada setor.
3. Homologar migrações 16–19 em ambiente de teste, após backup.
4. Criar relatórios detalhados por área, com filtros de período.
5. Prosseguir com Infraestrutura/Zeladoria, Eventos/Logística, Segurança/Primeiros Socorros, Transporte, Cozinha/Hospitalidade e Arquivo/Memória.

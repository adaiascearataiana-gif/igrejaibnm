# Plano de evolução — Secretaria e Administração IBNM

Branch: `feat/secretaria-igreja-completa`
Base inicial: `main`
Objetivo: ampliar o IBNM 3.3 com uma central administrativa e secretaria eclesiástica completa, preservando os módulos atuais e os dados existentes.

## Regras de segurança e compatibilidade

1. Não apagar, renomear ou alterar tabelas existentes sem análise de dependências e plano de migração reversível.
2. O Supabase é compartilhado com o MM IBNM. Novos objetos devem usar prefixo `ibnm_`; não alterar tabelas sem prefixo, Auth compartilhado, buckets ou funções do outro app.
3. Novas migrações devem ser aditivas, numeradas após a última migração existente e idempotentes quando possível.
4. RLS obrigatória em toda tabela com dados pessoais, pastorais, financeiros ou administrativos. Privilégio mínimo por função e congregação.
5. Documentos sensíveis devem usar Storage privado, URLs assinadas e trilha de auditoria; não expor dados pessoais em logs.
6. Não executar SQL em produção, alterar credenciais, publicar ou mesclar na `main` sem revisão, backup e homologação.
7. Toda operação crítica deve registrar ator, data/hora, ação, entidade e justificativa, sem registrar segredos.
8. Interface responsiva, acessível, com confirmação em exclusões e estados vazios/carregamento/erro.

## Mapa funcional proposto

### A. Secretaria e cadastro de membros
- Cadastro completo e ficha individual: nome civil/social, contatos, endereço, nascimento, estado civil, família, foto opcional e observações com acesso restrito.
- Situação eclesiástica configurável: visitante, congregado, membro, transferido, desligado, falecido; datas, motivo, igreja de origem/destino e documentos.
- Recepção de visitantes e integração com acompanhamento pastoral, sem converter automaticamente em membro.
- Recepção e triagem de pedidos de membresia, batismo, transferência, reconciliação e desligamento.
- Histórico de participação, ministérios e funções, com consentimento e controles de privacidade.
- Busca, filtros, importação validada, detecção de duplicidades e exportação autorizada.

### B. Atas, assembleias e documentos oficiais
- Cadastro de assembleias ordinárias/extraordinárias, convocação, pauta, quórum, presenças, mesa diretora e deliberações.
- Editor de atas com numeração sequencial por série/ano, rascunho, revisão, aprovação, assinaturas e versão final imutável.
- Anexos, lista de presença, edital/convocação, resoluções, estatuto e regimento.
- Livro de atas digital, pesquisa por data/assunto/número e exportação PDF.
- Retificação por termo complementar, nunca sobrescrita silenciosa de ata aprovada.

### C. Cartas, declarações e certidões
- Modelos configuráveis: declaração de membro, transferência, apresentação, batismo, casamento, recomendação, frequência e outros autorizados.
- Numeração, emissão, responsável, assinatura, validade, segunda via e registro de cancelamento.
- Geração PDF com identidade visual da igreja e validação por código/QR quando apropriado.

### D. Revistas, EBD e ensino
- Catálogo de revistas por editora, faixa etária, classe, trimestre, ano, tema, ISBN/edição, quantidade e estoque.
- Controle de entrada, distribuição por classe/professor/aluno, devoluções, perdas e inventário.
- Planejamento trimestral, classes, professores, matrículas, frequência, lições e relatórios.
- Arquivo digital de materiais apenas quando a igreja possuir direito de uso; metadados e links não substituem licenças.

### E. Relatórios e indicadores
- Rol de membros por situação, entradas/saídas, aniversariantes e famílias.
- Visitantes e acompanhamento, batismos, transferências e processos pendentes.
- Frequência por culto, classe, evento e período; escalas e participação ministerial.
- Relatórios de assembleias, atas, documentos emitidos e revistas/estoque.
- Painéis por período com filtros e exportação PDF/CSV, respeitando RLS.
- Indicadores agregados por padrão; dados individuais somente a usuários autorizados.

### F. Agenda institucional e comunicação
- Calendário de assembleias, reuniões, cursos, batismos, recepção de membros e prazos.
- Convocações e avisos com confirmação de leitura quando necessário.
- Modelos de comunicados e correspondências, registro de envio e destinatários.
- Integração com agenda existente sem duplicar eventos.

### G. Patrimônio, correspondências e protocolo
- Protocolo de documentos recebidos/enviados, número, origem/destino, assunto, responsável, prazo e anexos.
- Inventário patrimonial básico, localização, responsável, estado e movimentações.
- Solicitações internas, encaminhamentos, tarefas e prazos da secretaria.

### H. Governança, acesso e conformidade
- Perfis: administrador geral, secretário(a), auxiliar, pastor/liderança, tesouraria, professor EBD, líder de classe e consulta.
- Permissões granulares por módulo e ação; dados pastorais e financeiros segregados.
- Aprovação em duas etapas para atos sensíveis, quando configurado.
- Auditoria, retenção, exportação, correção e descarte conforme política aprovada e LGPD.
- Consentimentos, finalidade, minimização de dados e canal para solicitações dos titulares.

## Sequência de implementação

**Fase 0 — Auditoria (primeiro):** inventariar rotas, componentes, tabelas `ibnm_*`, migrações, RLS, Storage, funções, permissões e testes existentes. Confirmar a última migração aplicada; não presumir que arquivos SQL foram executados.

**Fase 1 — Fundação da secretaria:** navegação, permissões, auditoria, componentes comuns, catálogo de documentos e configurações da secretaria.

**Fase 2 — Membros:** fichas, status eclesiásticos, processos, visitantes, famílias, deduplicação e importação segura.

**Fase 3 — Assembleias e atas:** convocações, presença/quórum, pautas, deliberações, editor, aprovação e livro de atas.

**Fase 4 — Documentos oficiais:** modelos, numeração, PDF, assinaturas e validação.

**Fase 5 — EBD e revistas:** classes, matrícula, frequência, lições, catálogo e estoque.

**Fase 6 — Relatórios:** painéis, relatórios filtráveis e exportações com controle de acesso.

**Fase 7 — Protocolo e patrimônio:** correspondências, tarefas, prazos e inventário.

**Fase 8 — Homologação e lançamento:** testes automatizados, RLS com usuários de cada perfil, migração em ambiente de teste, backup, plano de rollback, homologação da igreja e publicação controlada.

## Critérios de aceite por módulo

- Fluxos completos de criar, consultar, editar, cancelar/arquivar e exportar, conforme a natureza do registro.
- Validação de campos e prevenção de duplicidade.
- RLS testada com usuários autorizados e não autorizados.
- Auditoria das ações críticas.
- Testes de responsividade e acessibilidade.
- Nenhuma regressão nos módulos atuais: Bíblia, rádio, agenda, comunidade, escalas, EBD já existente, cursos, eventos e login.
- Documentação de migração, permissões, operação e recuperação.

## Decisões que exigem validação da igreja

- Categorias oficiais de situação eclesiástica e documentos emitidos.
- Quem pode aprovar atas, transferências, batismos e desligamentos.
- Política de guarda e acesso a atas, fichas e documentos pastorais.
- Modelo de numeração oficial, assinaturas e quórum previsto no estatuto.
- Regras de estoque, cobrança e distribuição de revistas.
- Prazos de retenção e base legal/finalidade para cada dado pessoal.

Este documento é um plano de produto e engenharia. Não representa confirmação de que funcionalidades, migrações ou controles já estejam implementados.

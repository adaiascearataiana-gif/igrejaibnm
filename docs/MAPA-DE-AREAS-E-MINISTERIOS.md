# Mapa de áreas e ministérios — Plataforma IBNM

## Princípios de produto

- Cada setor tem identidade visual, nome, descrição, cadastros e indicadores próprios.
- O ADM principal tem acesso global.
- O ADM principal concede a cada ADM secundário somente as áreas necessárias.
- A permissão é aplicada na interface e reforçada por RLS no Supabase.
- Dados pastorais, familiares, infantis, diaconais e de assistência são separados e restritos.
- Novas tabelas e funções exclusivas usam o prefixo `ibnm_`; o projeto MM IBNM não pode ser alterado por esta evolução.

## Setores ativos/preparados nesta plataforma

### Governança e administração
- Secretaria e rol de membros.
- Assembleias, convocações, presenças, quórum, deliberações e atas.
- Documentos oficiais, protocolo e processos eclesiásticos.
- Cadastro de famílias e vínculos.
- Financeiro administrativo.
- Conselho Fiscal: prestações por competência, conferência, pareceres, ressalvas e recomendações. Não substitui a contabilidade oficial.

### Acolhimento e cuidado
- Recepção: visitantes, consentimento de contato, retorno e integração.
- Escalas de recepção e equipes.
- Visitação: domiciliar, hospitalar, telefone e online, com agenda, responsável e retorno.
- Cuidado pastoral e oração.
- Diaconia: escalas, Ceia, cerimônias, apoio e encaminhamentos.
- Ação Social: projetos, atendimentos e doações.

### Ministérios e formação
- Ministério Infantil: turmas, crianças, responsáveis, autorizações e frequência.
- EBD: salas, classes, frequência, revistas e estoque.
- Homens: diretoria por mandato, cargos, planejamento, encontros, estudo bíblico, discipulado, mentoria, paternidade, evangelismo, retiros e ações solidárias.
- Mulheres: diretoria por mandato, cargos, planejamento, encontros, estudo bíblico, discipulado, mentoria, acolhimento, maternidade, retiros e ações solidárias.
- Jovens, Missões, Evangelismo, Famílias, Comunicação e Intercessão.
- Voluntariado e escalas gerais.

### Patrimônio e operação
- Inventário de bens, equipamentos, imóveis e mobiliário.
- Código patrimonial, localização, responsável, conservação e movimentações.
- Conferência física por ciclo, divergências e registro fotográfico.
- Manutenção e baixas devem ser rastreadas sem apagar o histórico.

### Conteúdo e comunicação
- Eventos, avisos, devocionais, mensagens, cursos, rádio e notificações.
- Comunicação institucional e álbuns.

## Ministério de Música — fora desta plataforma

O MM IBNM é a aplicação exclusiva de música. Repertório, cifras, setlists, escalas musicais, ensaios, músicos e materiais ficam fora do menu e do acesso administrativo desta plataforma. Os recursos antigos são preservados para não apagar dados, mas bloqueados na Central, no menu público “Explorar” e nas rotas de repertório, que exibem um aviso informativo. A integração futura será apenas um atalho/API segura, sem duplicar cadastros, banco ou arquivos.

## Outras áreas recomendadas para uma próxima fase

1. **Infraestrutura e Zeladoria:** chamados de manutenção, limpeza, salas, climatização, elétrica, hidráulica, fornecedores, prazos e custos.
2. **Eventos e Logística:** checklist de montagem, equipes, salas, equipamentos, alimentação, transporte e encerramento.
3. **Segurança e Primeiros Socorros:** escalas, contatos de emergência, registro mínimo de ocorrências e plano de evacuação, com acesso muito restrito.
4. **Transporte:** viagens, veículos, motoristas, rotas, capacidade, manutenção e autorização.
5. **Cozinha e Hospitalidade:** escalas, compras, estoque, refeições e eventos.
6. **Arquivo e Memória da Igreja:** documentos históricos, fotografias, atas antigas, publicações e indexação.
7. **Capacitação de Líderes:** trilhas, formação, certificações internas e acompanhamento de novos líderes.

Essas áreas são sugestões de expansão, não devem ser consideradas implementadas até que tenham recursos, migração, interface, RLS e homologação.

## Migração e validação

- Migrações 16, 17 e 18: expansão inicial, Secretaria e indicadores.
- Migração 19: recepção, visitação, diaconia, Conselho Fiscal, gestões de Homens e Mulheres e conferência física do inventário.
- Nenhuma migração é aplicada automaticamente.
- Antes de qualquer ativação: backup, homologação com perfis distintos, teste de RLS, auditoria e rollback.

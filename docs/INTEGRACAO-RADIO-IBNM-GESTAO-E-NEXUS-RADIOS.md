# Integração arquitetural — Rádio IBNM, Gestão IBNM e NEXUS Rádios

Status: contrato arquitetural inicial para revisão. Não representa serviço de streaming implantado nem integração de produção.

## 1. Decisão de produto

- **Rádio IBNM** é um módulo institucional operado dentro da **Gestão IBNM**. Não é um produto SaaS independente para a igreja.
- **Gestão IBNM** é o sistema interno da Igreja Batista em Nova Metrópole. Mantém a operação, a administração e os dados próprios da rádio da igreja.
- **NEXUS Rádios** é uma linha comercial futura e separada, destinada a outras emissoras/organizações. Pode reutilizar componentes genéricos e aprendizados técnicos da Rádio IBNM, mas não compartilha dados operacionais, credenciais, arquivos, playlists, ouvintes ou configurações.
- O **NEXUS HUB** poderá controlar catálogo, licença, assinatura e entitlement do produto comercial NEXUS Rádios. Não será o banco operacional das estações.

## 2. Evidência já existente na Gestão IBNM

O repositório já contém as migrações históricas da rádio:
- `sql/02-radio.sql`: estrutura para músicas, playlists, itens, grade, pedidos, ouvintes e histórico de faixas; funções de contagem/estatística; bucket de áudio e configuração inicial desligada.
- `sql/07-radio-central.sql`: configuração isolada da rádio, função de gravação com validação de campos e URLs HTTPS, fuso horário e playlist; seção `area:radio-config` e políticas para capas.

A migração 07 também separa a gravação das configurações gerais da igreja da configuração da rádio. Isso é uma base de integração existente no sistema institucional, não prova de que a transmissão esteja operando.

## 3. Fronteiras funcionais

### Gestão IBNM / Rádio IBNM
- Painel administrativo da rádio dentro da Gestão IBNM.
- Biblioteca musical, playlists, grade, pedidos, histórico e estatísticas da estação da igreja.
- Player público responsivo integrado à experiência institucional.
- Configuração de transmissão e status da estação.
- A Gestão IBNM permanece a origem de identidade, administração e dados da igreja.

### NEXUS Rádios
- Cadastro de organizações/emissoras como tenants comerciais independentes.
- Cada estação possui configuração, credenciais, biblioteca, playlists, programação, estatísticas e políticas próprias.
- Licença e entitlements são verificados pelo serviço comercial NEXUS, sem transferir para o HUB o conteúdo operacional da estação.
- Operadores e administradores são vinculados à organização contratante; não há papel global implícito.
- Uma futura migração de componentes deve ocorrer por interfaces documentadas, não por cópia de dados da Rádio IBNM.

## 4. Interfaces futuras

1. **Player público:** endpoint somente de leitura para estado da estação, URL pública do stream, faixa atual e metadados permitidos.
2. **Painel de operação:** endpoints autenticados para playlists, grade, biblioteca e configurações, sempre com escopo da estação.
3. **Motor de streaming:** AzuraCast/Liquidsoap/Icecast ou provedor equivalente, isolado da interface web. A escolha final depende de capacidade, disponibilidade e custo.
4. **Entitlement comercial:** NEXUS Rádios consulta o HUB por uma credencial de serviço específica da organização/produto/ambiente; resposta mínima de capacidade e estado, sem expor dados de cobrança.
5. **Observabilidade:** métricas de disponibilidade, ouvintes, atraso, falhas e saúde do stream por estação; logs sem tokens ou dados pessoais desnecessários.

Nenhum endpoint, URL de streaming, provedor, SLA ou contrato de integração é considerado ativo por este documento.


## 4.1 Contrato mínimo proposto para o player público

Como contrato futuro de leitura, o player poderá consumir um recurso por estação com apenas:
- identificador público/slug da estação;
- nome de exibição;
- estado normalizado (`offline`, `live` ou `automated`);
- URL pública HTTPS do stream, quando disponível;
- faixa atual (título e artista), quando conhecida;
- instante da última atualização em ISO 8601.

O contrato não deve expor URL administrativa, endereço interno, credencial, token, chave de API, caminho privado de arquivo ou dados de cobrança. O estado `offline` deve ser representável sem URL de stream. Este é um desenho de interface, não um endpoint implementado.

## 5. Observação de permissões existentes

Na migração `sql/02-radio.sql`, as operações administrativas sobre músicas, playlists, itens, grade e arquivos usam `ibnm_is_adm()`. A migração `sql/07-radio-central.sql` introduz `area:radio-config` para configurações e capas. Não presumir que a permissão de configuração já concede administração de toda a biblioteca/grade. Qualquer evolução desse modelo depende de revisão funcional e de autorização específica; este documento não altera permissões nem políticas.

## 6. Separação e proteção de dados

- Não compartilhar banco, bucket, diretório de áudio, credenciais de streaming ou tokens entre Rádio IBNM e NEXUS Rádios.
- Não copiar músicas ou gravações da igreja para clientes comerciais sem autorização e comprovação de direitos.
- Não expor chaves do AzuraCast, Icecast ou provedor no navegador.
- Credenciais de integração devem ser por estação, ambiente e finalidade, com rotação e revogação.
- O player público recebe apenas dados públicos; funções de operação exigem autenticação e escopo da estação.
- O NEXUS HUB armazena somente o necessário ao controle comercial, auditoria e medição, não o conteúdo de áudio ou a programação operacional.

## 7. Fases propostas

1. Confirmar o fluxo funcional da rádio dentro da Gestão IBNM e mapear telas/rotas existentes.
2. Homologar as migrações já existentes em banco descartável, sem aplicar em produção.
3. Definir o contrato do player público e o estado de transmissão.
4. Escolher e dimensionar o serviço de streaming em ambiente de teste.
5. Validar direitos de execução e distribuição do catálogo musical.
6. Preparar a arquitetura multi-tenant de NEXUS Rádios em repositório e ambiente separados.
7. Integrar entitlement do HUB somente depois de definidos identidade, membership e contrato de API.

## 8. Estado atual e limites

- O README do repositório `radioonline` declara a fase inicial de documentação e que ainda não existe transmissão funcional hospedada.
- A Gestão IBNM já contém migrações de dados/configuração da rádio, mas isso não comprova que tenham sido aplicadas nem que exista um servidor de streaming ativo.
- A tentativa anterior de escrita no repositório `radioonline` retornou HTTP 403. Esta entrega é preparada no repositório da Gestão IBNM, onde há acesso de escrita, sem tentar contornar ou alterar permissões do repositório Rádio.
- Nenhuma migration foi aplicada, nenhum banco foi conectado, nenhuma credencial foi criada e nenhum serviço foi implantado.


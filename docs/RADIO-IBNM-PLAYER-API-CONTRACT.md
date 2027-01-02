# Rádio IBNM — contrato do player público e API

Status: contrato implementado em branch isolada, aguardando CI aplicável e revisão. O player e o painel já existem no código da Gestão IBNM; o endpoint público e o consumo pelo player foram adicionados nesta PR, ainda sem deploy.

## 1. O que já existe no código

- Player público: `web/src/app/radio/page.tsx`, rota `/radio`.
- Motor determinístico de programação: `web/src/lib/radio-motor.ts`; calcula faixa atual, posição, próxima faixa, histórico e grade a partir do relógio e do fuso configurado.
- Estado global e áudio: `web/src/hooks/useRadio.tsx`; mantém um único elemento de áudio, sincroniza reprodução, controla pausa/temporizador/Media Session, atualiza ouvintes e registra faixas tocadas.
- Fonte de configuração: `web/src/hooks/useApp.tsx` e `web/src/lib/config.ts`; a configuração pública da igreja contém o bloco `radio`.
- Painel administrativo: `web/src/app/admin/radio/page.tsx`; apresenta indicadores, recursos e configurações.
- Dados operacionais: tabelas `ibnm_radio_musicas`, `ibnm_radio_playlists`, `ibnm_radio_playlist_itens`, `ibnm_radio_grade`, `ibnm_radio_pedidos`, `ibnm_radio_ouvintes` e `ibnm_radio_tocadas`.
- Configuração da rádio: RPC `ibnm_salvar_config_radio(jsonb)`, criada por `sql/07-radio-central.sql`.

Antes desta PR, o player carregava músicas, playlists, itens e grade diretamente do Supabase pelo cliente público, mantendo cache local e atualização periódica. Nesta branch foi criado o handler GET e o hook passou a consumi-lo. A leitura direta do catálogo foi removida: em falha da API, o player conserva somente o cache já disponível e não consulta as tabelas diretamente.

## 2. Contrato HTTP proposto

### GET /api/v1/radio/public

Endpoint público, somente leitura, sem sessão administrativa e sem receber identificador de usuário.

Resposta 200:

```json
{
  "schemaVersion": 1,
  "station": {
    "slug": "ibnm",
    "name": "Rádio IBNM",
    "slogan": "Louvor e palavra 24 horas",
    "state": "automated",
    "mode": "playlist",
    "streamUrl": null,
    "coverUrl": null,
    "message": "Ouça a rádio da igreja onde estiver.",
    "timezone": "America/Fortaleza",
    "updatedAt": "2027-01-01T12:00:00Z"
  },
  "catalog": {
    "tracks": [],
    "playlists": [],
    "playlistItems": [],
    "schedule": []
  }
}
```

Estados:
- `offline`: rádio desativada; `streamUrl` obrigatoriamente `null`.
- `live`: transmissão externa ativa; `streamUrl` contém URL HTTPS pública.
- `automated`: programação automática; `streamUrl` é `null` e o catálogo contém somente os itens públicos ativos.

Campos de catálogo:
- `tracks`: `id`, `title`, `artist`, `album`, `category`, `audioUrl`, `coverUrl`, `durationSeconds`.
- `playlists`: `id`, `name`, `shuffle`.
- `playlistItems`: `id`, `playlistId`, `trackId`, `order`.
- `schedule`: `id`, `title`, `host`, `weekday`, `startsAt`, `endsAt`, `playlistId`.

Não retornar linhas completas de `ibnm_config`, perfis, pedidos, sessões de ouvintes, dados de autenticação, chaves de serviço ou configurações administrativas.

### Erros

- `503 radio_unavailable`: fonte pública temporariamente indisponível; resposta sem detalhes internos.
- `404 station_not_found`: reservado para a futura versão multiestação.
- Nunca incluir stack trace, SQL, nomes internos de credenciais ou tokens no corpo público.

Cabeçalhos propostos: `Content-Type: application/json`; cache público curto, por exemplo `Cache-Control: public, max-age=15, stale-while-revalidate=30`. A resposta `offline` pode usar cache ainda menor para refletir desligamento rapidamente.

## 3. Mapeamento banco → contrato

| Origem atual | Campos públicos permitidos |
|---|---|
| `ibnm_config.valor->radio` | nome, slogan, ativa→state, modo, URL HTTPS→streamUrl, capa, mensagem, fuso, atualizadoEm |
| `ibnm_radio_musicas` | id, título, artista, álbum, categoria, URL de áudio, capa, duração; somente `ativo = true` |
| `ibnm_radio_playlists` | id, nome, embaralhar; somente `ativa = true` |
| `ibnm_radio_playlist_itens` | id, playlist_id, musica_id, ordem |
| `ibnm_radio_grade` | id, título, locutor, dia, horas, playlist; somente `ativo = true` |

As migrations 01/02 permitem leitura pública das configurações e das tabelas públicas da rádio, com regras próprias de RLS. A API deve selecionar explicitamente os campos e filtrar os registros ativos; não deve serializar diretamente a linha inteira de configuração.

## 4. Integração incremental no player

1. Implementado `web/src/app/api/v1/radio/public/route.ts`: endpoint somente GET, chave pública, RLS existente e seleção explícita de colunas.
2. O handler filtra músicas/playlists/grade ativos e cruza itens de playlist apenas com playlists ativas e músicas ativas; URLs públicas são aceitas somente em HTTPS.
3. O estado `offline` não devolve catálogo; `live` exige URL HTTPS; `automated` devolve catálogo normalizado.
4. `useRadio.tsx` consome `/api/v1/radio/public` e converte o contrato para os tipos do motor atual. A leitura direta do catálogo foi removida; em falha da API, mantém apenas o cache válido e apresenta indisponibilidade, sem fallback de leitura.
5. `radio-motor.ts` permanece puro e continua calculando a faixa no ar de forma determinística.
6. RPCs existentes de contagem e registro de reprodução permanecem no fluxo atual e não fazem parte do endpoint de catálogo.
7. **Risco pendente de exposição da configuração:** `sql/01-base.sql` concede `SELECT` em `ibnm_config` para `anon` e `authenticated` e define `ibnm_config_ler` com `USING (true)`. Portanto, embora esta API retorne apenas `valor.radio`, a linha completa de `ibnm_config.valor` continua consultável diretamente pela Data API pública se essa migration estiver aplicada. A API nova, sozinha, não corrige essa exposição. Antes de alterar a policy, é necessário inventariar os consumidores públicos existentes e separar a configuração pública da configuração administrativa (por exemplo, projeção/view com campos permitidos). Nenhuma policy foi alterada nesta PR.
8. **Telemetria pública ainda sem controles de abuso comprovados:** `sql/02-radio.sql` concede execução a `anon` e `authenticated` para `ibnm_radio_batida(text)`, `ibnm_radio_contagem()` e `ibnm_radio_tocou(uuid)`. As funções de batida e reprodução são `SECURITY DEFINER` e gravam heartbeat/contagem de faixa; no código inspecionado não há limitação por usuário/IP nem deduplicação temporal por sessão. Não revogar anon sem redesenhar o player, pois ele chama essas RPCs; antes de ativar a rádio, definir e testar limites, identidade efêmera/assinatura e idempotência para impedir inflação de ouvintes e reproduções.

Próxima validação: CI TypeScript/Lint/Build, testes de contrato isolados e comparação de catálogo em ambiente descartável/homologação. A remoção do fallback já está implementada nesta branch. A alteração não muda tabelas, policies ou RPCs.

## 5. Fronteira administrativa

- `/admin/radio` continua dentro da Gestão IBNM.
- Configuração da rádio usa `area:radio-config` e RPC `ibnm_salvar_config_radio`.
- Biblioteca, playlists, grade e pedidos mantêm suas permissões próprias; não presumir que administrar configurações libera os demais recursos.
- O endpoint público não aceita operações de escrita. Pedidos de música continuam no fluxo autenticado existente até que exista contrato separado.

## 6. Fronteira NEXUS Rádios

A futura versão comercial será multi-tenant, em repositório/ambiente próprios:
- Identidade da estação e tenant são resolvidos no servidor.
- Cada emissora mantém catálogo, playlists, grade, ouvintes, arquivos e credenciais isolados.
- O HUB fornece apenas entitlement comercial; não recebe áudio, playlist ou dados operacionais.
- A Rádio IBNM não é tenant comercial nem fonte de dados para clientes externos.
- Componentes comuns podem ser reutilizados somente por contrato e sem copiar dados, arquivos ou credenciais.

## 7. Estado e limites

- Player e painel existem no código da Gestão IBNM.
- Handler público e consumo pelo player estão implementados apenas nesta branch; não estão publicados nem foram validados contra ambiente conectado.
- O endpoint usa a chave pública e RLS; não usa service role nem permite escrita.
- A existência de tabelas/migrations no repositório não comprova que a transmissão esteja ativa ou que migrations estejam aplicadas no ambiente atual.
- Nenhuma API foi implantada, migration executada, banco conectado, credencial criada ou URL de stream configurada.
- O repositório `radioonline` continua com bloqueio 403; esta especificação fica no repositório acessível da Gestão IBNM.

# Rádio IBNM — contrato do player público e API

Status: desenho técnico para implementação incremental. O player e o painel já existem no código da Gestão IBNM; a API HTTP descrita aqui ainda não foi implementada.

## 1. O que já existe no código

- Player público: `web/src/app/radio/page.tsx`, rota `/radio`.
- Motor determinístico de programação: `web/src/lib/radio-motor.ts`; calcula faixa atual, posição, próxima faixa, histórico e grade a partir do relógio e do fuso configurado.
- Estado global e áudio: `web/src/hooks/useRadio.tsx`; mantém um único elemento de áudio, sincroniza reprodução, controla pausa/temporizador/Media Session, atualiza ouvintes e registra faixas tocadas.
- Fonte de configuração: `web/src/hooks/useApp.tsx` e `web/src/lib/config.ts`; a configuração pública da igreja contém o bloco `radio`.
- Painel administrativo: `web/src/app/admin/radio/page.tsx`; apresenta indicadores, recursos e configurações.
- Dados operacionais: tabelas `ibnm_radio_musicas`, `ibnm_radio_playlists`, `ibnm_radio_playlist_itens`, `ibnm_radio_grade`, `ibnm_radio_pedidos`, `ibnm_radio_ouvintes` e `ibnm_radio_tocadas`.
- Configuração da rádio: RPC `ibnm_salvar_config_radio(jsonb)`, criada por `sql/07-radio-central.sql`.

Hoje, o player carrega músicas, playlists, itens e grade diretamente do Supabase pelo cliente público, mantendo cache local e atualização periódica. A proposta abaixo introduz uma API de leitura para desacoplar o player do formato do banco; não afirma que essa API já exista.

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

1. Implementar o handler público de leitura no Next.js usando apenas URL/chave pública do Supabase e respeitando RLS existente.
2. Criar tipos TypeScript para `RadioPublicResponse` e validação de payload.
3. Adaptar `useRadio.tsx` para buscar `/api/v1/radio/public`, mantendo o cache local como fallback offline.
4. Manter `radio-motor.ts` como motor puro: a API entrega dados, e o motor calcula a faixa no ar de forma determinística para todos os ouvintes.
5. Preservar RPCs atuais de contagem e registro de reprodução; elas não fazem parte do endpoint público de catálogo.
6. Adicionar testes de contrato para estados `offline/live/automated`, campos permitidos, URLs HTTPS, payload inválido e falha da fonte.

A migração deve ocorrer sem mudar as tabelas, policies ou RPCs atuais. Primeiro comparar a resposta da API com o resultado atual do carregamento direto; depois trocar o consumidor e manter fallback temporário.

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
- A leitura atual do catálogo ocorre diretamente pelo cliente Supabase; a API HTTP acima é proposta e ainda não existe.
- A existência de tabelas/migrations no repositório não comprova que a transmissão esteja ativa ou que migrations estejam aplicadas no ambiente atual.
- Nenhuma API foi implantada, migration executada, banco conectado, credencial criada ou URL de stream configurada por este documento.
- O repositório `radioonline` continua com bloqueio 403; esta especificação fica no repositório acessível da Gestão IBNM.

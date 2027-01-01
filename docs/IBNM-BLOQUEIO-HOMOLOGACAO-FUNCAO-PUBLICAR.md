# Bloqueio da homologação SQL — função de publicação ausente

Data da verificação: 30/12/2026  
Repositório: `adaiascearataiana-gif/igrejaibnm`  
Branch: `feat/secretaria-igreja-completa`  
Commit verificado: `40c59196e1fc82b834efe0cfead58e6c213334cb`

## Evidência reproduzível

A execução GitHub Actions **IBNM SQL homologation #10** (run `52833761975`) falhou no job `Migrations 01–20 on disposable PostgreSQL`, durante a etapa `Apply base migrations 01–05`.

O log registra:

- Arquivo: `sql/03-v2.sql`
- Linha: 717
- Erro: `function public.ibnm_pode_publicar() does not exist`
- A função é chamada pela policy `ibnm_storage_publico_enviar` no bucket `igreja-publico`, para autorizar publicação além dos prefixos pessoais `perfis/<uid>/` e `testemunhos/<uid>/`.

A pesquisa no código versionado acessível não encontrou uma definição dessa função. As migrations-base 01–05 verificadas também não a definem.

## Por que não foi criada uma substituta automática

O nome da função não determina a regra de negócio. Substituí-la por `ibnm_is_adm()`, `ibnm_tem_secao('secretaria')` ou outra condição presumida poderia conceder ou negar publicação a perfis indevidos.

A policy também é aplicada ao Storage compartilhado com o MM IBNM. Uma alteração incorreta pode afetar uploads e permissões de outros módulos.

## Próximo passo necessário

Antes de corrigir a migration, obter a definição histórica/autoritativa da função ou aprovar explicitamente a matriz de quem pode publicar no bucket `igreja-publico`.

A definição precisa esclarecer:
1. quais perfis podem publicar conteúdo geral;
2. se há diferença entre ADM principal, ADM delegado e responsáveis de área;
3. quais áreas/recursos podem publicar;
4. se a permissão depende de sessão autenticada e de delegação ativa;
5. como a regra se relaciona com os prefixos pessoais já permitidos.

Depois disso, criar a função com `SECURITY DEFINER` ou `INVOKER` conforme a necessidade comprovada, `search_path` fixo, grants mínimos e testes positivos/negativos no PostgreSQL descartável.

## Estado e limites

- Nenhuma função foi inventada.
- Nenhuma migration foi aplicada ao Supabase de produção.
- Nenhuma tabela, policy, bucket ou objeto foi alterado.
- Nenhum recurso do MM IBNM foi alterado.
- A homologação permanece bloqueada até a regra ser recuperada ou aprovada.

## Investigação histórica adicional — 30/12/2026

Foram consultados o histórico Git e a migration no commit da versão 2.0 (`a7b424eacbba5c4fd905c371b36d7e93a34ac8ba`, de 14/12/2026), além da branch atual e da branch `main`.

Resultado reproduzível:

- `sql/03-v2.sql` já continha as policies `ibnm_storage_publico_enviar` e `ibnm_storage_publico_trocar` chamando `public.ibnm_pode_publicar()` no commit da versão 2.0.
- No mesmo arquivo histórico, não foi encontrada definição `CREATE FUNCTION` ou `CREATE OR REPLACE FUNCTION` para `ibnm_pode_publicar`.
- A versão atual da branch de homologação e a versão consultada em `main` também não contêm a definição.
- A busca no código versionado acessível dos repositórios `igrejaibnm` e `mmibnmapp`, e a busca no histórico de commits pelo nome exato, não retornaram a implementação.

### Varredura adicional de branches e migrations

Foram listadas as branches do repositório IBNM. Nas branches `arena/b28cdfe6-igrejaibnm`, `arena/f74b1af8-igrejaibnm`, `arena/2df7577a-igrejaibnm`, `arena/5ee4eeb9-igrejaibnm`, `arena/193853f2-igrejaibnm` e `codex/ibnm-experiencia-comunidade`, o arquivo `sql/03-v2.sql` foi encontrado com o mesmo blob SHA `791c25220e58fe0b3e5edb7c5c0e4da55b8bee61` e contém apenas as chamadas à função nas duas policies, sem a implementação. Na branch `arena/9a3d705c-igrejaibnm`, o arquivo tem blob SHA diferente (`68bc412b336b1ce28d41f6f0814aa9e1e9dcd521`), mas também contém a chamada e não contém definição. Duas outras branches listadas (`arena/d3f2cd0f-igrejaibnm` e `arena/e9c30830-igrejaibnm`) não expuseram esse caminho SQL.

Também foram inspecionados `sql/01-base.sql`, `sql/02-radio.sql`, `sql/04-v3-1-discipulado-cuidado.sql` e `sql/05-v3-1-ajustes.sql` da branch consultada: nenhum contém `ibnm_pode_publicar` ou `pode_publicar`. O repositório MMIBNM expôs apenas a branch `main`; a busca de código e de commits acessível não localizou a função.

O SQL histórico define `ibnm_tem_secao(p_chave)` e `ibnm_minhas_secoes()`, e descreve o modelo de áreas administráveis (incluindo `conteudo`, `comunidade`, `ministerios`, `secretaria`, `financeiro`, `push` e `ebd`). Isso documenta o modelo de autorização por área, mas não prova quais dessas áreas, se alguma, deveriam receber autorização de publicação geral no Storage. Portanto, não é base suficiente para substituir `ibnm_pode_publicar()`.

**Conclusão:** a origem da chamada foi localizada no histórico da versão 2.0, mas a definição original permanece ausente dos históricos e branches consultados. O bloqueio continua até recuperar uma fonte autoritativa ou aprovar uma matriz explícita de publicação. Nenhuma policy, função, bucket ou objeto foi alterado.

### Busca ampliada no escopo do proprietário — 30/12/2026

Foi repetida a busca pelo identificador exato `ibnm_pode_publicar` no índice de código e no histórico de commits, agora também no escopo de todos os repositórios acessíveis do proprietário `adaiascearataiana-gif`. Ambos retornaram zero resultados. A busca específica em `igrejaibnm` e `mmibnmapp` também retornou zero resultados.

A listagem de branches acessíveis do repositório IBNM retornou 12 referências, incluindo `main`, `feat/secretaria-igreja-completa`, `docs/ibnm-historico-pode-publicar-20261230`, `codex/ibnm-experiencia-comunidade` e oito branches temporárias `arena/*`. Não foi localizada, nas pesquisas por código e commits, qualquer referência à definição original. As branches temporárias não são prova de ausência em todo o histórico Git; o resultado deve ser entendido como ausência nas referências e índices consultados, não como prova absoluta de que a função nunca existiu.

**Conclusão atualizada:** a busca ampliada não recuperou a implementação. A definição original segue não localizada; não há base segura para recriar a regra sem documentação de autorização ou aprovação explícita da matriz de publicação.

### Conferência complementar de referências temporárias — 31/12/2026

Foram consultadas diretamente as branches temporárias `arena/d3f2cd0f-igrejaibnm` e `arena/e9c30830-igrejaibnm` pelos caminhos SQL conhecidos:

- Ambas não expõem `sql/03-v2.sql` (GitHub retornou 404 para esse caminho).
- Ambas expõem `sql/01-base.sql` com blob SHA `3e52ea68f4f10744661c56a3205ce55dcf936469` e `sql/02-radio.sql` com blob SHA `c0a2eee78233334b1d53de070bf542ed8151e9fe`.
- Nenhum dos dois arquivos consultados contém `ibnm_pode_publicar` nem uma declaração `CREATE FUNCTION public.ibnm_pode_publicar`.

Isso amplia a conferência de arquivos disponíveis nessas duas referências, mas não permite concluir que não existam outros arquivos, commits inacessíveis ou cópias externas com a definição. A implementação original continua não localizada; a regra de autorização permanece sem fonte autoritativa.

### Nova rodada de busca textual e de commits — 31/12/2026

A investigação foi repetida a partir da branch documental atual, sem alterar migrations ou executar SQL:

- Busca de código pelo identificador exato `ibnm_pode_publicar` no repositório `igrejaibnm`: zero resultados.
- Busca de código por `pode publicar`: zero resultados.
- Busca de código por `storage policy publicar`: zero resultados.
- Busca no histórico de commits pelo identificador exato `ibnm_pode_publicar`: zero resultados.
- Busca mais ampla de commits por `publicar`: retornou o commit `5b8e36308c095111204a862a6ff025f40cdf16e7`, intitulado “Publicar central de gestão e rádio IBNM” (28/12/2026). O resultado de busca não contém diff nem evidência de declaração da função; portanto, o título do commit não constitui evidência da implementação procurada.

**Resultado:** nenhuma nova definição ou fonte autoritativa foi encontrada. A ausência permanece limitada ao código indexado, aos commits retornados e às referências já inspecionadas; não se afirma que a função nunca existiu em cópia externa, backup, banco antigo ou referência Git inacessível.

**Limites mantidos:** nenhuma função foi criada, nenhuma policy/migration foi modificada, nenhuma alteração foi aplicada ao Supabase e nenhum arquivo ou recurso do MMIBNM foi consultado ou alterado nesta rodada.

### Inspeção do diff do commit de publicação — 31/12/2026

O diff completo do commit `5b8e36308c095111204a862a6ff025f40cdf16e7` foi inspecionado, e não apenas seu título ou mensagem.

- O commit acrescenta a migration `sql/06-permissoes-por-recurso.sql` e documentação de implantação das migrations 06 e 07.
- No diff, aparecem definições como `ibnm_e_principal()`, `ibnm_pode_arquivo(p_nome, p_bucket)`, `ibnm_salvar_acessos(...)` e funções da Central da Rádio.
- A função de Storage adicionada nesse commit é `ibnm_pode_arquivo(text, text)`; ela verifica permissões de recursos e prefixos de arquivos.
- Não aparece declaração `CREATE FUNCTION` nem `CREATE OR REPLACE FUNCTION` para `ibnm_pode_publicar()` nesse diff.

**Conclusão desta rodada:** o commit histórico de publicação acrescenta uma função de autorização de arquivos com nome e parâmetros diferentes, mas não recupera a definição da função chamada pelas policies legadas de `sql/03-v2.sql`. Não há equivalência demonstrada entre as duas funções; `ibnm_pode_arquivo` não será usada como substituta sem comprovação da regra de negócio.

**Limites:** apenas o diff versionado foi inspecionado. Nenhuma migration foi executada, nenhuma policy/função foi modificada e nenhuma base de dados foi acessada.


### Varredura integral da árvore SQL versionada — 01/01/2027

A árvore Git da referência documental foi percorrida recursivamente: 532 entradas, sem truncamento. Foram identificados 22 arquivos SQL versionados (20 migrations e 2 arquivos de teste/bootstrap). Os 20 arquivos de migration e os dois arquivos auxiliares foram lidos e pesquisados individualmente pelo identificador exato e por declarações de função com o nome `pode_publicar`.

Resultado reproduzível:
- `sql/03-v2.sql`: exatamente duas ocorrências, ambas chamadas pelas policies; zero declarações da função.
- Os outros 19 arquivos SQL de migration: zero ocorrências do identificador e zero declarações correspondentes.
- Os dois arquivos em `sql/tests/`: zero ocorrências.
- A árvore não contém arquivo ou diretório nomeado como backup, dump ou archive, nem arquivos SQL adicionais fora dos 22 listados.
- A árvore inclui `legado/` com código e assets antigos, mas não há scripts SQL históricos nessa pasta.

A listagem de commits que alteraram especificamente `sql/03-v2.sql` retornou duas entradas: o commit da versão 2.0 (`a7b424eacbba5c4fd905c371b36d7e93a34ac8ba`) e o commit da versão 3.0 (`b67d08e49b9372c3b944429f0641c1bef908c82a`). No diff do commit da versão 2.0, a migration 03 já contém as policies que chamam a função, sem sua declaração. A busca de código pelo identificador exato no repositório `mmibnmapp` também não retornou resultado; a API marcou a pesquisa como incompleta, portanto esse resultado não prova ausência absoluta naquele repositório.

**Conclusão atualizada:** a varredura integral da árvore SQL atualmente versionada não recuperou a função original. Não foi encontrado backup SQL versionado no repositório. Continuam como fontes externas ainda não verificadas: exportação/backup antigo do projeto Supabase, histórico de migrações do provedor, cópias locais fora do Git e eventuais arquivos privados não indexados.

**Limites mantidos:** nenhuma base foi acessada, nenhum dump foi restaurado, nenhuma migration/policy/função foi executada ou alterada e nenhuma regra de permissão foi inventada.



### Busca ampliada em todas as branches do repositório — 01/01/2027

Foi feita varredura da árvore Git de todas as 17 branches retornadas pelo GitHub:
- 200 ocorrências de arquivos SQL ao somar as branches.
- 22 blobs SQL distintos após deduplicar conteúdos repetidos.
- Incluída uma segunda versão histórica de `sql/03-v2.sql`, existente na branch `arena/9a3d705c-igrejaibnm`.
- Nas duas versões distintas de `sql/03-v2.sql`, `ibnm_pode_publicar()` aparece somente nas duas policies do bucket `igreja-publico`; nenhuma definição `CREATE FUNCTION` foi encontrada.
- Os demais blobs SQL não trouxeram definição dessa função.
- As árvores das 17 branches não contêm arquivos com extensões de dump/backup pesquisadas (`.dump`, `.bak`, `.backup`, `.psql`, `.tar`, `.gz`); os arquivos de banco encontrados são scripts SQL versionados.

A busca de código global do GitHub pelo identificador exato e por `igreja-publico` também retornou zero resultados. Isso não cobre backups privados do provedor, armazenamento local não versionado ou fontes externas não conectadas.

**Conclusão atualizada:** o repositório e seu histórico de branches disponíveis foram examinados sem encontrar a implementação original. A definição permanece não localizada. Não foi criada função substituta, e a homologação continua bloqueada até uma fonte autoritativa ou decisão formal da regra de autorização.

### Busca na Biblioteca de arquivos do ChatGPT — 01/01/2027

Foi feita nova busca semântica na Biblioteca por backup SQL do Supabase/IBNM, dump PostgreSQL, o identificador exato ibnm_pode_publicar, o nome igreja-publico, a migration 03-v2.sql e referências às tabelas de configuração da rádio.

Resultado:
- Nenhum backup SQL, dump PostgreSQL, exportação de migrations ou arquivo histórico do projeto IBNM foi retornado.
- Os resultados retornados eram arquivos HTML do FAST Serviços, sem evidência de conter o backup SQL procurado.
- A busca da Biblioteca cobre apenas arquivos disponíveis/indexados nela; não acessa discos locais, backups do provedor Supabase ou serviços externos que não estejam conectados.

**Conclusão:** a busca adicional na Biblioteca não recuperou a definição original nem um backup IBNM utilizável. As fontes ainda não verificadas continuam sendo cópias locais externas ao Git e exportações/histórico de backups do projeto Supabase fornecidos pelo proprietário. Nenhuma base foi conectada ou restaurada; nenhuma função ou regra foi criada.

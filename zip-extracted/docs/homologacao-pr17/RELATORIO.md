# Homologação de ibnm_pode_publicar() — PR #17

Commit testado: a32454b (branch feat/ibnm-pode-publicar-recreated-20270102).
Ambiente: PostgreSQL 16.16 local e descartável, com Auth/Storage simulados. Data: 02/01/2027.

## Conclusão: REPROVADO
52 de 57 testes passaram; 5 falharam (evidencia-pr17.txt).
Com a migração 21 proposta: 57 de 57 (evidencia-proposta.txt). A proposta NÃO está aprovada
nem aplicada, e não foi testada no Supabase.

## Incompatibilidades
1. CRÍTICA (testes 19 e 29). A função usa ibnm_is_adm(). A regra pedida e a migração 20 dão
   poder global só ao principal (ibnm_e_principal()). Um is_adm legado, sem seção, publica.
2. CRÍTICA (testes 41–43). A policy ibnm_storage_publico_trocar tem WITH CHECK só pelo bucket.
   Um usuário comum envia na própria pasta e depois move para geral/, avisos/ ou a pasta de outro.
   O trecho é igual no main; o PR não o corrige.
3. ALTA (evidencia-reexecucao-03.txt). Reexecutar a 03 depois das 06/20 (o cabeçalho diz que
   pode) desfaz proteções: ibnm_tem_secao volta a aceitar is_adm, e um is_adm legado consegue
   se conceder acessos. Foram 8 falhas, mesmo com a proposta aplicada antes.
4. ALTA. Os testes do repositório 03-pode-publicar e 20-hardening têm "do $" / "$;" no lugar de
   "do $$" / "$$;" e param com erro de sintaxe. Corrigidos, passam (inclusive no PR sem a
   proposta: eles não cobrem os itens 1 e 2).

## Conferido sem problema
SECURITY DEFINER; search_path vazio; objetos qualificados; STABLE; EXECUTE só para
authenticated entre anon/authenticated/PUBLIC; RLS ligado; migrações 01–20 aplicam em sequência.
A função ignora RLS nas tabelas de permissão por ser SECURITY DEFINER; isso é intencional e
ela só devolve um booleano sobre o próprio usuário.

## Grupos de testes e resultado esperado
| Grupo | Verifica | Esperado |
|---|---|---|
| A (1–11) | definição, privilégios, RLS, policies, proteções 06/20 | conforme coluna "esperado" |
| B (12–21) | retorno da função por perfil | principal e 3 seções: true; demais: false; anon: NEGADO |
| C (22–32) | upload geral; exceção granular area:avisos da 06 | principal, 3 seções: PERMITIDO; demais: NEGADO; area:avisos só em avisos/ |
| D (33–39) | upload próprio em perfis/ e testemunhos/ | só na própria pasta; função continua false |
| E (40–50) | renomear, mover, apagar, autoconceder | sem escalada de acesso |
| F (51–57) | seções desativadas | negado; principal continua |

O resultado individual de cada teste está nos arquivos de evidência.

## Pré-requisitos
- PostgreSQL 16 descartável, banco com "homolog" no nome, executado como superusuário.
- sql/tests/homologation-bootstrap.sql, migrações 01–05, perfil inicial (como no workflow
  ibnm-sql-homologation.yml), depois 06–20.
- psql -X -v ON_ERROR_STOP=1 -d ibnm_homologation -f sql/tests/ibnm-pode-publicar-homologacao.sql
- Saída 0 = passou; 3 = falhou. Termina sem gravar dados (sequências podem avançar).
- O workflow atual não roda este arquivo novo; é preciso acrescentar um passo.

## Pendências (não comprovadas ou fora do escopo)
- Não sei o estado do banco real: se já existe uma ibnm_pode_publicar() (seria substituída),
  quantos is_adm legados há, e quais policies estão ativas.
- O bootstrap simplifica Auth e Storage. Falta validar num projeto Supabase de teste,
  inclusive mover/copiar pela API de Storage.
- Não li a página do PR nem o resultado do CI no GitHub (limite do serviço de leitura).
- is_adm legado ainda pode apagar em igreja-publico e gerenciar a rádio (policies com
  ibnm_is_adm). Decidir se a regra da migração 20 vale também ali.
- Administrador de Conteúdo/Comunidade/Ministérios pode alterar fotos em perfis/ de terceiros.
  Confirmar se é desejado.

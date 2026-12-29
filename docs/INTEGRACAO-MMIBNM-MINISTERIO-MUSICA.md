# Integração futura com o MM IBNM — Ministério de Música

**Decisão de produto:** o Ministério de Música permanece no aplicativo exclusivo MM IBNM e não integra a navegação administrativa desta plataforma.

## O que fica fora desta plataforma
- Cadastro e gestão musical de músicos e vocalistas.
- Repertório, cifras, tons, setlists e preparação musical.
- Escalas musicais, ensaios e organização técnica do louvor.
- Arquivos, documentos e recursos que já pertencem ao MM IBNM.

Os recursos legados `louvor` e `setlists` continuam preservados no código/dados para não apagar conteúdo, mas são bloqueados na Central administrativa, no menu público “Explorar” e nas rotas de repertório. As rotas antigas exibem apenas um aviso apontando para o app exclusivo. Não devem ser reativados aqui.

## Preparação para integração futura
- Manter o MM IBNM como fonte oficial dos dados musicais.
- Definir contrato de integração/API e autenticação serviço-a-serviço somente após revisão de segurança.
- No futuro, se autorizado, exibir apenas um atalho externo para o MM IBNM; não copiar tabelas, arquivos ou cadastros.
- Respeitar permissões e identidade dos dois projetos; não compartilhar tokens de serviço no navegador.
- Não alterar o repositório, banco, autenticação ou armazenamento do MM IBNM durante esta evolução.

## Estado
Integração não conectada. Nenhuma URL, chave ou endpoint foi presumido. A área está deliberadamente ausente do menu e do acesso direto da plataforma IBNM.

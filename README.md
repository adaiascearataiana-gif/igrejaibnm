# ⛪ App da Igreja Batista em Nova Metrópole (IBNM)

Aplicativo (site instalável no celular) da **Igreja Batista em Nova Metrópole**.
Funciona no Android, iPhone e computador, sem precisar baixar na loja.

## 🚀 IBNM 3.0 — endereço oficial: **https://ibnm.vercel.app**

A versão 3.0 é um app novo (Next.js + PWA) que vive na pasta **`web/`** e é publicado
automaticamente pelo Vercel a cada atualização da branch `main`. Veja `web/README.md`.

- **Banco e login:** projeto Supabase `mmibnm` (`whtbzermbyuxicswyvsy`) — o mesmo das versões
  anteriores, com todos os membros, conteúdos e a rádio. SQL em `sql/`, função de push em `supabase/`.
- **Endereço antigo** (`adaiascearataiana-gif.github.io/igrejaibnm/`): agora só redireciona
  para o app novo e limpa o cache do app antigo instalado no celular.
- **App antigo (v2.0, HTML puro):** guardado em `legado/` apenas para consulta; não está mais no ar.


## ⚠️ Dois apps no mesmo Supabase (`mmibnm` · `whtbzermbyuxicswyvsy`)

O projeto Supabase é compartilhado por **dois aplicativos independentes**:

| App | Código | Endereço | Tabelas |
|---|---|---|---|
| **IBNM** (app da igreja — este repositório) | `web/` | https://ibnm.vercel.app | prefixo `ibnm_*` (`ibnm_perfis`, `ibnm_eventos`, …) |
| **MM IBNM** (Ministério de Música) | repo `mmibnmapp` | https://adaiascearataiana-gif.github.io/mmibnmapp/ | **sem prefixo** (`musicas`, `perfis`, `escala`, `financeiro`, `doacoes`, `notificacoes`, `push_subs`, …) |

**Decisão fixa:** os dois apps permanecem **sempre separados** — sem integração, atalhos cruzados ou dados compartilhados entre eles; só dividem o projeto Supabase (contas e infraestrutura).

Regras para não quebrar o outro app:
- **Nunca** alterar/apagar tabelas sem o prefixo `ibnm_` — são do MM IBNM.
- `auth.users`, o provedor Google e a configuração de Auth são compartilhados. Em *Authentication → URL Configuration*, manter sempre `https://adaiascearataiana-gif.github.io/mmibnmapp/**` nas Redirect URLs. O Site URL é `https://ibnm.vercel.app`; o MM IBNM sempre passa `redirectTo` explícito, então não depende dele.
- Buckets de storage e Edge Functions também convivem lado a lado: criar novos sempre com nome iniciado por `ibnm`/`igreja`.

---

## Histórico — versões 1.x e 2.0 (app antigo)

> Já vem com: login por e-mail e Google, cadastro com data de nascimento e endereço,
> devocional do dia, agenda semanal e mensal, programações, atividades, palavra pastoral,
> pedidos de oração, aniversariantes, oferta por PIX (com QR Code), painel do administrador,
> tamanhos de letra e a **rádio online completa** (programação, grade, pedidos e painel).
>
> **Versão 2.0 (grande atualização):** Bíblia completa **sem internet** (ARA, 66 livros,
> versículo do dia, planos de leitura, favoritos e anotações), **modo escuro**, **notificações
> no celular**, mural de oração com "Estou orando", testemunhos, galeria de fotos, enquetes,
> grupos e ministérios, **escalas** (com confirmação), repertório de louvor com letra e cifra,
> inscrições em eventos, check-in de presença, carteirinha digital, campanhas de arrecadação,
> transparência financeira, cadastro de visitantes, transmissão ao vivo, fale com o pastor,
> busca, e um **painel com 28 abas** onde o ADM pode dar a cada líder acesso só à sua área
> (Conteúdo, Comunidade, Ministérios, Secretaria, Financeiro, Notificações). Veja a seção 14.
>
> **Versão 1.3:** botão **Sair da conta** no menu Mais (e no Perfil) e **acesso com login nas
> áreas do membro** — sem conta, a pessoa vê início, devocional, agenda, rádio, nossa igreja,
> ajuda e o menu Mais; Ofertar, Pedido de oração, Palavra pastoral, Programações, Perfil e o
> painel pedem login e, depois de entrar, voltam direto para a tela que a pessoa queria.
>
> **Versão 1.2:** imagem oficial do app (o logo da igreja) como ícone, cor principal e imagem
> do topo da tela inicial; fontes próprias (funcionam sem internet); visual renovado; e a
> **Rádio IBNM já ligada** com 15 músicas na playlist "Programação IBNM".

---

## 1. O que já está pronto (não precisa fazer nada)

| Item | Situação |
|---|---|
| Banco de dados (tabelas, segurança, regras) | ✅ criado no Supabase (projeto `mmibnm`) |
| Login com Google | ✅ ativado no Supabase |
| Login por e-mail e senha | ✅ ativado |
| App completo (telas, PIX, QR Code, rádio) | ✅ neste repositório |
| Endereços de retorno do login | ✅ liberados para o GitHub Pages |
| Rádio online | ✅ ligada no Supabase — 15 músicas na playlist "Programação IBNM" (seção 3) |
| Banco da rádio (`sql/02-radio.sql`) | ✅ aplicado no Supabase (7 tabelas, pasta `radio` no Storage) |
| Imagem oficial do app | ✅ logo da igreja em todos os ícones, cor principal e topo da tela inicial |
| Acesso (v1.3) | ✅ áreas do membro pedem login (gate parcial); botão Sair da conta no Mais e no Perfil |
| Banco da versão 2.0 (`sql/03-v2.sql`) | ✅ aplicado no Supabase (3 migrações: permissões/perfis/comunidade, escalas/eventos/louvor/secretaria, financeiro/bíblia/push/painel) |
| Notificações (função `ibnm-push`) | ✅ publicada no Supabase (usa as chaves VAPID já cadastradas) |
| Bíblia offline (`biblia/`) | ✅ 66 livros em JSON dentro do app — não depende de nenhum serviço externo |

---

## 2. Primeiros passos (10 minutos)

1. Abra o app no celular.
2. Toque em **Mais › Entrar ou criar conta › Criar conta**.
3. Preencha nome, e-mail, data de nascimento, endereço e senha.
   **A primeira conta criada vira ADMINISTRADOR automaticamente.**
4. Vá em **Mais › Painel do administrador** e preencha:
   - **⛪ Igreja**: nome, endereço, telefone, WhatsApp, horários dos cultos,
     Instagram e YouTube (links completos, começando com `https://`).
   - **💚 PIX e oferta**: chave PIX, nome do recebedor, cidade e mensagem.
   - **📅 Agenda**: cadastre os cultos fixos (“repete toda semana”) e os eventos com data.
   - **📖 Devocional**: escreva o devocional de hoje e toque em **Publicar**.
   - **💬 Palavra**, **📌 Avisos**: o que quiser mostrar na tela inicial.
5. Pronto. Quem entrar depois vê tudo preenchido.

> **Já tinha conta no app do MM (IBNM)?** O login é o mesmo. Se a sua conta não virou ADM,
> rode no Supabase (SQL Editor):
> ```sql
> update public.ibnm_perfis set is_adm = true where email = 'seuemail@gmail.com';
> ```

---

## 3. Rádio online da igreja (versão 1.1 / ligada na 1.2)

> **Já está no ar!** O banco da rádio foi criado, a pasta `radio` existe no Storage, a playlist
> **"Programação IBNM"** tem **15 músicas** (músicas oficiais da campanha de missões e gravações
> da equipe de louvor) e a chave **"ativa"** já está ligada. Os passos abaixo servem para
> acrescentar músicas, criar programas na grade ou religar/desligar no painel.

A rádio toca **sozinha, 24 horas**, com a programação que você montar. Todos os ouvintes
escutam a mesma música ao mesmo tempo (como numa rádio de verdade): quem aperta o play
entra no ponto certo da música.

**O ouvinte tem:** botão de play, nome da música e do cantor, barra de tempo, selo
NO AR / AO VIVO, programa e locutor do momento, "a seguir", grade do dia (Dom a Sáb),
"tocou há pouco", pedido de música/dedicatória, volume, timer para dormir, quantas pessoas
estão ouvindo, compartilhar, controle na tela de bloqueio do celular e mini player em todas as telas.

**Você (administrador) tem**, em *Mais › Painel do administrador › 📻 Rádio*:

| Área | Para que serve |
|---|---|
| 📡 Painel | Ligar/desligar, nome, frase, capa, recado, fuso, playlist de reserva, **transmissão ao vivo** e "No ar agora" |
| 🎵 Músicas | Enviar vários MP3 de uma vez (até 50 MB cada), editar, ouvir, ocultar, excluir, adicionar por link |
| 📋 Playlists | Criar listas, ordenar (↑ ↓), embaralhar |
| 🗓️ Grade | Programas com dia, horário, locutor e playlist (aceita passar da meia-noite) |
| 🙏 Pedidos | Pedidos e dedicatórias dos ouvintes |
| 📊 Números | Ouvintes agora, músicas ouvidas hoje e em 7 dias, mais ouvidas |

### Primeira vez (5 passos)

1. No Supabase (**SQL Editor**), rode o arquivo **`sql/02-radio.sql`** (uma vez só).
   *(Já foi aplicado no projeto `mmibnm` — só repita se trocar de projeto.)*
2. Entre como administrador → **📻 Rádio › 🎵 Músicas** e envie as músicas.
   *(As 15 músicas iniciais já estão lá; para acrescentar, envie pelo painel ou coloque a
   música numa playlist em **📋 Playlists**.)*
3. **📋 Playlists**: crie uma playlist e adicione músicas (ex.: "Louvores da manhã").
   *(A playlist padrão "Programação IBNM" já existe e toca o dia todo, em ordem variada.)*
4. **🗓️ Grade**: crie programas e escolha a playlist de cada horário (opcional: sem grade,
   a rádio toca todas as músicas ativas).
5. **📡 Painel**: ligue **"Rádio da igreja ligada"** e toque em **Salvar**.
   *(Já está ligada — desligue aqui se precisar.)*

Pronto: o cartão da rádio aparece na tela inicial e o link `.../#/radio` pode ser divulgado.

> **Dica para acrescentar músicas pelo computador:** use **Músicas › Enviar arquivos** no painel
> (MP3, M4A, OGG — até 50 MB cada) ou cadastre por link com **"Adicionar por link"**.
> Depois, em **Playlists**, marque a música para entrar na "Programação IBNM".

### Transmitir o culto ao vivo

No **📡 Painel**, cole o link de áudio da transmissão (Icecast/Shoutcast, `.mp3`, `.aac`),
ligue **"Transmitir ao vivo agora"** e salve. Ao desligar, a programação volta sozinha.
O modo **"Rádio externa"** usa só o link (como na versão 1.0).

> Observação: o limite de 50 MB por arquivo vem do plano gratuito do Supabase.
> Os horários seguem o fuso escolhido no painel (padrão: Fortaleza), não o relógio do celular de quem ouve.

---

## 4. Oferta por PIX

- O QR Code é **gerado no próprio celular**, sem serviço externo, e já sai com o valor escolhido.
- Quem oferta pode copiar o **código PIX** (botão “Copiar código PIX”).
- O membro logado pode **registrar a oferta** e **enviar o comprovante** (foto/PDF).
  O comprovante fica em pasta privada: só a pessoa e o administrador conseguem abrir.
- No painel **💰 Ofertas** você vê os valores, confirma o recebimento e abre o comprovante.
- **Importante:** o app não processa pagamento. O dinheiro cai direto na conta da igreja
  pela chave PIX cadastrada.

💡 Dica: imprima o QR Code da tela do painel e cole no mural da igreja.

---

## 5. Tamanhos de letra (para quem tem dificuldade)

- Botão **“A”** no topo da tela, ou **Mais › Tamanho da letra**.
- São 4 tamanhos: Pequeno, Normal, Grande e Muito grande.
- A escolha fica salva no aparelho da pessoa (não afeta os outros).
- Todo o app usa letras grandes, botões altos e linguagem simples.
- Existe também a tela **Mais › Como usar o app**, com passo a passo.

---

## 6. Instalar no celular

- **Android (Chrome):** menu **⋮ › Adicionar à tela inicial** (ou o botão “Instalar” que aparece no app).
- **iPhone (Safari):** botão **Compartilhar › Adicionar à Tela de Início**.
- Depois de instalado, abre como um aplicativo normal, com ícone próprio.
- Funciona **sem internet** para o que já foi aberto (devocional, agenda…).

---

## 7. Banco de dados (Supabase)

Projeto usado: **mmibnm** — `https://whtbzermbyuxicswyvsy.supabase.co`

- Se precisar recriar tudo em outro projeto, rode o arquivo **`sql/01-base.sql`**
  no **SQL Editor** do Supabase (pode rodar quantas vezes quiser).
- Tabelas criadas (todas com segurança por linha — RLS):
  `ibnm_perfis`, `ibnm_config`, `ibnm_devocionais`, `ibnm_eventos`,
  `ibnm_palavras`, `ibnm_avisos`, `ibnm_oracoes`, `ibnm_ofertas` e, da rádio, `ibnm_radio_musicas`,
  `ibnm_radio_playlists`, `ibnm_radio_playlist_itens`, `ibnm_radio_grade`, `ibnm_radio_pedidos`,
  `ibnm_radio_ouvintes`, `ibnm_radio_tocadas`.
- Pastas de arquivos: `igreja` (privada, comprovantes), `igreja-publico` (fotos) e `radio` (músicas).
- Funções: `ibnm_is_adm()`, `ibnm_aniversariantes(mês)`.

### Ativar login com Google (se um dia trocar de projeto)

1. **Google Cloud Console** → APIs e serviços → Credenciais → **Criar ID do cliente OAuth**
   (tipo: Aplicativo da Web).
2. Em **Origens JavaScript autorizadas**, coloque:
   `https://adaiascearataiana-gif.github.io`
3. Em **URIs de redirecionamento autorizados**, coloque:
   `https://SEU-PROJETO.supabase.co/auth/v1/callback`
4. Copie **Client ID** e **Client Secret**.
5. No Supabase: **Authentication → Sign In / Providers → Google → Enable** e cole os dois.
6. No Supabase: **Authentication → URL Configuration**:
   - Site URL: `https://adaiascearataiana-gif.github.io/igrejaibnm/`
   - Redirect URLs: `https://adaiascearataiana-gif.github.io/igrejaibnm/**`
   - (deixe também a URL antiga `.../fastservicosapp/app-igreja/**` se quiser)

> No projeto atual isso **já está feito**. O login por e-mail funciona sempre, mesmo sem Google.

---

## 7.1 Criar o repositório próprio (opcional, um comando)

O app já está publicado dentro do repositório `fastservicosapp`. Se quiser um
repositório só dele (`igrejaibnm`), rode **uma vez**:

```bash
cd ~/fastservicosapp/app-igreja
bash publicar-novo-repo.sh igrejaibnm
```

O script copia o app para uma pasta nova, cria o repositório no GitHub,
envia o código e liga o GitHub Pages. No fim ele mostra o endereço.
Depois disso, os comandos de atualização passam a ser no repositório novo.

---

## 8. Comandos — TERMUX (Android)

```bash
# 1) preparar o Termux (só na primeira vez)
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts python

# 2) baixar o app
cd ~
git clone https://github.com/adaiascearataiana-gif/igrejaibnm.git
cd igrejaibnm

# 3) criar o atalho "ibnm" (igual ao mm e ao fast)
echo "alias ibnm='cd ~/igrejaibnm'" >> ~/.bashrc
source ~/.bashrc

# 4) testar
ibnm                 # já cai dentro da pasta do app
python -m http.server 8080
# abra no navegador do celular: http://localhost:8080
```

Atualizar o app depois de uma mudança:

```bash
ibnm
git pull
```

---

## 9. Comandos — Linux (terminal do computador)

```bash
# 1) preparar (Ubuntu/Debian) — só na primeira vez
sudo apt update
sudo apt install -y git python3

# 2) baixar o app
cd ~
git clone https://github.com/adaiascearataiana-gif/igrejaibnm.git
cd igrejaibnm

# 3) criar o atalho "ibnm"
echo "alias ibnm='cd ~/igrejaibnm'" >> ~/.bashrc
source ~/.bashrc

# 4) testar
ibnm
python3 -m http.server 8080
# abra no navegador: http://localhost:8080
```

> Usa Zsh (macOS ou Linux com zsh)? Troque `~/.bashrc` por `~/.zshrc`.

Se o seu `mm` e o `fast` apontam para outra pasta, ajuste o caminho no atalho:

```bash
# ver como estão os atalhos atuais
alias | grep -E "mm|fast|ibnm"

# redefinir o caminho do ibnm (exemplo: pasta em ~/Documentos)
echo "alias ibnm='cd ~/Documentos/igrejaibnm'" >> ~/.bashrc
source ~/.bashrc
```

Se quiser o atalho valendo para **todos** os usuários (Linux):

```bash
sudo tee /usr/local/bin/ibnm >/dev/null <<'EOF'
#!/bin/sh
cd "$HOME/igrejaibnm" || exit 1
exec "${SHELL:-/bin/bash}"
EOF
sudo chmod +x /usr/local/bin/ibnm
```

Agora digitar `ibnm` em qualquer terminal abre a pasta do app.

---

## 10. Publicar / atualizar o app

O GitHub Pages publica sozinho o que está na branch `main` do repositório.
Para mandar mudanças feitas no celular/computador:

```bash
ibnm
git pull
# ... edite os arquivos ...
git add -A
git commit -m "Atualização do app da igreja"
git push
```

Em 1 ou 2 minutos o site atualiza. Se o celular não mostrar a novidade,
feche e abra o app, ou puxe a página para baixo.

---

## 11. Testar sem publicar

```bash
ibnm
node testes/testar.js        # roda os testes automáticos (precisa de Node)
```

O teste confere: login, telas, agenda da semana e do mês, QR Code do PIX,
painel do administrador (10 abas), a rádio (motor de programação, player e painel),
os 4 tamanhos de letra, o gate de login (o que é público e o que pede conta) e o botão Sair da conta.

---

## 12. Arquivos do app

```
index.html          tela e estrutura
css/app.css         aparência (cores, letras, botões)
js/config.js        endereço do banco (Supabase) e versão
js/db.js            login, banco e envio de arquivos
js/pix.js           código PIX + QR Code
js/ui.js            ajuda de telas, datas, avisos, tamanho da letra
js/views.js         telas: início, agenda, devocional, oferta, oração, perfil...
js/admin.js         painel do administrador
js/app.js           navegação e instalação
js/radio.js         rádio: motor da programação, player e tela do ouvinte
js/admin-radio.js   painel de gerenciamento da rádio
js/admin-extra.js   (2.0) abas novas do painel: painel geral, testemunhos, galeria, enquetes,
                    grupos, escalas, louvor, setlists, pessoas, inscrições, presença,
                    documentos, campanhas, transparência, notificações, permissões, erros
js/biblia.js        (2.0) Bíblia offline, versículo do dia, planos, favoritos, anotações
js/comunidade.js    (2.0) mural de oração, testemunhos, galeria, enquetes, grupos, pastor,
                    ao vivo, check-in, visitante, inscrições em eventos
js/ministerios.js   (2.0) minhas escalas e repertório de louvor (letra, cifra, setlists)
js/financeiro.js    (2.0) minhas ofertas, campanhas, transparência, carteirinha digital
js/extras.js        (2.0) modo escuro, notificações push, novidades, busca, boas-vindas,
                    imagem do versículo, instalação, privacidade, registro de erros
biblia/             (2.0) livros.json + 66 arquivos (ARA) — a Bíblia inteira sem internet
supabase/functions/ibnm-push/  (2.0) função que envia as notificações (já publicada)
vendor/qrcode.js    gerador de QR Code (funciona sem internet)
icons/              ícones e logo oficial (logo-oficial.jpg = imagem original)
fonts/              fontes Inter, Montserrat e Fraunces (licença livre — LICENSE.txt)
sql/01-base.sql     banco de dados completo
sql/02-radio.sql    banco da rádio (rodar depois do 01)
sql/03-v2.sql       banco da versão 2.0 (rodar depois do 02) — já aplicado
testes/testar.js    testes automáticos
```

### Acesso com login (versão 1.3)

- **Público (sem conta):** início, devocional, agenda, rádio, nossa igreja, ajuda e menu Mais.
- **Pedem login:** ofertar, pedido de oração, palavra pastoral, programações e atividades,
  meu perfil e painel do administrador. Quem tenta abrir sem conta vai para a tela de entrar
  com o aviso "Entre para acessar: …" e, depois de entrar (ou criar conta), volta direto para
  a tela que queria. O login com Google também volta para a tela certa.
- **Sair da conta:** item vermelho **🚪 Sair da conta** no menu **Mais** (só para quem está
  logado) e botão **Sair** no topo de **Meu perfil**. Pede confirmação e volta ao início.
- Para mudar quem é público ou pede login: edite `ROTAS_COM_LOGIN` no início de `js/views.js`.

### Identidade visual (versão 1.2)

- **Imagem oficial**: o logo da igreja (gradiente verde-água → azul) está em todos os ícones
  (`icons/`), na cor principal do app, no topo e no cartão de boas-vindas da tela inicial.
- **Cores**: verde-água `#018f7f`, azul-petróleo `#01798a`, azul profundo `#005d98`,
  destaque claro `#7ff0dc`; fundo `#eef6f7`. Tudo em variáveis no início de `css/app.css`.
- **Fontes**: Inter (texto), Montserrat (títulos) e Fraunces (versículos), guardadas em `fonts/`
  — funcionam sem internet e seguem a licença livre OFL (veja `fonts/LICENSE.txt`).
- Para trocar o logo no futuro: substitua os arquivos de `icons/` (mesmos nomes) e ajuste
  `--verde`, `--verde-2` e `--dourado` no topo de `css/app.css`, além de `theme_color` em
  `index.html` e `manifest.webmanifest`.

---

## 13. Versão 2.0 — o que mudou e como usar

### Para o membro (menu **Mais**, agrupado)

| Grupo | Telas |
|---|---|
| Palavra | Devocional, **Bíblia** (`#/biblia`), Planos de leitura, Favoritos e anotações, Palavra pastoral |
| Comunidade | Mural de oração (com **🙏 Estou orando**), Testemunhos, Galeria de fotos, Enquetes, Grupos e ministérios, Fale com o pastor (sigilo), Ao vivo |
| Minha vida na igreja | Minhas escalas, Repertório de louvor, Minhas inscrições, Presença (check-in), Carteirinha digital, Minhas ofertas |
| Igreja | Agenda, Programações, Campanhas, Transparência, Nossa igreja, Sou visitante |
| App | Notificações, Novidades, Buscar, Modo escuro (claro / escuro / automático), Tamanho da letra, Instalar, Privacidade (LGPD), Ajuda |

- **Bíblia sem internet:** em `#/biblia` toque em **Baixar para ler offline** uma vez; depois
  disso os 66 livros abrem sem rede. Versículo do dia na tela inicial (muda todo dia e pode
  virar imagem para compartilhar). Planos: Bíblia em 1 ano, Novo Testamento em 90 dias,
  Salmos em 30 dias, Provérbios em 31 dias, Evangelhos em 40 dias.
- **Modo escuro:** Mais → Aparência. "Automático" segue o celular.
- **Notificações:** Mais → Notificações → Ativar neste aparelho. A pessoa escolhe os temas
  (avisos, devocional, eventos, oração, rádio). No iPhone só funciona com o app instalado na
  tela inicial (iOS 16.4+).
- **Oração:** o pedido pode ser **anônimo** ou **só para o pastor**; o mural mostra os
  públicos e cada membro pode marcar **Deus respondeu?** e contar o testemunho.
- **Escalas:** quem está escalado vê na tela inicial, confirma presença ou pede troca; o
  líder vê quem confirmou.
- **Eventos com inscrição:** o detalhe do evento mostra vagas, valor e botão **Inscrever-se**;
  o painel lista os inscritos e permite exportar.
- **Check-in:** o ADM gera um código na aba **Presença**; o membro digita o código (ou lê o
  QR) em `#/checkin`.
- **Carteirinha digital** com foto, nome, "membro desde" e QR — pode ser impressa.

### Para o administrador (painel com grupos de abas)

| Grupo | Abas |
|---|---|
| Geral | Painel (números), Igreja, PIX, **Permissões** |
| Conteúdo | Devocionais, Palavra, Agenda (eventos agora têm **link, liturgia e inscrição**), Avisos (**fixar, imagem, link**), Ao vivo |
| Comunidade | Orações, Testemunhos (aprovar), Galeria, Enquetes, Grupos |
| Ministérios | Escalas, Louvor (repertório), Setlists |
| Secretaria | Membros, Pessoas (visitantes/discipulado), Inscrições, Presença, Documentos |
| Financeiro | Ofertas, Campanhas, Transparência |
| App | Notificações (enviar push), Rádio, Erros |

- **Permissões por área:** em **Permissões** o ADM escolhe um membro e marca as áreas que ele
  pode cuidar (Conteúdo, Comunidade, Ministérios, Secretaria, Financeiro, Notificações, EBD).
  Esse líder passa a ver só as abas da sua área no painel — sem virar ADM geral.
- As regras de segurança do banco acompanham: cada área só grava nas tabelas da própria área
  (função `ibnm_tem_secao` em `sql/03-v2.sql`).

### Se um dia trocar de projeto Supabase

1. Rode `sql/01-base.sql`, depois `sql/02-radio.sql`, depois `sql/03-v2.sql`.
2. Publique a função `supabase/functions/ibnm-push/index.ts` com o nome `ibnm-push`
   (`verify_jwt` desligado) e cadastre os secrets `VAPID_PUBLIC` e `VAPID_PRIVATE`
   (gere com `npx web-push generate-vapid-keys`).
3. Crie os buckets públicos `fotos`, `avisos`, `documentos`, `testemunhos` e `campanhas`
   (o script 03 já cria; confira em Storage).

---

## 14. Ideias para as próximas versões

- Login obrigatório para tudo (hoje é parcial, só as áreas do membro pedem conta).
- Relatórios de ofertas em PDF por mês e por tipo.
- Escola Bíblica Dominical (turmas, professores, chamada) — a área "EBD" já existe nas permissões.
- Aplicativo nas lojas (Play Store / App Store) a partir desta versão web.

É só pedir que a gente vai acrescentando. 🙏

## Central de gestão e acessos por recurso

A renovação da Central de gestão inclui busca, pendências por permissão e concessão de acesso por pessoa e recurso. Para habilitar a gestão pelo administrador principal, aplique `sql/06-permissoes-por-recurso.sql` depois das migrações anteriores. Confira a conta principal selecionada e os passos de implantação em [design/PROPOSTAS-IBNM.md](design/PROPOSTAS-IBNM.md). A migração preserva os acessos antigos até sua revisão.

### Central da Rádio e login Google

A Central de gestão em `/admin` reúne os setores. Em `/admin/radio`, o administrador acompanha a biblioteca, playlists, programação e pedidos, configura a transmissão e abre a tela do ouvinte. Em `/admin/gestores`, o administrador principal pode conceder os recursos da rádio separadamente, incluindo suas configurações.

Depois das migrações 01 a 05, execute **06-permissoes-por-recurso.sql** e **07-radio-central.sql**, nessa ordem, no projeto Supabase da IBNM. Os arquivos usam objetos `ibnm_` e não alteram as tabelas do outro aplicativo no projeto compartilhado. A migração 07 cria as funções que salvam a configuração da rádio e da igreja separadamente.

As telas públicas consultam a configuração e a programação a cada 60 segundos enquanto estão visíveis. A programação automática é carregada quando a pessoa abre a rádio ou começa a ouvir. O áudio precisa ter URL acessível e duração cadastrada. A transmissão externa requer uma URL HTTPS compatível com o navegador.

O botão **Continuar com Google** é opcional e o login por e-mail continua disponível. Em Supabase Auth, habilite Google, configure o ID e o segredo do cliente Google e autorize o retorno `https://ibnm.vercel.app/entrar` em **URL Configuration → Redirect URLs**. No Google Cloud, o endereço de retorno autorizado é `https://whtbzermbyuxicswyvsy.supabase.co/auth/v1/callback` para este projeto. Configure também a origem do aplicativo no cliente Google. Consulte a [documentação do Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) para ambientes adicionais. Guarde o segredo somente na configuração do serviço de autenticação.

## Versão 3.2 — gestão e participação

A Central de gestão inclui indicadores agregados, auditoria de alterações, EBD, oportunidades de voluntariado e moderação de perguntas. O administrador principal pode conceder a área de perguntas e a EBD em Gerenciar acessos. O professor vinculado a uma matrícula ativa administra a chamada da própria sala. As perguntas são anônimas para leitores e moderadores.

Em Minha semana, a sincronização de atalhos, eventos e práticas é opcional. Ao ativar em outro aparelho, a cópia da conta é carregada. Alterações concorrentes exigem escolher qual versão manter. Os lembretes opcionais aparecem na caixa do aplicativo até 24 horas antes de eventos salvos com horário definido. O agendamento verifica a cada 15 minutos no fuso da igreja.

O voluntariado permite publicar oportunidades, receber inscrições e aprovar dentro do limite de vagas. A recepção solicita autorização antes de coletar contato. A biblioteca e a programação da rádio continuam configuráveis na Central da Rádio.

### Banco e implantação

Para uma instalação nova, execute os arquivos SQL em ordem numérica de 01 a 15. As migrações 08 e 11 usam a extensão pg_cron disponível no projeto Supabase. A estrutura EBD da migração 09 reaproveita tabelas existentes. As migrações usam apenas objetos IBNM e preservam o projeto compartilhado.

A publicação nas lojas exige contas de desenvolvedor e configurações próprias de assinatura. A versão web continua instalável como aplicativo pelo navegador.

## Versão 3.3 — estudos e escalas

Líderes podem preparar estudos de grupo com referências, roteiro, perguntas e links para cursos e aulas existentes. Participantes podem marcar estudos concluídos.

Em Minhas escalas, cada pessoa pode informar horários semanais e datas indisponíveis. Ao escalar alguém, líderes autorizados veem a disponibilidade declarada e avisos de outras escalas no dia. Quando as duas escalas têm horário e duração, o sistema também identifica sobreposições. A decisão final permanece com o líder.

Publicar ou alterar uma escala gera aviso individual na caixa do aplicativo para os escalados. Avisos repetidos para a mesma versão são evitados. A Central da Rádio inclui diagnóstico manual de áudio e comparação de duração.

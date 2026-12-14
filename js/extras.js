/* ============================================================
   EXTRAS — polimento do app: tema escuro, boas-vindas, instalar,
   busca, novidades, notificações no celular, compartilhar como imagem,
   leitura em voz alta, puxar para atualizar, atualização automática,
   registro de erros e boas-vindas.
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;
  function Views() { return window.IBNM.Views; }
  function Estado() { return Views().Estado; }
  function config() { return Estado().config || {}; }

  /* ============================================================
     TEMA (claro / escuro / automático)
     ============================================================ */
  var Tema = {
    atual: function () { try { return localStorage.getItem('ibnm.tema') || 'auto'; } catch (e) { return 'auto'; } },
    escuroAgora: function () {
      var t = Tema.atual();
      if (t === 'escuro') return true;
      if (t === 'claro') return false;
      try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
    },
    aplicar: function (t) {
      if (t) { try { localStorage.setItem('ibnm.tema', t); } catch (e) {} }
      var escuro = Tema.escuroAgora();
      document.documentElement.setAttribute('data-tema', escuro ? 'escuro' : 'claro');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', escuro ? '#0b1b22' : '#016e8a');
      var cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) cs.setAttribute('content', escuro ? 'dark' : 'light');
    },
    escolher: function () {
      var atual = Tema.atual();
      var ops = [['claro', '☀️', 'Claro'], ['escuro', '🌙', 'Escuro'], ['auto', '📱', 'Igual ao celular']];
      var corpo = UI.abrirFolha({
        titulo: 'Aparência', sub: 'O modo escuro descansa os olhos à noite.',
        html: '<div class="grid2" style="gap:8px;grid-template-columns:repeat(3,1fr)">' + ops.map(function (o) {
          return '<button class="btn ' + (o[0] === atual ? 'btn-primario' : 'btn-sec') + '" data-tema="' + o[0] + '" style="min-height:64px;flex-direction:column;gap:2px"><span style="font-size:1.3rem">' + o[1] + '</span>' + o[2] + '</button>';
        }).join('') + '</div>'
      });
      UI.$$('[data-tema]', corpo || document).forEach(function (b) {
        b.onclick = function () { Tema.aplicar(b.getAttribute('data-tema')); UI.fecharFolha(); UI.toast('Aparência atualizada.'); };
      });
    }
  };
  try {
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { Tema.aplicar(); });
  } catch (e) {}

  /* ============================================================
     BOAS-VINDAS (primeira abertura)
     ============================================================ */
  var SLIDES = [
    { ic: '⛪', t: 'Bem-vindo ao app da IBNM', s: 'Devocional, agenda, Bíblia, rádio, ofertas e tudo da vida da igreja no seu celular.' },
    { ic: '📖', t: 'Palavra todo dia', s: 'Devocional, versículo do dia, Bíblia completa que funciona sem internet e planos de leitura.' },
    { ic: '🤝', t: 'Viva em comunidade', s: 'Pedidos de oração, testemunhos, grupos, escalas, inscrições e notificações dos avisos.' },
    { ic: '📲', t: 'Instale no celular', s: 'Em “Mais › Instalar o app” você coloca o ícone na tela inicial, igual a um aplicativo da loja.' }
  ];
  function boasVindas(forcar) {
    try { if (!forcar && localStorage.getItem('ibnm.boasvindas') === '1') return false; } catch (e) {}
    var i = 0;
    var desenhar = function () {
      var s = SLIDES[i];
      var corpo = UI.abrirFolha({
        caixa: true, fecharFora: false,
        html: '<div class="onb"><div class="onb-ic">' + s.ic + '</div><h3>' + s.t + '</h3><p>' + s.s + '</p>' +
          '<div class="onb-pontos">' + SLIDES.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
          '<div class="folha-acoes">' + (i < SLIDES.length - 1 ? '<button class="btn btn-sec" id="onbPular">Pular</button><button class="btn btn-primario" id="onbProx">Próximo</button>' : '<button class="btn btn-primario btn-bloco" id="onbFim">Começar</button>') + '</div></div>'
      });
      var fim = function () { try { localStorage.setItem('ibnm.boasvindas', '1'); } catch (e) {} UI.fecharFolha(); };
      var p = document.getElementById('onbPular'); if (p) p.onclick = fim;
      var f = document.getElementById('onbFim'); if (f) f.onclick = fim;
      var n = document.getElementById('onbProx'); if (n) n.onclick = function () { i++; desenhar(); };
    };
    desenhar();
    return true;
  }

  /* ============================================================
     INSTALAR O APP (#/instalar)
     ============================================================ */
  function ehIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent || ''); }
  function instalado() { try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }

  function telaInstalar() {
    var ios = ehIOS();
    var html = '<div class="detalhe-topo"><button class="voltar" data-ir="#/mais">← Voltar</button></div>' +
      '<div class="card hero" style="text-align:center"><div style="font-size:2.6rem">📲</div><h2>Instalar o app no celular</h2><p>Fica com ícone na tela inicial, abre em tela cheia e funciona sem internet.</p>' +
      (instalado() ? '<div class="msg-ok mt14">✅ O app já está instalado neste aparelho.</div>' :
        (window.App && window.App.instalou ? '<button class="btn btn-dourado btn-bloco mt14" id="instAgora">Instalar agora</button>' : '')) + '</div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">' + (ios ? '🍎 iPhone / iPad (Safari)' : '🤖 Android (Chrome)') + '</h3><ol class="passos">' +
      (ios ? '<li>Abra este endereço no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> <span class="kbd">⎙</span> (quadrado com seta para cima).</li><li>Role e toque em <b>Adicionar à Tela de Início</b>.</li><li>Confirme em <b>Adicionar</b>. Pronto!</li>'
        : '<li>Toque nos <b>três pontinhos</b> <span class="kbd">⋮</span> no canto do navegador.</li><li>Toque em <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</li><li>Confirme em <b>Instalar</b>. Pronto!</li>') +
      '</ol></div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">' + (ios ? '🤖 No Android' : '🍎 No iPhone') + '</h3><p class="small" style="margin:0">' + (ios ? 'Abra no Chrome, toque em ⋮ e em “Instalar aplicativo”.' : 'Abra no Safari, toque em Compartilhar ⎙ e em “Adicionar à Tela de Início”.') + '</p></div>' +
      '<div class="card mt14"><b>Compartilhe o app</b><p class="small">Mande o endereço para a família e os irmãos da igreja.</p><div class="linha" style="gap:8px"><button class="btn btn-sec" id="instComp">🔗 Compartilhar link</button><button class="btn btn-sec" id="instQR">📱 Mostrar QR Code</button></div><div id="instQRbox" class="mt14 txt-c"></div></div>';
    return {
      html: html,
      montar: function () {
        var b = document.getElementById('instAgora');
        if (b) b.onclick = function () { if (window.App.instalou) { window.App.instalou.prompt(); window.App.instalou.userChoice.then(function () { window.App.instalou = null; window.App.render(); }); } };
        document.getElementById('instComp').onclick = function () { UI.compartilhar({ titulo: 'App da ' + (config().nome || CFG.NOME), texto: 'Baixe o app da nossa igreja: ', url: CFG.URL_APP }); };
        document.getElementById('instQR').onclick = function () {
          var box = document.getElementById('instQRbox');
          box.innerHTML = (window.IBNM.PIX && window.IBNM.PIX.qrSvg) ? '<div class="pix-qr" style="margin:0 auto">' + window.IBNM.PIX.qrSvg(CFG.URL_APP, { tamanho: 220 }) + '</div><p class="small">Aponte a câmera do celular para abrir o app.</p>' : '<p class="small">' + UI.esc(CFG.URL_APP) + '</p>';
        };
      }
    };
  }

  /* ============================================================
     BUSCA GERAL (#/buscar)
     ============================================================ */
  var buscaQ = '';
  function telaBuscar() {
    var html = '<div class="detalhe-topo"><button class="voltar" data-ir="#/inicio">← Início</button></div>' +
      '<div class="campo"><input id="bq" placeholder="Buscar no app: devocionais, eventos, avisos, palavras, grupos…" value="' + UI.esc(buscaQ) + '" autofocus></div>' +
      '<div id="bres">' + (buscaQ ? '' : '<div class="vazio"><span class="em">🔍</span><b>O que você procura?</b>Digite uma palavra. Para buscar na Bíblia, use a aba Buscar dentro de Bíblia.</div>') + '</div>';
    return {
      html: html,
      montar: function () {
        var inp = document.getElementById('bq'), res = document.getElementById('bres');
        var norm = function (t) { t = String(t || '').toLowerCase(); return t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t; };
        var fazer = function () {
          var q = inp.value.trim(); buscaQ = q;
          if (q.length < 2) return;
          var nq = norm(q), E = Estado(), out = [];
          var bate = function () { for (var i = 0; i < arguments.length; i++) if (norm(arguments[i]).indexOf(nq) >= 0) return true; return false; };
          (E.devocionais || []).forEach(function (d) { if (bate(d.titulo, d.texto, d.versiculo, d.referencia)) out.push({ ic: '📖', t: d.titulo, s: 'Devocional · ' + UI.dataBR(d.data), ir: '#/devocional' }); });
          (E.palavras || []).forEach(function (p) { if (bate(p.titulo, p.texto, p.resumo)) out.push({ ic: '💬', t: p.titulo, s: 'Palavra pastoral · ' + UI.dataBR(p.data), ir: '#/palavra' }); });
          (E.eventos || []).forEach(function (ev) { if (bate(ev.titulo, ev.descricao, ev.local)) out.push({ ic: '🗓️', t: ev.titulo, s: (ev.recorrente ? 'Toda semana' : UI.dataBR(ev.data)) + (ev.local ? ' · ' + ev.local : ''), ir: '#/agenda' }); });
          (E.avisos || []).forEach(function (a) { if (bate(a.titulo, a.texto)) out.push({ ic: '📌', t: a.titulo, s: 'Aviso', ir: '#/inicio' }); });
          (E.grupos || []).forEach(function (g) { if (bate(g.nome, g.descricao, g.lider_nome)) out.push({ ic: '🤝', t: g.nome, s: 'Grupo / ministério', ir: '#/grupos' }); });
          (E.campanhas || []).forEach(function (c) { if (bate(c.titulo, c.descricao)) out.push({ ic: '🎯', t: c.titulo, s: 'Campanha', ir: '#/campanhas' }); });
          var telas = [['Bíblia', '#/biblia', '📖'], ['Rádio', '#/radio', '📻'], ['Ofertar', '#/oferta', '💚'], ['Pedido de oração', '#/oracao', '🙏'], ['Escalas', '#/escalas', '📋'], ['Galeria', '#/galeria', '📷'], ['Testemunhos', '#/testemunhos', '🌟'], ['Nossa igreja', '#/igreja', '⛪'], ['Instalar o app', '#/instalar', '📲'], ['Carteirinha', '#/carteirinha', '🪪'], ['Minhas ofertas', '#/minhasofertas', '🧾'], ['Transmissão ao vivo', '#/aovivo', '🔴']];
          telas.forEach(function (t) { if (bate(t[0])) out.push({ ic: t[2], t: t[0], s: 'Abrir tela', ir: t[1] }); });
          res.innerHTML = out.length ? out.slice(0, 40).map(function (r) {
            return '<button class="menu-item" data-ir="' + r.ir + '"><span class="ic">' + r.ic + '</span><span class="tx"><b>' + UI.esc(r.t) + '</b><small>' + UI.esc(r.s) + '</small></span><span class="seta">›</span></button>';
          }).join('') : '<div class="vazio">Nada encontrado para “' + UI.esc(q) + '”. Tente outra palavra ou busque na Bíblia.</div>';
        };
        inp.oninput = fazer;
        if (buscaQ) fazer();
      }
    };
  }

  /* ============================================================
     NOVIDADES (#/novidades) + contador no menu Mais
     ============================================================ */
  function vistoEm() { try { return Number(localStorage.getItem('ibnm.novidades.visto') || 0); } catch (e) { return 0; } }
  function itensNovidades() {
    var E = Estado(), out = [];
    (E.notificacoes || []).forEach(function (n) { out.push({ ic: n.icone || '🔔', t: n.titulo, s: n.corpo, em: n.criado_em, ir: n.link || '#/inicio' }); });
    (E.devocionais || []).slice(0, 5).forEach(function (d) { out.push({ ic: '📖', t: 'Devocional: ' + d.titulo, s: d.referencia || '', em: d.criado_em || d.data, ir: '#/devocional' }); });
    (E.palavras || []).slice(0, 3).forEach(function (p) { out.push({ ic: '💬', t: 'Palavra pastoral: ' + p.titulo, s: p.autor || '', em: p.criado_em || p.data, ir: '#/palavra' }); });
    (E.avisos || []).slice(0, 5).forEach(function (a) { out.push({ ic: a.urgencia === 'importante' ? '📢' : '📌', t: a.titulo, s: a.texto, em: a.criado_em, ir: '#/inicio' }); });
    (E.testemunhos || []).slice(0, 3).forEach(function (t) { out.push({ ic: '🌟', t: 'Testemunho: ' + t.titulo, s: t.anonimo ? 'Anônimo' : t.nome, em: t.criado_em, ir: '#/testemunhos' }); });
    out.sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
    return out.slice(0, 40);
  }
  function naoVistas() { var v = vistoEm(); return itensNovidades().filter(function (i) { return new Date(i.em).getTime() > v; }).length; }
  function telaNovidades() {
    var lista = itensNovidades(), v = vistoEm();
    var html = '<div class="detalhe-topo"><button class="voltar" data-ir="#/inicio">← Início</button></div><h2 style="font-size:1.2rem;margin:0 0 12px">🔔 Novidades</h2>' +
      (lista.length ? lista.map(function (i) {
        var novo = new Date(i.em).getTime() > v;
        return '<button class="menu-item' + (novo ? ' novo' : '') + '" data-ir="' + UI.esc(i.ir) + '"><span class="ic">' + i.ic + '</span><span class="tx"><b>' + UI.esc(i.t) + (novo ? ' <span class="badge-on">novo</span>' : '') + '</b><small>' + UI.esc(String(i.s || '').slice(0, 90)) + ' · ' + UI.esc(UI.tempoRelativo(i.em)) + '</small></span><span class="seta">›</span></button>';
      }).join('') : '<div class="vazio"><span class="em">🔔</span><b>Nada novo por enquanto</b>Quando a igreja publicar algo, aparece aqui.</div>') +
      '<div class="card mt14"><b>Receber no celular</b><p class="small">Ative as notificações para ser avisado de devocionais, avisos e eventos mesmo com o app fechado.</p><button class="btn btn-primario btn-bloco" data-ir="#/notificacoes">🔔 Configurar notificações</button></div>';
    return { html: html, montar: function () { try { localStorage.setItem('ibnm.novidades.visto', String(Date.now())); } catch (e) {} atualizarBadge(); } };
  }
  function atualizarBadge() {
    var b = document.querySelector('#menu button[data-rota="#/mais"]');
    if (!b) return;
    var n = naoVistas();
    var el = b.querySelector('.badge-menu');
    if (!n) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('i'); el.className = 'badge-menu'; b.appendChild(el); }
    el.textContent = n > 9 ? '9+' : String(n);
  }

  /* ============================================================
     NOTIFICAÇÕES NO CELULAR (web push) — #/notificacoes
     ============================================================ */
  var Push = {
    suportado: function () { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
    permissao: function () { try { return Notification.permission; } catch (e) { return 'default'; } },
    prefsPadrao: { avisos: true, devocional: true, eventos: true, oracao: true, radio: false },
    prefs: function () { try { return Object.assign({}, Push.prefsPadrao, JSON.parse(localStorage.getItem('ibnm.push.prefs') || '{}')); } catch (e) { return Object.assign({}, Push.prefsPadrao); } },
    guardarPrefs: function (p) { try { localStorage.setItem('ibnm.push.prefs', JSON.stringify(p)); } catch (e) {} },
    assinatura: function () {
      if (!Push.suportado()) return Promise.resolve(null);
      return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).catch(function () { return null; });
    },
    chavePublica: function () {
      return DB.funcao('ibnm-push', null, 'GET').then(function (r) { if (!r || !r.chave) throw new Error('Servidor de notificações não configurado.'); return r.chave; });
    },
    ativar: function () {
      if (!Push.suportado()) return Promise.reject(new Error(ehIOS() && !instalado() ? 'No iPhone, instale o app na tela de início primeiro (Compartilhar › Adicionar à Tela de Início).' : 'Este navegador não permite notificações.'));
      return Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') throw new Error('Permissão negada. Libere as notificações nas configurações do navegador.');
        return Promise.all([navigator.serviceWorker.ready, Push.chavePublica()]);
      }).then(function (r) {
        var reg = r[0], chave = r[1];
        return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ParaBytes(chave) }); });
      }).then(function (sub) { return Push.salvar(sub); });
    },
    salvar: function (sub) {
      var u = Auth.usuario();
      return DB.Tabela.inserir('ibnm_push_assinaturas', {
        endpoint: sub.endpoint, user_id: u ? u.id : null, sub: sub.toJSON ? sub.toJSON() : sub, prefs: Push.prefs(),
        aparelho: String(navigator.userAgent || '').slice(0, 90), atualizado_em: new Date().toISOString()
      }, { upsert: true, conflito: 'endpoint' }).then(function () { try { localStorage.setItem('ibnm.push.ativo', '1'); } catch (e) {} return true; });
    },
    desativar: function () {
      return Push.assinatura().then(function (s) {
        if (!s) return;
        return DB.Tabela.apagar('ibnm_push_assinaturas', { endpoint: 'eq.' + s.endpoint }).catch(function () {}).then(function () { return s.unsubscribe(); });
      }).then(function () { try { localStorage.removeItem('ibnm.push.ativo'); } catch (e) {} });
    },
    /* mantém a assinatura ligada ao usuário quando a pessoa entra */
    vincular: function () {
      if (!Auth.logado()) return;
      Push.assinatura().then(function (s) { if (s) Push.salvar(s).catch(function () {}); });
    }
  };
  function base64ParaBytes(b64) {
    var pad = '='.repeat((4 - b64.length % 4) % 4);
    var base = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base), arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  function telaNotificacoes() {
    var prefs = Push.prefs();
    var html = '<div class="detalhe-topo"><button class="voltar" data-ir="#/mais">← Voltar</button></div>' +
      '<h2 style="font-size:1.2rem;margin:0 0 12px">🔔 Notificações no celular</h2>' +
      '<div class="card"><div id="pushEstado">' + UI.esqueleto(1, 50) + '</div></div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">O que você quer receber</h3>' +
      [['avisos', '📌 Avisos da igreja', 'Comunicados e avisos importantes'], ['devocional', '📖 Devocional do dia', 'Quando o devocional for publicado'], ['eventos', '🗓️ Eventos e programações', 'Lembretes do que vai acontecer'], ['oracao', '🙏 Orações e testemunhos', 'Respostas e novidades dos pedidos'], ['radio', '📻 Rádio ao vivo', 'Quando houver transmissão ao vivo']].map(function (p) {
        return '<div class="switch"><div class="sw-tx"><b>' + p[1] + '</b><small>' + p[2] + '</small></div><input type="checkbox" data-pref="' + p[0] + '" ' + (prefs[p[0]] ? 'checked' : '') + '></div>';
      }).join('') + '</div>' +
      '<p class="small txt-c mt14">Você pode desligar quando quiser. No iPhone é preciso instalar o app na tela de início.</p>';
    return {
      html: html,
      montar: function (raiz) {
        var box = document.getElementById('pushEstado');
        var desenhar = function () {
          Push.assinatura().then(function (s) {
            if (!document.getElementById('pushEstado')) return;
            if (!Push.suportado()) { box.innerHTML = '<div class="aviso"><span class="aviso-ic">ℹ️</span><div><b>Não disponível neste navegador</b><p>' + (ehIOS() ? 'No iPhone, instale o app (Compartilhar › Adicionar à Tela de Início) e abra pelo ícone.' : 'Use o Chrome ou instale o app para receber notificações.') + '</p></div></div><button class="btn btn-sec btn-bloco mt10" data-ir="#/instalar">📲 Como instalar</button>'; return; }
            if (s) box.innerHTML = '<div class="msg-ok">✅ Notificações ativadas neste aparelho.</div><button class="btn btn-sec btn-bloco mt10" id="pushOff">Desativar neste aparelho</button>';
            else box.innerHTML = '<p style="margin:0 0 10px">Receba avisos, devocionais e lembretes mesmo com o app fechado.</p><button class="btn btn-primario btn-bloco" id="pushOn">🔔 Ativar notificações</button>' + (Push.permissao() === 'denied' ? '<div class="msg-erro mt10">As notificações estão bloqueadas nas configurações do navegador para este site.</div>' : '');
            var on = document.getElementById('pushOn');
            if (on) on.onclick = function () { on.disabled = true; on.textContent = 'Ativando…'; Push.ativar().then(function () { UI.toast('Notificações ativadas! 🔔'); desenhar(); }).catch(function (e) { UI.toast(e.message || 'Não foi possível ativar.'); desenhar(); }); };
            var off = document.getElementById('pushOff');
            if (off) off.onclick = function () { Push.desativar().then(function () { UI.toast('Notificações desativadas.'); desenhar(); }); };
          });
        };
        desenhar();
        UI.$$('[data-pref]', raiz).forEach(function (ch) {
          ch.onchange = function () {
            var p = Push.prefs(); p[ch.getAttribute('data-pref')] = ch.checked; Push.guardarPrefs(p);
            Push.assinatura().then(function (s) { if (s) DB.Tabela.atualizar('ibnm_push_assinaturas', { endpoint: 'eq.' + s.endpoint }, { prefs: p }).catch(function () {}); });
          };
        });
      }
    };
  }

  /* ============================================================
     PRIVACIDADE (#/privacidade)
     ============================================================ */
  function telaPrivacidade() {
    var c = config();
    return {
      html: '<div class="detalhe-topo"><button class="voltar" data-ir="#/mais">← Voltar</button></div><h2 style="font-size:1.2rem;margin:0 0 12px">🔒 Privacidade e seus dados</h2>' +
        '<div class="card"><div class="prosa">' + UI.rico(c.privacidade || 'Seus dados são usados apenas pela igreja para comunicação e cuidado pastoral.') +
        '<h4>O que guardamos</h4><ul><li>Nome, e-mail e telefone que você informa no cadastro.</li><li>Data de nascimento (para os aniversariantes) e endereço (opcional).</li><li>Seus pedidos de oração — os marcados em sigilo só a liderança vê.</li><li>Registro das ofertas que você mesmo informa.</li></ul>' +
        '<h4>O que você pode fazer</h4><ul><li>Editar ou apagar seus dados em <b>Meu perfil</b>.</li><li>Desligar as notificações em <b>Notificações</b>.</li><li>Pedir a exclusão completa da conta pelo contato da igreja' + (c.email ? ': <a href="mailto:' + UI.esc(c.email) + '">' + UI.esc(c.email) + '</a>' : '') + '.</li></ul>' +
        '<p class="small">O app segue a LGPD (Lei Geral de Proteção de Dados). Os dados ficam em servidores seguros (Supabase) e não são vendidos ou compartilhados.</p></div></div>'
    };
  }

  /* ============================================================
     IMAGEM DO VERSÍCULO (para compartilhar no WhatsApp/Instagram)
     ============================================================ */
  function imagemVersiculo(texto, refTxt, opcoes) {
    opcoes = opcoes || {};
    var cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1080;
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) { UI.toast('Este aparelho não consegue gerar a imagem.'); return; }
    var g = ctx.createLinearGradient(0, 0, 1080, 1080);
    g.addColorStop(0, opcoes.cor1 || '#018f7f'); g.addColorStop(0.5, '#01798a'); g.addColorStop(1, opcoes.cor2 || '#005d98');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(900, 180, 260, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(160, 940, 200, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    var fonteSerif = 'italic 600 54px "Fraunces Variable", Georgia, serif';
    var linhas = quebrar(ctx, '“' + texto + '”', 880, fonteSerif);
    if (linhas.length > 9) { fonteSerif = 'italic 600 44px "Fraunces Variable", Georgia, serif'; linhas = quebrar(ctx, '“' + texto + '”', 900, fonteSerif); }
    ctx.font = fonteSerif;
    var alt = parseInt(fonteSerif.match(/(\d+)px/)[1], 10) * 1.32;
    var y = 540 - (linhas.length * alt) / 2 + alt / 2 - 20;
    linhas.forEach(function (l, i) { ctx.fillText(l, 540, y + i * alt); });
    ctx.font = '800 36px "Montserrat Variable", Arial, sans-serif';
    ctx.fillStyle = '#7ff0dc';
    ctx.fillText(refTxt, 540, y + linhas.length * alt + 30);
    ctx.font = '700 28px "Inter Variable", Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillText((config().nome || CFG.NOME).toUpperCase(), 540, 990);
    ctx.font = '500 22px "Inter Variable", Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText(opcoes.rodape || 'app da igreja · ' + CFG.URL_APP.replace(/^https?:\/\//, ''), 540, 1030);
    var finalizar = function () {
      cv.toBlob(function (blob) {
        if (!blob) { UI.toast('Não foi possível gerar a imagem.'); return; }
        var arq = null;
        try { arq = new File([blob], 'versiculo.png', { type: 'image/png' }); } catch (e) {}
        if (arq && navigator.canShare && navigator.canShare({ files: [arq] })) {
          navigator.share({ files: [arq], title: refTxt, text: '“' + texto + '” — ' + refTxt }).catch(function () {});
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'versiculo.png'; document.body.appendChild(a); a.click(); a.remove();
          UI.toast('Imagem salva. Agora é só compartilhar!');
        }
      }, 'image/png');
    };
    var logo = new Image();
    logo.onload = function () { try { ctx.save(); ctx.beginPath(); ctx.arc(540, 150, 56, 0, Math.PI * 2); ctx.closePath(); ctx.clip(); ctx.drawImage(logo, 484, 94, 112, 112); ctx.restore(); } catch (e) {} finalizar(); };
    logo.onerror = finalizar;
    logo.src = CFG.PASTA_APP + 'icons/logo.png';
  }
  function quebrar(ctx, texto, larg, fonte) {
    ctx.font = fonte;
    var palavras = texto.split(' '), linhas = [], atual = '';
    palavras.forEach(function (p) {
      var teste = atual ? atual + ' ' + p : p;
      if (ctx.measureText(teste).width > larg && atual) { linhas.push(atual); atual = p; } else atual = teste;
    });
    if (atual) linhas.push(atual);
    return linhas;
  }

  /* ============================================================
     LEITURA EM VOZ ALTA
     ============================================================ */
  var falando = false;
  function ler(texto) {
    if (!('speechSynthesis' in window)) { UI.toast('Leitura em voz alta não disponível neste aparelho.'); return; }
    if (falando) { window.speechSynthesis.cancel(); falando = false; UI.toast('Leitura interrompida.'); return; }
    var u = new SpeechSynthesisUtterance(String(texto || '').slice(0, 6000));
    u.lang = 'pt-BR'; u.rate = 0.98;
    var vozes = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    var pt = vozes.filter(function (v) { return /pt[-_]BR/i.test(v.lang); })[0];
    if (pt) u.voice = pt;
    u.onend = function () { falando = false; };
    falando = true;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    UI.toast('🔊 Lendo em voz alta… toque de novo para parar.');
  }

  /* ============================================================
     PUXAR PARA ATUALIZAR
     ============================================================ */
  function puxarParaAtualizar() {
    var y0 = null, puxando = false, ind = null;
    document.addEventListener('touchstart', function (e) {
      if (window.scrollY > 0 || !document.getElementById('modal') || !document.getElementById('modal').hidden) { y0 = null; return; }
      y0 = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (y0 === null) return;
      var d = e.touches[0].clientY - y0;
      if (d > 24 && !puxando) { puxando = true; ind = document.createElement('div'); ind.className = 'puxar'; ind.textContent = '↓ Solte para atualizar'; document.body.appendChild(ind); }
      if (ind) ind.style.opacity = Math.min(1, d / 90);
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (y0 === null) return;
      var d = (e.changedTouches[0].clientY - y0);
      if (ind) { ind.remove(); ind = null; }
      puxando = false; y0 = null;
      if (d > 90 && navigator.onLine) { UI.toast('Atualizando…', 1200); UI.vibrar(); window.App.recarregar().then(function () { UI.toast('Atualizado ✅', 1200); }); }
    }, { passive: true });
  }

  /* ============================================================
     ATUALIZAÇÃO AUTOMÁTICA (nova versão do app)
     ============================================================ */
  function atualizacaoAutomatica() {
    if (!('serviceWorker' in navigator)) return;
    var jaTinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!jaTinha) { jaTinha = true; return; }
      var el = document.getElementById('toast');
      if (!el) return;
      el.innerHTML = '🆕 Nova versão do app disponível. <b style="text-decoration:underline;cursor:pointer">Toque para atualizar</b>';
      el.classList.add('on');
      el.onclick = function () { location.reload(); };
      setTimeout(function () { el.classList.remove('on'); el.onclick = null; }, 15000);
    });
  }

  /* ============================================================
     REGISTRO DE ERROS (ajuda a consertar o app)
     ============================================================ */
  var errosEnviados = 0;
  function registrarErros() {
    var enviar = function (msg, pilha) {
      if (errosEnviados >= 5 || !navigator.onLine) return;
      errosEnviados++;
      var u = Auth.usuario();
      DB.Tabela.inserir('ibnm_erros', {
        user_id: u ? u.id : null, mensagem: String(msg || '').slice(0, 500), pilha: String(pilha || '').slice(0, 2000),
        tela: location.hash.slice(0, 80), versao: CFG.VERSAO, aparelho: String(navigator.userAgent || '').slice(0, 120)
      }).catch(function () {});
    };
    window.addEventListener('error', function (e) { if (e && e.message && !/ResizeObserver|Script error/i.test(e.message)) enviar(e.message, e.error && e.error.stack); });
    window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; if (r && (r.status === 401 || r.status === 0)) return; enviar((r && r.message) || String(r || 'rejeição'), r && r.stack); });
  }

  /* ============================================================
     GANCHOS DO APP
     ============================================================ */
  function iniciar() {
    Tema.aplicar();
    atualizacaoAutomatica();
    registrarErros();
    try { puxarParaAtualizar(); } catch (e) {}
    setTimeout(function () { if (location.hash === '' || /#\/?(inicio)?$/.test(location.hash)) boasVindas(false); }, 900);
    setTimeout(atualizarBadge, 1500);
    setTimeout(function () { Push.vincular(); }, 4000);
  }

  function aposRender(rota, tela) {
    if (rota === 'inicio' && window.IBNM.Biblia) window.IBNM.Biblia.preencherVersiculoDia();
    atualizarBadge();
  }

  /* registro das telas */
  window.IBNM.Rotas = window.IBNM.Rotas || {};
  window.IBNM.Rotas.instalar = { tela: telaInstalar, menu: 'mais' };
  window.IBNM.Rotas.buscar = { tela: telaBuscar, menu: 'inicio' };
  window.IBNM.Rotas.novidades = { tela: telaNovidades, menu: 'mais' };
  window.IBNM.Rotas.notificacoes = { tela: telaNotificacoes, menu: 'mais' };
  window.IBNM.Rotas.privacidade = { tela: telaPrivacidade, menu: 'mais' };
  window.IBNM.Rotas.bemvindo = { tela: function () { setTimeout(function () { boasVindas(true); }, 50); window.App.ir('#/inicio'); return { html: '' }; }, menu: 'inicio' };

  window.IBNM.Extras = {
    Tema: Tema, Push: Push, iniciar: iniciar, aposRender: aposRender, boasVindas: boasVindas,
    imagemVersiculo: imagemVersiculo, ler: ler, naoVistas: naoVistas, atualizarBadge: atualizarBadge, instalado: instalado
  };
})();

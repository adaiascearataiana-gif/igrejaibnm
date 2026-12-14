/* ============================================================
   Inicialização, navegação e player da rádio
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Views = window.IBNM.Views;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;

  var ROTAS = {
    inicio: function () { return Views.inicio(); },
    devocional: function () { return Views.devocional(); },
    agenda: function () { return Views.agenda(); },
    programacoes: function () { return Views.programacoes(); },
    palavra: function () { return Views.palavra(); },
    oferta: function () { return Views.oferta(); },
    oracao: function () { return Views.oracao(); },
    igreja: function () { return Views.igreja(); },
    mais: function () { return Views.mais(); },
    ajuda: function () { return Views.ajuda(); },
    entrar: function () { return Views.entrar(); },
    perfil: function () { return Views.perfil(); },
    radio: function () { return window.IBNM.Radio ? window.IBNM.Radio.tela() : { html: '' }; },
    admin: function () { return window.IBNM.Admin ? window.IBNM.Admin.tela() : { html: '' }; }
  };

  /* telas registradas pelos módulos (Bíblia, comunidade, ministérios, financeiro, extras)
     formato: window.IBNM.Rotas[nome] = { tela: function, menu: 'mais'|'inicio'|..., login: 'Título' } */
  var EXTRA = window.IBNM.Rotas || {};
  Object.keys(EXTRA).forEach(function (k) {
    if (!ROTAS[k] && typeof EXTRA[k].tela === 'function') ROTAS[k] = EXTRA[k].tela;
  });

  var App = {
    rotaAtual: 'inicio',
    instalou: null
  };

  /* ---------------- topo ---------------- */
  function atualizarTopo() {
    var saud = document.getElementById('saudacao');
    var ig = document.getElementById('topoIgreja');
    var nome = Auth.perfil ? UI.primeiroNome(Auth.perfil.nome) : '';
    if (saud) saud.textContent = UI.saudacao() + (nome ? ', ' + nome : '!');
    if (ig) ig.textContent = (Views.config().nome || CFG.NOME);
    document.title = (Views.config().sigla || CFG.SIGLA) + ' • ' + (Views.config().nome || CFG.NOME);
  }

  /* ---------------- navegação ---------------- */
  function ir(rota) {
    if (!rota) return;
    if (location.hash === rota) { render(); return; }
    location.hash = rota;
  }

  function rotaLimpa() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/')[0];
    return ROTAS[h] ? h : 'inicio';
  }

  function render() {
    var rota = rotaLimpa();

    /* o aviso "Entre para acessar" só vale enquanto a pessoa está na tela de entrar.
       O destino de volta fica guardado até alguém entrar (também no login com Google,
       que sai da página e volta com a sessão pronta) — mas é esquecido se a pessoa
       desistir e seguir navegando sem conta. */
    if (rota !== 'entrar') {
      try {
        sessionStorage.removeItem('ibnm.querLogin');
        if (!Auth.logado()) sessionStorage.removeItem('ibnm.depoisLogin');
      } catch (e) {}
    }

    /* GATE: sem login, as telas do membro levam para a tela de entrar.
       Depois de entrar, a pessoa volta direto para a tela que queria. */
    if (Views.precisaLogin(rota)) {
      try {
        sessionStorage.setItem('ibnm.depoisLogin', '#/' + rota);
        sessionStorage.setItem('ibnm.querLogin', rota);
      } catch (e) {}
      ir('#/entrar');
      return;
    }

    App.rotaAtual = rota;
    var tela = document.getElementById('tela');
    if (!tela) return;
    var v;
    try {
      v = ROTAS[rota]();
    } catch (e) {
      console.error(e);
      tela.innerHTML = '<div class="vazio"><span class="em">😕</span><b>Algo deu errado</b>Recarregue o app e tente de novo.</div>';
      return;
    }
    tela.innerHTML = v.html || '';
    if (typeof v.montar === 'function') {
      try { v.montar(tela); } catch (e) { console.error(e); }
    }
    atualizarMenu(rota);
    atualizarTopo();
    aplicarRadio();
    if (rota !== 'admin') window.scrollTo(0, 0);
    if (rota === 'mais') mostrarBannerInstalar();
    if (window.IBNM.Extras && window.IBNM.Extras.aposRender) {
      try { window.IBNM.Extras.aposRender(rota, tela); } catch (e) { console.error(e); }
    }
    UI.animarEntrada(tela);
  }

  function atualizarMenu(rota) {
    var mapa = { inicio: 'inicio', devocional: 'devocional', agenda: 'agenda', programacoes: 'mais', radio: 'mais', palavra: 'mais', oferta: 'oferta', oracao: 'mais', igreja: 'mais', mais: 'mais', ajuda: 'mais', entrar: 'mais', perfil: 'mais', admin: 'mais' };
    var ativo = mapa[rota] || (EXTRA[rota] && EXTRA[rota].menu) || 'mais';
    UI.$$('#menu button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-rota') === ativo);
    });
  }

  /* ---------------- rádio (player e programação em js/radio.js) ---------------- */
  function aplicarRadio() { if (window.IBNM.Radio) window.IBNM.Radio.aplicar(); }
  function tocarRadio() { if (window.IBNM.Radio) window.IBNM.Radio.alternar(); }

  /* ---------------- instalar no celular ---------------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    App.instalou = e;
    if (App.rotaAtual === 'mais') mostrarBannerInstalar();
  });

  function mostrarBannerInstalar() {
    if (!App.instalou) return;
    if (sessionStorage.getItem('ibnm.banner.fechado') === '1') return;
    if (document.getElementById('bannerInstalar')) return;
    var tela = document.getElementById('tela');
    if (!tela) return;
    var div = document.createElement('div');
    div.id = 'bannerInstalar';
    div.className = 'banner-instalar';
    div.innerHTML = '<div style="font-size:1.4rem">📲</div>' +
      '<div style="flex:1;min-width:0"><b>Instalar o app no celular</b>' +
      '<small>Fica com ícone na tela inicial, igual a um aplicativo.</small></div>' +
      '<button class="btn btn-dourado btn-pequeno" id="bInstalar">Instalar</button>' +
      '<button class="mini" id="bFechar" aria-label="Fechar">✕</button>';
    tela.appendChild(div);
    document.getElementById('bInstalar').onclick = function () {
      if (!App.instalou) return;
      App.instalou.prompt();
      App.instalou.userChoice.then(function () { App.instalou = null; div.remove(); });
    };
    document.getElementById('bFechar').onclick = function () {
      sessionStorage.setItem('ibnm.banner.fechado', '1');
      div.remove();
    };
  }

  /* ---------------- recarregar dados ---------------- */
  function recarregar() {
    Views.usarCache();
    return Views.carregarTudo().then(function () {
      render();
    });
  }

  /* ---------------- início ---------------- */
  function aplicarRedes() {
    var links = Views.config().links || {};
    var faixa = document.getElementById('faixaRedes');
    var ig = document.getElementById('linkInsta');
    var yt = document.getElementById('linkYoutube');
    if (!faixa || !ig || !yt) return;
    if (links.instagram) { ig.href = links.instagram; ig.hidden = false; } else { ig.hidden = true; }
    if (links.youtube) { yt.href = links.youtube; yt.hidden = false; } else { yt.hidden = true; }
    faixa.hidden = !(links.instagram || links.youtube);
  }

  function aplicarConfig() {
    atualizarTopo();
    aplicarRedes();
    aplicarRadio();
    if (document.getElementById('tela')) render();
  }

  function iniciar() {
    UI.aplicarFonte(UI.fonteAtual());
    Auth.carregarSessao();

    /* volta do login com Google */
    var retorno = Auth.tratarRetorno();
    if (retorno && retorno.ok === false) {
      setTimeout(function () { UI.toast(retorno.erro || 'Não foi possível entrar com o Google.'); }, 700);
    }
    /* quem entrou pelo Google volta direto para a tela que queria */
    if (retorno && retorno.ok) {
      var destinoGoogle = '';
      try { destinoGoogle = sessionStorage.getItem('ibnm.depoisLogin') || ''; sessionStorage.removeItem('ibnm.depoisLogin'); } catch (e) {}
      if (destinoGoogle && location.hash !== destinoGoogle) {
        try { history.replaceState(null, '', location.pathname + location.search + destinoGoogle); } catch (e) { location.hash = destinoGoogle; }
      }
    }

    /* polimento: tema, boas-vindas, notificações, atualização automática */
    if (window.IBNM.Extras && window.IBNM.Extras.iniciar) {
      try { window.IBNM.Extras.iniciar(); } catch (e) { console.error(e); }
    }

    /* primeira pintura com o que estiver salvo */
    Views.usarCache();
    atualizarTopo();
    aplicarRedes();
    render();

    var pronto = Auth.logado()
      ? DB.garantirPerfil().catch(function () { return null; }).then(function () { return Auth.renovar(false); })
      : Promise.resolve(null);

    pronto.then(function () {
      return Views.carregarTudo();
    }).then(function () {
      if (retorno && retorno.ok) UI.toast('Bem-vindo(a)! Você entrou com o Google.');
      render();
      atualizarTopo();
      aplicarRedes();
      aplicarRadio();
      estadoOffline(navigator.onLine === false);
    }).catch(function () {
      estadoOffline(true);
    });

    /* mantém a sessão viva */
    setInterval(function () { if (Auth.logado()) Auth.renovar(false); }, 4 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Auth.logado()) Auth.renovar(false);
    });

    /* links internos */
    document.addEventListener('click', function (ev) {
      var alvo = ev.target.closest ? ev.target.closest('[data-ir]') : null;
      if (alvo) {
        ev.preventDefault();
        /* botões "Entrar para..." guardam para onde voltar depois do login */
        var voltar = alvo.getAttribute('data-voltar');
        if (voltar && !Auth.logado()) {
          try { sessionStorage.setItem('ibnm.depoisLogin', voltar); } catch (e) {}
        }
        ir(alvo.getAttribute('data-ir'));
      }
    });

    /* menu inferior */
    UI.$$('#menu button').forEach(function (b) {
      b.onclick = function () { ir(b.getAttribute('data-rota')); };
    });

    var bFonte = document.getElementById('btnFonte');
    if (bFonte) bFonte.onclick = UI.escolherFonte;

    var bOfertar = document.getElementById('btnOfertar');
    if (bOfertar) bOfertar.onclick = function () { ir('#/oferta'); };

    var bRadioTopo = document.getElementById('btnRadio');
    if (bRadioTopo) bRadioTopo.onclick = function () { ir('#/radio'); };

    var play = document.getElementById('radioPlay');
    if (play) play.onclick = function () { tocarRadio(); };

    var areaRadio = document.querySelector('#radioBar .rt');
    if (areaRadio) areaRadio.onclick = function () { ir('#/radio'); };

    var fecharRadio = document.getElementById('radioX');
    if (fecharRadio) fecharRadio.onclick = function () { if (window.IBNM.Radio) window.IBNM.Radio.fechar(); };

    window.addEventListener('online', function () { estadoOffline(false); recarregar(); });
    window.addEventListener('offline', function () { estadoOffline(true); });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register(CFG.PASTA_APP + 'sw.js', { scope: CFG.PASTA_APP }).catch(function () {});
      });
    }
  }

  function estadoOffline(sim) {
    var el = document.getElementById('offline');
    if (!el) return;
    el.hidden = !sim;
  }

  App.ir = ir;
  App.render = render;
  App.rotaLimpa = rotaLimpa;
  App.atualizarTopo = atualizarTopo;
  App.recarregar = recarregar;
  App.aplicarConfig = aplicarConfig;
  App.aplicarRadio = aplicarRadio;
  App.tocarRadio = tocarRadio;
  App.iniciar = iniciar;
  window.App = App;

  /* começa */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  window.addEventListener('hashchange', render);
})();

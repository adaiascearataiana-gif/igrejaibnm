/* ============================================================
   RÁDIO IBNM — motor de programação, player e tela do ouvinte

   Como funciona (rádio "automática"):
   - O administrador cadastra músicas, playlists e a grade de horários.
   - A cada instante, o motor calcula QUAL música está no ar e em que
     segundo ela está. O cálculo usa só o relógio e a grade, então todos
     os ouvintes escutam a mesma coisa ao mesmo tempo, como numa rádio.
   - Ao apertar play, o ouvinte "entra" na programação no ponto certo.
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Views = window.IBNM.Views;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;

  var FUSO_PADRAO = 'America/Fortaleza';
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var CATEGORIAS = {
    louvor: 'Louvor', adoracao: 'Adoração', hino: 'Hino', infantil: 'Infantil',
    pregacao: 'Pregação', vinheta: 'Vinheta', aviso: 'Aviso', outros: 'Outros'
  };

  /* ============================================================
     MOTOR (funções puras — não mexem na tela nem no áudio)
     ============================================================ */
  var Motor = {};
  var fmtCache = {};
  var DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatador(fuso) {
    if (fmtCache[fuso] !== undefined) return fmtCache[fuso];
    var f = null;
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: fuso, hourCycle: 'h23', weekday: 'short',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch (e) { f = null; }
    fmtCache[fuso] = f;
    return f;
  }

  /* data e hora na cidade da igreja (não no relógio do aparelho) */
  function partes(ts, fuso) {
    var f = formatador(fuso || FUSO_PADRAO) || formatador(FUSO_PADRAO);
    if (f) {
      var o = {};
      f.formatToParts(new Date(ts)).forEach(function (x) { o[x.type] = x.value; });
      var h = Number(o.hour) % 24;
      return {
        ano: Number(o.year), mes: Number(o.month), dia: Number(o.day),
        dow: DOW[o.weekday], seg: h * 3600 + Number(o.minute) * 60 + Number(o.second)
      };
    }
    var d = new Date(ts);
    return { ano: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate(), dow: d.getDay(), seg: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() };
  }

  function dataChave(ts, fuso) {
    var p = partes(ts, fuso);
    return p.ano + '-' + pad(p.mes) + '-' + pad(p.dia);
  }

  function paraSeg(hora) {
    var p = String(hora || '0:0:0').split(':');
    return Number(p[0] || 0) * 3600 + Number(p[1] || 0) * 60 + Number(p[2] || 0);
  }

  function semente(txt) {
    var h = 1779033703 ^ txt.length;
    for (var i = 0; i < txt.length; i++) {
      h = Math.imul(h ^ txt.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }

  function aleatorio(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* mesma ordem "embaralhada" para todo mundo (depende só da chave) */
  function embaralhar(lista, chave) {
    var r = aleatorio(semente(String(chave)));
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* prepara índices para consulta rápida */
  Motor.indexar = function (d) {
    d = d || {};
    d.musicas = d.musicas || [];
    d.playlists = d.playlists || [];
    d.itens = d.itens || [];
    d.grade = d.grade || [];
    d._m = {};
    d._pl = {};
    d._it = {};
    d.musicas.forEach(function (m) { d._m[m.id] = m; });
    d.playlists.forEach(function (p) { d._pl[p.id] = p; });
    d.itens.slice().sort(function (a, b) { return (a.ordem - b.ordem) || (a.criado_em < b.criado_em ? -1 : 1); }).forEach(function (i) {
      (d._it[i.playlist_id] = d._it[i.playlist_id] || []).push(i);
    });
    return d;
  };

  function faixaValida(m) {
    return m && m.ativo !== false && Number(m.duracao_seg) > 0 && m.url;
  }

  function paraFaixa(m) {
    return {
      id: m.id, titulo: m.titulo || 'Sem título', artista: m.artista || '', album: m.album || '',
      categoria: m.categoria || '', url: m.url, capa: m.capa || '', duracao: Number(m.duracao_seg)
    };
  }

  function faixasDaPlaylist(d, plId, chave) {
    var pl = d._pl[plId];
    if (!pl || pl.ativa === false) return [];
    var lista = (d._it[plId] || []).map(function (i) { return d._m[i.musica_id]; })
      .filter(faixaValida).map(paraFaixa);
    if (pl.embaralhar) lista = embaralhar(lista, chave + '|' + plId);
    return lista;
  }

  function todasAtivas(d) {
    return d.musicas.filter(faixaValida).map(paraFaixa).sort(function (a, b) {
      return a.titulo < b.titulo ? -1 : a.titulo > b.titulo ? 1 : (a.id < b.id ? -1 : 1);
    });
  }

  /* descobre qual programa da grade está no ar neste dia/hora */
  function acharBloco(grade, dow, seg) {
    var cands = [];
    [0, 1].forEach(function (desloc) {
      var dowAlvo = desloc ? (dow + 6) % 7 : dow;
      var agora = seg + desloc * 86400;
      grade.forEach(function (g) {
        if (g.ativo === false) return;
        var especifico = g.dia_semana !== null && g.dia_semana !== undefined && g.dia_semana !== '';
        if (especifico && Number(g.dia_semana) !== dowAlvo) return;
        var ini = paraSeg(g.hora_ini);
        var fim = paraSeg(g.hora_fim);
        if (fim <= ini) fim += 86400;
        if (desloc === 1 && fim <= 86400) return;
        if (agora >= ini && agora < fim) {
          cands.push({ g: g, ini: ini, fim: fim, desloc: desloc, especifico: especifico, absIni: ini - desloc * 86400 });
        }
      });
    });
    if (!cands.length) return null;
    cands.sort(function (a, b) {
      if (a.especifico !== b.especifico) return a.especifico ? -1 : 1;
      return b.absIni - a.absIni;
    });
    return cands[0];
  }

  /* O QUE ESTÁ NO AR em um instante (ts, em milissegundos) */
  Motor.noAr = function (d, ts, cfg) {
    cfg = cfg || {};
    var fuso = cfg.fuso || FUSO_PADRAO;
    var p = partes(ts, fuso);
    var agoraSeg = p.seg + (((ts % 1000) + 1000) % 1000) / 1000;
    var bloco = acharBloco(d.grade, p.dow, p.seg);
    var faixas = [];
    var secNo = 0;
    var chave = '';
    var programa = null;
    var infoBloco = null;

    if (bloco) {
      var secIni = bloco.ini - bloco.desloc * 86400;
      secNo = agoraSeg - secIni;
      chave = bloco.g.id + '|' + dataChave(ts - secNo * 1000, fuso);
      faixas = faixasDaPlaylist(d, bloco.g.playlist_id, chave);
      if (faixas.length) { programa = bloco.g; infoBloco = bloco; }
    }

    var padrao = false;
    if (!faixas.length) {
      padrao = true;
      secNo = agoraSeg;
      chave = 'padrao|' + dataChave(ts, fuso);
      if (cfg.playlist_padrao) faixas = faixasDaPlaylist(d, cfg.playlist_padrao, chave);
      if (!faixas.length) faixas = embaralhar(todasAtivas(d), chave);
    }
    if (!faixas.length) return { vazio: true, programa: null, bloco: null };

    var total = 0;
    faixas.forEach(function (f) { total += f.duracao; });
    var pos = ((secNo % total) + total) % total;
    var acum = 0;
    var idx = 0;
    for (var i = 0; i < faixas.length; i++) {
      if (pos < acum + faixas[i].duracao) { idx = i; break; }
      acum += faixas[i].duracao;
      idx = i;
    }
    var f = faixas[idx];
    var offset = Math.max(0, pos - acum);
    return {
      vazio: false, programa: programa, bloco: infoBloco, padrao: padrao, faixa: f,
      offset: offset, restante: Math.max(0, f.duracao - offset), indice: idx, total: faixas.length, chave: chave
    };
  };

  /* próxima música (olha para o instante em que a atual termina) */
  Motor.seguinte = function (d, ts, cfg, atual) {
    atual = atual || Motor.noAr(d, ts, cfg);
    if (atual.vazio) return null;
    var t = ts + atual.restante * 1000 + 700;
    var n = Motor.noAr(d, t, cfg);
    return n.vazio ? null : { faixa: n.faixa, inicio: t, programa: n.programa };
  };

  /* últimas músicas que tocaram (da mais recente para a mais antiga) */
  Motor.anteriores = function (d, ts, cfg, quantas) {
    var out = [];
    var atual = Motor.noAr(d, ts, cfg);
    if (atual.vazio) return out;
    var t = ts - atual.offset * 1000 - 700;
    for (var i = 0; i < (quantas || 5); i++) {
      var a = Motor.noAr(d, t, cfg);
      if (a.vazio) break;
      var ini = t - a.offset * 1000;
      out.push({ faixa: a.faixa, inicio: ini });
      t = ini - 700;
    }
    return out;
  };

  /* programas de um dia da semana (para mostrar a grade) */
  Motor.gradeDoDia = function (d, dow) {
    return d.grade.filter(function (g) {
      if (g.ativo === false) return false;
      var especifico = g.dia_semana !== null && g.dia_semana !== undefined && g.dia_semana !== '';
      return !especifico || Number(g.dia_semana) === dow;
    }).sort(function (a, b) { return paraSeg(a.hora_ini) - paraSeg(b.hora_ini); });
  };

  /* próximo programa que ainda vai começar */
  Motor.proximoPrograma = function (d, ts, cfg) {
    var fuso = (cfg && cfg.fuso) || FUSO_PADRAO;
    var p = partes(ts, fuso);
    var melhor = null;
    for (var dia = 0; dia < 8 && !melhor; dia++) {
      var dow = (p.dow + dia) % 7;
      var lista = Motor.gradeDoDia(d, dow);
      for (var i = 0; i < lista.length; i++) {
        var ini = paraSeg(lista[i].hora_ini);
        if (dia === 0 && ini <= p.seg) continue;
        melhor = { g: lista[i], dias: dia, ini: ini };
        break;
      }
    }
    return melhor;
  };

  Motor.partes = partes;
  Motor.paraSeg = paraSeg;

  /* ============================================================
     ESTADO E DADOS
     ============================================================ */
  var R = {
    dados: null, carregadoEm: 0, carregando: null,
    tocando: false, trocando: false, buffering: false,
    chave: null, atual: null, ouvintes: null,
    sono: null, fechada: false, iniciado: false,
    diaSel: null, listasChave: '', pedidoEm: 0,
    ultimoErro: 0, msChave: '', preUrl: ''
  };

  function cfgR() { return (Views.config().radio) || {}; }
  function modo() { var r = cfgR(); return r.modo || (r.url ? 'stream' : 'automatica'); }
  function ligada() {
    var r = cfgR();
    if (!r.ativa) return false;
    return modo() === 'stream' ? !!r.url : true;
  }
  function elAudio() { return document.getElementById('radioAudio'); }
  function $id(id) { return document.getElementById(id); }

  function mmss(seg) {
    seg = Math.max(0, Math.floor(seg || 0));
    return Math.floor(seg / 60) + ':' + pad(seg % 60);
  }
  function horaTxt(seg) {
    seg = Math.floor(seg || 0);
    return pad(Math.floor(seg / 3600) % 24) + ':' + pad(Math.floor((seg % 3600) / 60));
  }
  function horaDoInstante(ts) {
    var p = partes(ts, cfgR().fuso);
    return horaTxt(p.seg);
  }

  /* busca todas as linhas (o servidor devolve no máximo 1000 por vez) */
  function listarTudo(tabela, opcoes) {
    var tudo = [];
    function pagina(offset) {
      return DB.Tabela.listar(tabela, Object.assign({}, opcoes, { limite: 1000, offset: offset })).then(function (r) {
        tudo = tudo.concat(r || []);
        if (r && r.length >= 1000) return pagina(offset + 1000);
        return tudo;
      });
    }
    return pagina(0);
  }

  function carregar(forcar, ignorarLigada) {
    if (!ignorarLigada && (!ligada() || modo() !== 'automatica')) return Promise.resolve(R.dados);
    if (!forcar && R.dados && Date.now() - R.carregadoEm < 120000) return Promise.resolve(R.dados);
    if (R.carregando) return R.carregando;
    R.carregando = Promise.all([
      listarTudo('ibnm_radio_musicas', { filtros: { ativo: 'eq.true' }, ordem: 'id.asc' }),
      DB.Tabela.listar('ibnm_radio_playlists', { filtros: { ativa: 'eq.true' }, limite: 500 }),
      listarTudo('ibnm_radio_playlist_itens', { ordem: 'id.asc' }),
      DB.Tabela.listar('ibnm_radio_grade', { filtros: { ativo: 'eq.true' }, limite: 1000 })
    ]).then(function (r) {
      var bruto = { musicas: r[0], playlists: r[1], itens: r[2], grade: r[3] };
      R.dados = Motor.indexar(bruto);
      R.carregadoEm = Date.now();
      DB.Cache.guardar('radio', bruto);
      return R.dados;
    }).catch(function () {
      if (!R.dados) {
        var c = DB.Cache.pegar('radio');
        if (c && c.dados) R.dados = Motor.indexar(c.dados);
      }
      return R.dados;
    }).then(function (d) {
      R.carregando = null;
      tick();
      return d;
    });
    return R.carregando;
  }

  /* o que está no ar AGORA, já no formato que a tela usa */
  function estado(ts) {
    var r = cfgR();
    var m = modo();
    if (m === 'stream') {
      return { tipo: 'stream', url: r.url, titulo: r.ao_vivo_titulo || r.nome || 'Rádio IBNM', artista: r.slogan || '', capa: r.capa || '', programa: null };
    }
    if (r.ao_vivo && r.url) {
      return { tipo: 'vivo', url: r.url, titulo: r.ao_vivo_titulo || 'Transmissão ao vivo', artista: r.nome || 'Rádio IBNM', capa: r.capa || '', programa: null };
    }
    if (!R.dados) return { tipo: 'carregando', titulo: 'Carregando a programação…', artista: '', capa: r.capa || '', programa: null };
    var a = Motor.noAr(R.dados, ts, r);
    if (a.vazio) return { tipo: 'vazio', titulo: 'Programação em preparo', artista: 'Volte em breve', capa: r.capa || '', programa: null };
    return {
      tipo: 'auto', url: a.faixa.url, faixa: a.faixa, titulo: a.faixa.titulo, artista: a.faixa.artista,
      capa: a.faixa.capa || r.capa || '', offset: a.offset, duracao: a.faixa.duracao, restante: a.restante,
      programa: a.programa, padrao: a.padrao, motor: a, ts: ts
    };
  }

  /* ============================================================
     PLAYER
     ============================================================ */
  function chaveDe(e) {
    if (e.tipo === 'auto') return 'f:' + e.faixa.id;
    if (e.tipo === 'stream' || e.tipo === 'vivo') return 's:' + e.url;
    return 'x';
  }

  function carregarFaixa(e) {
    var audio = elAudio();
    if (!audio) return;
    R.trocando = true;
    R.buffering = true;
    R.chave = chaveDe(e);
    audio.src = e.url;
    var ir = function () {
      audio.removeEventListener('loadedmetadata', ir);
      if (e.tipo === 'auto') {
        var n = estado(Date.now());
        if (n.tipo === 'auto' && n.faixa.id === e.faixa.id) {
          try { audio.currentTime = Math.max(0, Math.min(n.offset, (audio.duration || 1e9) - 0.5)); } catch (x) {}
        }
      }
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    };
    audio.addEventListener('loadedmetadata', ir);
    var p0 = audio.play();
    if (p0 && p0.catch) {
      p0.catch(function (err) {
        if (err && err.name === 'NotAllowedError') {
          R.tocando = false;
          UI.toast('Toque no botão de play para ouvir.');
          notificar();
        }
      });
    }
    if (e.tipo === 'auto') {
      DB.rpc('ibnm_radio_tocou', { p_musica: e.faixa.id, p_sessao: sessaoId() }).catch(function () {});
    }
    setTimeout(function () { R.trocando = false; }, 1500);
  }

  function pararAudio() {
    var audio = elAudio();
    if (!audio) return;
    R.trocando = true;
    audio.pause();
    audio.removeAttribute('src');
    try { audio.load(); } catch (e) {}
    R.chave = null;
    R.buffering = false;
    setTimeout(function () { R.trocando = false; }, 400);
  }

  /* mantém o áudio igual ao que está no ar */
  function sincronizar() {
    var audio = elAudio();
    var e = R.atual;
    if (!audio || !e) return;
    if (e.tipo === 'vazio' || e.tipo === 'carregando') {
      if (R.chave) pararAudio();
      return;
    }
    var chave = chaveDe(e);
    if (chave !== R.chave) { carregarFaixa(e); return; }
    if (e.tipo === 'auto') {
      var fora = Math.abs((audio.currentTime || 0) - e.offset);
      if (audio.readyState >= 2 && !audio.seeking && fora > 6 && !R.trocando) {
        try { audio.currentTime = Math.min(e.offset, (audio.duration || 1e9) - 0.5); } catch (x) {}
      }
      if (audio.paused && R.tocando && !R.trocando && audio.readyState >= 2) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
      }
      /* deixa a próxima música baixando antes de acabar a atual */
      if (e.restante < 25 && R.dados) {
        var s = Motor.seguinte(R.dados, Date.now(), cfgR(), e.motor);
        if (s && s.faixa.url !== R.preUrl) {
          R.preUrl = s.faixa.url;
          try {
            if (!R.pre) R.pre = new Audio();
            R.pre.preload = 'auto';
            R.pre.src = s.faixa.url;
          } catch (x) {}
        }
      }
    }
  }

  function tocar() {
    if (!ligada()) { UI.toast('A rádio está desligada.'); return; }
    var audio = elAudio();
    if (!audio) return;
    R.tocando = true;
    R.atual = estado(Date.now());
    if (R.atual.tipo === 'carregando') {
      UI.toast('Carregando a programação…');
      carregar(true).then(function () {
        R.atual = estado(Date.now());
        if (R.tocando) sincronizar();
        notificar();
      });
      notificar();
      return;
    }
    if (R.atual.tipo === 'vazio') {
      R.tocando = false;
      UI.toast('Ainda não há músicas programadas.');
      notificar();
      return;
    }
    R.chave = null;
    sincronizar();
    batida();
    notificar();
  }

  function pausar() {
    R.tocando = false;
    pararAudio();
    notificar();
  }

  function alternar() {
    if (R.tocando) pausar(); else tocar();
  }

  function fechar() {
    R.fechada = true;
    try { sessionStorage.setItem('ibnm.radio.fechada', '1'); } catch (e) {}
    pausar();
    aplicarBarra();
  }

  /* ---------- ouvintes online ---------- */
  function sessaoId() {
    try {
      var s = sessionStorage.getItem('ibnm.radio.sessao');
      if (!s) {
        s = 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem('ibnm.radio.sessao', s);
      }
      return s;
    } catch (e) { return 'o' + Math.random().toString(36).slice(2, 14); }
  }

  function batida() {
    DB.rpc('ibnm_radio_batida', { p_sessao: sessaoId() }).then(function (n) {
      R.ouvintes = Number(n) || 0;
      notificar();
    }).catch(function () {});
  }

  function contagem() {
    DB.rpc('ibnm_radio_contagem', {}).then(function (n) {
      R.ouvintes = Number(n) || 0;
      notificar();
    }).catch(function () {});
  }

  /* ---------- timer para dormir ---------- */
  function definirSono(min) {
    if (R.sono && R.sono.t) clearTimeout(R.sono.t);
    if (!min) { R.sono = null; UI.toast('Timer desligado.'); notificar(); return; }
    R.sono = {
      fim: Date.now() + min * 60000,
      t: setTimeout(function () {
        R.sono = null;
        pausar();
        UI.toast('Rádio pausada pelo timer. Boa noite! 🌙');
      }, min * 60000)
    };
    UI.toast('A rádio vai pausar em ' + min + ' minutos.');
    notificar();
  }

  function abrirSono() {
    var ops = [15, 30, 45, 60, 90];
    UI.abrirFolha({
      titulo: 'Timer para dormir',
      sub: 'A rádio pausa sozinha depois do tempo escolhido.',
      html: '<div class="grid2" style="gap:8px">' + ops.map(function (m) {
        return '<button class="btn btn-sec" data-sono="' + m + '">' + m + ' minutos</button>';
      }).join('') + '</div>' +
        (R.sono ? '<button class="btn btn-perigo btn-bloco mt14" data-sono="0">Desligar o timer</button>' : ''),
      montar: function (raiz) {
        UI.$$('[data-sono]', raiz).forEach(function (b) {
          b.onclick = function () { definirSono(Number(b.getAttribute('data-sono'))); UI.fecharFolha(); };
        });
      }
    });
  }

  /* ---------- tela de bloqueio do celular ---------- */
  function mediaSession(e) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      var chave = chaveDe(e) + '|' + R.tocando;
      if (chave === R.msChave) return;
      R.msChave = chave;
      var capa = e.capa || (CFG.URL_APP + 'icons/icon-512.png');
      navigator.mediaSession.metadata = new MediaMetadata({
        title: e.titulo || 'Rádio IBNM',
        artist: e.artista || '',
        album: cfgR().nome || 'Rádio IBNM',
        artwork: [{ src: capa, sizes: '512x512' }]
      });
      navigator.mediaSession.playbackState = R.tocando ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', function () { if (!R.tocando) tocar(); });
      navigator.mediaSession.setActionHandler('pause', function () { if (R.tocando) pausar(); });
      navigator.mediaSession.setActionHandler('stop', function () { if (R.tocando) pausar(); });
    } catch (x) {}
  }

  /* ============================================================
     ATUALIZAÇÃO DA TELA
     ============================================================ */
  var ICONE_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>';
  var ICONE_PAUSA = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var EQ = '<span class="eq"><i></i><i></i><i></i></span>';

  function seloDe(e) {
    if (e.tipo === 'vivo' || e.tipo === 'stream') return { txt: 'AO VIVO', cls: 'vivo' };
    if (e.tipo === 'auto') return { txt: 'NO AR', cls: 'noar' };
    return { txt: 'EM BREVE', cls: 'breve' };
  }

  function setHtml(id, html) {
    var el = $id(id);
    if (el && el.getAttribute('data-h') !== html) { el.innerHTML = html; el.setAttribute('data-h', html); }
  }
  function setTxt(id, txt) {
    var el = $id(id);
    if (el && el.textContent !== txt) el.textContent = txt;
  }

  function aplicarBarra() {
    var barra = $id('radioBar');
    var btnTopo = $id('btnRadio');
    if (!barra) return;
    var lig = ligada();
    if (btnTopo) btnTopo.hidden = !lig;
    if (!lig || R.fechada || (location.hash || '').indexOf('#/radio') === 0) {
      barra.hidden = true;
      return;
    }
    barra.hidden = false;
    var e = R.atual || estado(Date.now());
    var capa = $id('radioCapa');
    if (capa) {
      var img = e.capa || cfgR().capa || '';
      if (img) { if (capa.getAttribute('src') !== img) capa.src = img; capa.hidden = false; } else { capa.hidden = true; }
    }
    setTxt('radioNome', cfgR().nome || 'Rádio IBNM');
    var s = seloDe(e);
    var st = '';
    if (R.tocando && R.buffering && e.tipo !== 'vazio') st = '<span class="ao-vivo"></span> Conectando…';
    else if (e.tipo === 'auto' || e.tipo === 'vivo' || e.tipo === 'stream') {
      st = (R.tocando ? EQ : (s.cls === 'vivo' ? '<span class="ao-vivo"></span>' : '♪')) + ' ' + UI.esc(e.titulo) + (e.artista ? ' — ' + UI.esc(e.artista) : '');
    } else st = UI.esc(e.titulo);
    setHtml('radioStatus', st);
    var b = $id('radioPlay');
    if (b) {
      var h = R.tocando ? ICONE_PAUSA : ICONE_PLAY;
      if (b.getAttribute('data-h') !== h) { b.innerHTML = h; b.setAttribute('data-h', h); }
      b.setAttribute('aria-label', R.tocando ? 'Pausar rádio' : 'Tocar rádio');
    }
  }

  function atualizarCartaoInicio() {
    var c = $id('rcTitulo');
    if (!c) return;
    var e = R.atual || estado(Date.now());
    var s = seloDe(e);
    setTxt('rcTitulo', e.titulo + (e.artista && e.tipo === 'auto' ? ' — ' + e.artista : ''));
    var selo = $id('rcSelo');
    if (selo) { selo.className = 'rp-selo ' + s.cls; setHtml('rcSelo', '<i></i> ' + s.txt); }
    var b = $id('rcPlay');
    if (b) {
      var h = R.tocando ? ICONE_PAUSA : ICONE_PLAY;
      if (b.getAttribute('data-h') !== h) { b.innerHTML = h; b.setAttribute('data-h', h); }
    }
  }

  function notificar() {
    var e = R.atual || estado(Date.now());
    aplicarBarra();
    atualizarCartaoInicio();
    atualizarPagina(e);
    mediaSession(e);
  }

  function tick() {
    if (!ligada()) return;
    R.atual = estado(Date.now());
    if (R.tocando) sincronizar();
    notificar();
  }

  /* ============================================================
     TELA DO OUVINTE  (#/radio)
     ============================================================ */
  function tela() {
    var voltar = '<div class="detalhe-topo"><button class="voltar" data-ir="#/inicio">← Início</button></div>';
    if (!ligada()) {
      return { html: voltar + Views.vazio('📻', 'Rádio fora do ar', 'A rádio da igreja ainda não foi ligada. Volte em breve!') };
    }
    var html = voltar +
      '<section class="rp-hero">' +
      '<div class="rp-capa" id="rpCapa"></div>' +
      '<div class="rp-selo" id="rpSelo"></div>' +
      '<h2 id="rpNome"></h2><p class="rp-slogan" id="rpSlogan"></p>' +
      '<div class="rp-agora"><small>Tocando agora</small><b id="rpTitulo">…</b><span id="rpArtista"></span></div>' +
      '<div class="rp-prog" id="rpProg"><div class="rp-barra"><i id="rpBarra"></i></div>' +
      '<div class="rp-tempos"><span id="rpTempo">0:00</span><span id="rpDur">0:00</span></div></div>' +
      '<div class="rp-controles">' +
      '<button class="rp-btn" id="rpSono" aria-label="Timer para dormir" title="Timer para dormir">😴<small id="rpSonoTxt"></small></button>' +
      '<button class="rp-play" id="rpPlay" aria-label="Tocar rádio"></button>' +
      '<button class="rp-btn" id="rpComp" aria-label="Compartilhar" title="Compartilhar">🔗</button>' +
      '</div>' +
      '<div class="rp-vol"><span>🔈</span><input type="range" id="rpVolume" min="0" max="100" step="1" aria-label="Volume"><span>🔊</span></div>' +
      '<div class="rp-ouv" id="rpOuv"></div>' +
      '</section>' +

      '<section class="secao"><div class="sec-topo"><h3 class="sec-titulo">No ar agora</h3></div><div class="card" id="rpPrograma"></div></section>' +
      '<section class="secao" id="rpSecSeg"><div class="sec-topo"><h3 class="sec-titulo">A seguir</h3></div><div class="card" id="rpSeguinte"></div></section>' +
      (cfgR().mensagem ? '<section class="secao"><div class="aviso"><span class="aviso-ic">💬</span><div><b>Recado da rádio</b><p>' + UI.esc(cfgR().mensagem) + '</p></div></div></section>' : '') +
      '<section class="secao" id="rpSecGrade"><div class="sec-topo"><h3 class="sec-titulo">Programação</h3></div><div class="rp-dias" id="rpDias"></div><div class="card" id="rpGrade"></div></section>' +
      '<section class="secao" id="rpSecHist"><div class="sec-topo"><h3 class="sec-titulo">Tocou há pouco</h3></div><div class="card" id="rpHist"></div></section>' +
      '<section class="secao"><div class="sec-topo"><h3 class="sec-titulo">Peça uma música</h3></div><div class="card" id="rpPedido"></div></section>';

    return {
      html: html,
      montar: function () {
        R.listasChave = '';
        R.diaSel = null;
        carregar(false).then(function () { tick(); });
        contagem();
        var vol = 80;
        try { vol = Number(localStorage.getItem('ibnm.radio.vol') || 80); } catch (e) {}
        var rv = $id('rpVolume');
        rv.value = vol;
        var audio = elAudio();
        if (audio) audio.volume = vol / 100;
        rv.oninput = function () {
          var v = Number(rv.value);
          if (elAudio()) elAudio().volume = v / 100;
          try { localStorage.setItem('ibnm.radio.vol', String(v)); } catch (e) {}
        };
        $id('rpPlay').onclick = alternar;
        $id('rpSono').onclick = abrirSono;
        $id('rpComp').onclick = function () {
          UI.compartilhar({ titulo: cfgR().nome || 'Rádio IBNM', texto: 'Ouça a ' + (cfgR().nome || 'Rádio IBNM') + ' ao vivo!', url: CFG.URL_APP + '#/radio' });
        };
        montarPedido();
        atualizarPagina(R.atual || estado(Date.now()));
      }
    };
  }

  function montarPedido() {
    var box = $id('rpPedido');
    if (!box) return;
    if (!Auth.logado()) {
      box.innerHTML = '<p class="small" style="margin:0 0 10px">Entre no app para pedir uma música ou mandar uma dedicatória para a igreja.</p>' +
        '<button class="btn btn-dourado btn-bloco" data-ir="#/entrar" data-voltar="#/radio">Entrar para pedir uma música</button>';
      return;
    }
    box.innerHTML =
      '<div class="campo"><label for="rpPedMusica">Qual música você quer ouvir?</label><input id="rpPedMusica" maxlength="120" placeholder="Nome da música ou do cantor"></div>' +
      '<div class="campo"><label for="rpPedMsg">Mensagem ou dedicatória (opcional)</label><textarea id="rpPedMsg" maxlength="400" style="min-height:80px" placeholder="Ex.: Para minha família, com carinho."></textarea></div>' +
      '<button class="btn btn-primario btn-bloco" id="rpPedEnviar">Enviar pedido</button><div id="rpPedMsgBox"></div>';
    $id('rpPedEnviar').onclick = function () {
      var b = this;
      var msg = $id('rpPedMsgBox');
      var musica = $id('rpPedMusica').value.trim();
      var texto = $id('rpPedMsg').value.trim();
      if (!musica) { msg.innerHTML = '<div class="msg-erro">Escreva o nome da música.</div>'; return; }
      if (Date.now() - R.pedidoEm < 60000) { msg.innerHTML = '<div class="msg-erro">Aguarde um minuto para enviar outro pedido.</div>'; return; }
      b.disabled = true; b.textContent = 'Enviando…';
      DB.Tabela.inserir('ibnm_radio_pedidos', {
        nome: (Auth.perfil && Auth.perfil.nome) || '',
        musica: musica, mensagem: texto
      }).then(function () {
        R.pedidoEm = Date.now();
        $id('rpPedMusica').value = '';
        $id('rpPedMsg').value = '';
        msg.innerHTML = '<div class="msg-ok">Pedido enviado! A equipe da rádio vai receber. 🙏</div>';
      }).catch(function (err) {
        msg.innerHTML = '<div class="msg-erro">' + UI.esc(err.message) + '</div>';
      }).then(function () { b.disabled = false; b.textContent = 'Enviar pedido'; });
    };
  }

  function atualizarPagina(e) {
    if (!$id('rpTitulo')) return;
    var r = cfgR();
    var s = seloDe(e);
    var auto = e.tipo === 'auto';
    var capa = $id('rpCapa');
    if (capa) {
      var img = e.capa || r.capa || '';
      var h = img ? '<img src="' + UI.esc(img) + '" alt="">' : '<span>📻</span>';
      if (capa.getAttribute('data-h') !== h) { capa.innerHTML = h; capa.setAttribute('data-h', h); }
      capa.classList.toggle('tocando', !!R.tocando);
    }
    var selo = $id('rpSelo');
    if (selo) { selo.className = 'rp-selo ' + s.cls; setHtml('rpSelo', '<i></i> ' + s.txt); }
    setTxt('rpNome', r.nome || 'Rádio IBNM');
    setTxt('rpSlogan', r.slogan || '');
    setTxt('rpTitulo', e.titulo || '');
    setTxt('rpArtista', e.artista || '');

    var prog = $id('rpProg');
    if (prog) prog.hidden = !auto;
    if (auto) {
      var pct = Math.min(100, Math.max(0, (e.offset / e.duracao) * 100));
      var barra = $id('rpBarra');
      if (barra) barra.style.width = pct.toFixed(1) + '%';
      setTxt('rpTempo', mmss(e.offset));
      setTxt('rpDur', mmss(e.duracao));
    }

    var play = $id('rpPlay');
    if (play) {
      var ph = R.tocando ? ICONE_PAUSA : ICONE_PLAY;
      if (play.getAttribute('data-h') !== ph) { play.innerHTML = ph; play.setAttribute('data-h', ph); }
      play.setAttribute('aria-label', R.tocando ? 'Pausar rádio' : 'Tocar rádio');
      play.classList.toggle('carregando', !!(R.tocando && R.buffering));
    }
    var sono = $id('rpSonoTxt');
    if (sono) {
      var txt = R.sono ? Math.max(1, Math.ceil((R.sono.fim - Date.now()) / 60000)) + ' min' : '';
      if (sono.textContent !== txt) sono.textContent = txt;
    }
    setHtml('rpOuv', R.ouvintes !== null && R.ouvintes > 0 ? '👥 ' + R.ouvintes + (R.ouvintes === 1 ? ' pessoa ouvindo agora' : ' pessoas ouvindo agora') : '');

    /* programa no ar */
    var pr = e.programa;
    var progHtml;
    if (pr) {
      var d = R.dados;
      var ini = Motor.paraSeg(pr.hora_ini), fim = Motor.paraSeg(pr.hora_fim);
      progHtml = '<div class="rp-prog-info"><span class="rp-prog-ic">🎙️</span><div><b>' + UI.esc(pr.titulo || 'Programação') + '</b>' +
        '<small>' + horaTxt(ini) + ' às ' + horaTxt(fim) + (pr.locutor ? ' • com ' + UI.esc(pr.locutor) : '') + '</small>' +
        (pr.descricao ? '<p>' + UI.esc(pr.descricao) + '</p>' : '') + '</div></div>';
    } else if (e.tipo === 'vivo' || e.tipo === 'stream') {
      progHtml = '<div class="rp-prog-info"><span class="rp-prog-ic">📡</span><div><b>' + UI.esc(e.titulo) + '</b><small>Transmissão ao vivo</small></div></div>';
    } else {
      progHtml = '<div class="rp-prog-info"><span class="rp-prog-ic">🎶</span><div><b>Seleção musical</b><small>Louvores e hinos, o dia todo</small></div></div>';
    }
    setHtml('rpPrograma', progHtml);

    var secSeg = $id('rpSecSeg'), secGrade = $id('rpSecGrade'), secHist = $id('rpSecHist');
    if (secSeg) secSeg.hidden = !auto;
    if (secHist) secHist.hidden = !auto;
    if (secGrade) secGrade.hidden = !(R.dados && R.dados.grade.length && modo() === 'automatica');

    if (auto && R.dados) {
      var ts = Date.now();
      var seg = Motor.seguinte(R.dados, ts, r, e.motor);
      var segHtml = '';
      if (seg) {
        segHtml = '<div class="rp-linha"><span class="rp-hora">' + horaDoInstante(seg.inicio) + '</span><div><b>' + UI.esc(seg.faixa.titulo) + '</b><small>' + UI.esc(seg.faixa.artista || '') + '</small></div></div>';
      }
      var prox = Motor.proximoPrograma(R.dados, ts, r);
      if (prox) {
        var quando = prox.dias === 0 ? 'hoje' : prox.dias === 1 ? 'amanhã' : DIAS[(Motor.partes(ts, r.fuso).dow + prox.dias) % 7].toLowerCase();
        segHtml += '<div class="rp-linha rp-prox"><span class="rp-hora">' + horaTxt(prox.ini) + '</span><div><b>' + UI.esc(prox.g.titulo || 'Programa') + '</b><small>Próximo programa — ' + quando + (prox.g.locutor ? ' • com ' + UI.esc(prox.g.locutor) : '') + '</small></div></div>';
      }
      setHtml('rpSeguinte', segHtml || '<span class="small">—</span>');

      var chaveListas = e.faixa.id + '|' + (R.diaSel === null ? 'h' : R.diaSel);
      if (chaveListas !== R.listasChave) {
        R.listasChave = chaveListas;
        var ant = Motor.anteriores(R.dados, ts, r, 6);
        setHtml('rpHist', ant.length > 1 ? ant.slice(1).map(function (a) {
          return '<div class="rp-linha"><span class="rp-hora">' + horaDoInstante(a.inicio) + '</span><div><b>' + UI.esc(a.faixa.titulo) + '</b><small>' + UI.esc(a.faixa.artista || '') + '</small></div></div>';
        }).join('') : '<span class="small">Assim que as músicas forem tocando, elas aparecem aqui.</span>');
        desenharGrade(e, ts);
      }
    }
    if (!auto && R.dados && R.listasChave === '') { desenharGrade(e, Date.now()); R.listasChave = 'g'; }
  }

  function desenharGrade(e, ts) {
    var box = $id('rpGrade');
    var dias = $id('rpDias');
    if (!box || !dias || !R.dados) return;
    var hoje = Motor.partes(ts, cfgR().fuso).dow;
    if (R.diaSel === null) R.diaSel = hoje;
    dias.innerHTML = DIAS.map(function (n, i) {
      return '<button data-dia="' + i + '" class="' + (i === R.diaSel ? 'on' : '') + (i === hoje ? ' hoje' : '') + '">' + n.slice(0, 3) + '</button>';
    }).join('');
    UI.$$('[data-dia]', dias).forEach(function (b) {
      b.onclick = function () { R.diaSel = Number(b.getAttribute('data-dia')); desenharGrade(e, Date.now()); };
    });
    var lista = Motor.gradeDoDia(R.dados, R.diaSel);
    var noAr = e && e.programa ? e.programa.id : null;
    box.innerHTML = lista.length ? lista.map(function (g) {
      var ativo = R.diaSel === hoje && g.id === noAr;
      return '<div class="rp-linha' + (ativo ? ' noar' : '') + '"><span class="rp-hora">' + horaTxt(Motor.paraSeg(g.hora_ini)) + '</span>' +
        '<div><b>' + UI.esc(g.titulo || 'Programa') + (ativo ? ' <span class="tag culto">no ar</span>' : '') + '</b>' +
        '<small>até ' + horaTxt(Motor.paraSeg(g.hora_fim)) + (g.locutor ? ' • com ' + UI.esc(g.locutor) : '') + '</small></div></div>';
    }).join('') : '<span class="small">Sem programa marcado neste dia. Toca a nossa seleção musical.</span>';
  }

  /* cartão da tela inicial */
  function cartaoInicio() {
    if (!ligada()) return '';
    var e = R.atual || estado(Date.now());
    var s = seloDe(e);
    return '<section class="secao"><div class="radio-cartao">' +
      '<div class="rc-area" data-ir="#/radio" role="button" tabindex="0">' +
      '<div class="rc-ic">📻</div>' +
      '<div class="rc-tx"><div class="rp-selo ' + s.cls + '" id="rcSelo"><i></i> ' + s.txt + '</div>' +
      '<b>' + UI.esc(cfgR().nome || 'Rádio IBNM') + '</b>' +
      '<small id="rcTitulo">' + UI.esc(e.titulo + (e.artista && e.tipo === 'auto' ? ' — ' + e.artista : '')) + '</small></div></div>' +
      '<button class="rc-play" id="rcPlay" data-radio-play aria-label="Tocar rádio">' + (R.tocando ? ICONE_PAUSA : ICONE_PLAY) + '</button>' +
      '</div></section>';
  }

  /* ============================================================
     INICIAR / APLICAR
     ============================================================ */
  function aplicar() {
    try { R.fechada = sessionStorage.getItem('ibnm.radio.fechada') === '1'; } catch (e) {}
    if (!R.iniciado) {
      R.iniciado = true;
      var audio = elAudio();
      if (audio) {
        audio.addEventListener('ended', function () { tick(); });
        audio.addEventListener('waiting', function () { if (R.tocando) { R.buffering = true; notificar(); } });
        audio.addEventListener('playing', function () { R.buffering = false; notificar(); });
        audio.addEventListener('pause', function () {
          if (R.trocando || !R.tocando) return;
          if (audio.ended) return;
          R.tocando = false;
          R.chave = null;
          notificar();
        });
        audio.addEventListener('error', function () {
          if (!R.tocando || !audio.getAttribute('src')) return;
          if (Date.now() - R.ultimoErro > 15000) UI.toast('Sem sinal da rádio. Tentando de novo…');
          R.ultimoErro = Date.now();
          R.chave = null;
        });
        var vol = 80;
        try { vol = Number(localStorage.getItem('ibnm.radio.vol') || 80); } catch (e) {}
        audio.volume = vol / 100;
      }
      document.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-radio-play]') : null;
        if (b) { ev.preventDefault(); alternar(); }
      });
      setInterval(tick, 1000);
      setInterval(function () { if (R.tocando) batida(); else if ($id('rpOuv')) contagem(); }, 45000);
      setInterval(function () { if (ligada()) carregar(true); }, 5 * 60000);
      window.addEventListener('online', function () { if (ligada()) carregar(true); });
    }
    if (!ligada()) {
      if (R.tocando) pausar();
      aplicarBarra();
      return;
    }
    if (modo() === 'automatica' && !R.dados) {
      var c = DB.Cache.pegar('radio');
      if (c && c.dados) R.dados = Motor.indexar(c.dados);
    }
    carregar(false);
    tick();
  }

  window.IBNM.Radio = {
    Motor: Motor,
    Estado: R,
    CATEGORIAS: CATEGORIAS,
    DIAS: DIAS,
    aplicar: aplicar,
    tela: tela,
    cartaoInicio: cartaoInicio,
    tocar: tocar,
    pausar: pausar,
    alternar: alternar,
    fechar: fechar,
    carregar: carregar,
    estado: estado,
    modo: modo,
    ligada: ligada,
    listarTudo: listarTudo,
    mmss: mmss,
    horaTxt: horaTxt
  };
})();

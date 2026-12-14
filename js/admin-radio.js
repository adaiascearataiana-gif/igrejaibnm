/* ============================================================
   PAINEL DA RÁDIO (administrador)
   Painel • Músicas • Playlists • Grade • Pedidos • Estatísticas
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Views = window.IBNM.Views;
  var Radio = window.IBNM.Radio;

  var S = { sub: 'painel', musicas: null, playlists: null, itens: null, grade: null, filtro: '', cat: '', prev: null, prevId: null };
  var A = null; /* ajudantes do painel principal (campo, area, ligaSwitch...) */

  var SUBS = [
    ['painel', '📡 Painel'],
    ['musicas', '🎵 Músicas'],
    ['playlists', '📋 Playlists'],
    ['grade', '🗓️ Grade'],
    ['pedidos', '🙏 Pedidos'],
    ['stats', '📊 Números']
  ];
  var FUSOS = [
    ['America/Fortaleza', 'Fortaleza / Ceará (Brasília)'],
    ['America/Sao_Paulo', 'São Paulo (Brasília)'],
    ['America/Manaus', 'Manaus'],
    ['America/Rio_Branco', 'Rio Branco'],
    ['America/Noronha', 'Fernando de Noronha']
  ];
  var DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

  function esc(v) { return UI.esc(v); }
  function achar(lista, id) { return (lista || []).filter(function (x) { return String(x.id) === String(id); })[0]; }

  function atualizarOuvinte() {
    /* depois de mexer nas músicas, playlists ou grade, o motor relê tudo */
    if (Radio) Radio.carregar(true, true).then(function () { if (window.App && window.App.aplicarRadio) window.App.aplicarRadio(); });
  }

  function duracaoTxt(seg) {
    seg = Math.round(Number(seg) || 0);
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  }
  function totalTxt(seg) {
    seg = Math.round(Number(seg) || 0);
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60);
    return h ? h + ' h ' + m + ' min' : m + ' min';
  }
  function horaCurta(h) { return String(h || '').slice(0, 5); }

  /* ---------- carregamento (o administrador enxerga tudo, até o que está oculto) ---------- */
  function carregarMusicas() {
    return Radio.listarTudo('ibnm_radio_musicas', { ordem: 'criado_em.desc,id.asc' }).then(function (r) { S.musicas = r; return r; });
  }
  function carregarPlaylists() {
    return Promise.all([
      DB.Tabela.listar('ibnm_radio_playlists', { ordem: 'nome.asc', limite: 500 }),
      Radio.listarTudo('ibnm_radio_playlist_itens', { ordem: 'ordem.asc,id.asc' })
    ]).then(function (r) { S.playlists = r[0]; S.itens = r[1]; return r; });
  }
  function carregarGrade() {
    return DB.Tabela.listar('ibnm_radio_grade', { ordem: 'hora_ini.asc', limite: 1000 }).then(function (r) { S.grade = r; return r; });
  }

  /* ============================================================
     ENTRADA
     ============================================================ */
  function montar(corpo, ajudantes) {
    A = ajudantes;
    corpo.innerHTML =
      '<div class="adm-abas rd-subs" id="rdSubs">' + SUBS.map(function (s) {
        return '<button data-rsub="' + s[0] + '" class="' + (S.sub === s[0] ? 'on' : '') + '">' + s[1] + '</button>';
      }).join('') + '</div><div id="rdCorpo"></div>';
    UI.$$('[data-rsub]', corpo).forEach(function (b) {
      b.onclick = function () {
        pararPrevia();
        S.sub = b.getAttribute('data-rsub');
        UI.$$('[data-rsub]', corpo).forEach(function (x) { x.classList.toggle('on', x === b); });
        abrirSub();
      };
    });
    abrirSub();
  }

  function abrirSub() {
    var box = document.getElementById('rdCorpo');
    if (!box) return;
    box.innerHTML = '<div class="esqueleto" style="height:120px"></div>';
    ({ painel: painel, musicas: musicas, playlists: playlists, grade: grade, pedidos: pedidos, stats: stats }[S.sub] || painel)(box);
  }

  function erro(box, e) { box.innerHTML = '<div class="msg-erro">' + esc((e && e.message) || 'Algo deu errado.') + '</div>'; }

  /* ============================================================
     1. PAINEL
     ============================================================ */
  function noArHTML() {
    if (!Radio) return '';
    var e = Radio.estado(Date.now());
    var corpo;
    if (e.tipo === 'auto') {
      var seg = Radio.Motor.seguinte(Radio.Estado.dados, Date.now(), (Views.config().radio || {}), e.motor);
      corpo = '<b style="font-size:1rem">' + esc(e.titulo) + '</b>' + (e.artista ? '<div class="small">' + esc(e.artista) + '</div>' : '') +
        '<div class="small mt6">⏱️ ' + Radio.mmss(e.offset) + ' de ' + Radio.mmss(e.duracao) + ' • faltam ' + Radio.mmss(e.restante) + '</div>' +
        '<div class="small">🎙️ Programa: <b>' + esc(e.programa ? e.programa.titulo : 'Seleção musical (sem programa na grade agora)') + '</b></div>' +
        (seg ? '<div class="small">⏭️ A seguir: <b>' + esc(seg.faixa.titulo) + '</b></div>' : '');
    } else if (e.tipo === 'vivo' || e.tipo === 'stream') {
      corpo = '<b>📡 ' + esc(e.titulo) + '</b><div class="small">Transmissão ao vivo pelo link configurado.</div>';
    } else if (e.tipo === 'carregando') {
      corpo = '<span class="small">Carregando a programação…</span>';
    } else {
      corpo = '<b>Nada programado</b><div class="small">Envie músicas na aba <b>Músicas</b> — a rádio começa a tocar sozinha, mesmo sem grade.</div>';
    }
    return '<div class="card rd-noar"><div class="rd-noar-t">● No ar agora</div>' + corpo + '</div>';
  }

  function painel(box) {
    DB.Tabela.listar('ibnm_radio_playlists', { ordem: 'nome.asc', limite: 500 }).catch(function () { return []; }).then(function (pls) {
      var r = A.cfg().radio || {};
      var modo = r.modo || (r.url ? 'stream' : 'automatica');
      box.innerHTML =
        '<div class="adm-aviso">Aqui você liga a rádio e escolhe como ela funciona. Na rádio <b>automática</b>, é só enviar as músicas: ela toca sozinha, 24 horas, e todos os ouvintes escutam a mesma música ao mesmo tempo. Use a aba <b>Grade</b> para definir programas e horários.</div>' +
        '<div id="rdNoAr">' + noArHTML() + '</div>' +
        '<div class="card mt14">' +
        A.ligaSwitch('rdAtiva', 'Rádio da igreja ligada', 'Mostra o player e a tela da rádio para todos.', !!r.ativa) +
        '<div class="campo mt10"><label for="rdModo">Como a rádio funciona</label><select id="rdModo">' +
        '<option value="automatica" ' + (modo === 'automatica' ? 'selected' : '') + '>Automática — toca as músicas e a grade cadastradas aqui</option>' +
        '<option value="stream" ' + (modo === 'stream' ? 'selected' : '') + '>Rádio externa — usa um link de transmissão (Icecast/Shoutcast)</option>' +
        '</select></div>' +
        A.campo('rdNome', 'Nome da rádio', r.nome || 'Rádio IBNM') +
        A.campo('rdSlogan', 'Frase da rádio', r.slogan || '', 'text', 'maxlength="80"', 'Ex.: Louvor e Palavra 24 horas') +
        A.campo('rdCapa', 'Imagem da rádio (link)', r.capa || '', 'url', 'placeholder="https://…/capa.jpg"') +
        '<div class="campo"><label class="btn btn-sec btn-pequeno" for="rdCapaArq" style="cursor:pointer">🖼️ Enviar imagem do celular</label>' +
        '<input id="rdCapaArq" type="file" accept="image/*" hidden></div>' +
        A.area('rdMsg', 'Recado da rádio (aparece para o ouvinte)', r.mensagem || '', '', 70) +
        '<div class="campo"><label for="rdFuso">Fuso horário da programação</label><select id="rdFuso">' +
        FUSOS.map(function (f) { return '<option value="' + f[0] + '" ' + ((r.fuso || 'America/Fortaleza') === f[0] ? 'selected' : '') + '>' + f[1] + '</option>'; }).join('') +
        '</select><div class="dica">Os horários da grade seguem este fuso, não o relógio do celular de quem ouve.</div></div>' +
        '<div class="campo"><label for="rdPadrao">Playlist de reserva</label><select id="rdPadrao"><option value="">Todas as músicas ativas</option>' +
        pls.map(function (p) { return '<option value="' + p.id + '" ' + (r.playlist_padrao === p.id ? 'selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') +
        '</select><div class="dica">Toca nos horários em que nenhum programa da grade está no ar.</div></div>' +
        '</div>' +

        '<div class="card mt14"><b>📡 Transmissão ao vivo</b>' +
        '<p class="small" style="margin:4px 0 8px">Para transmitir o culto ao vivo, cole o link do áudio da transmissão e ligue a chave. Enquanto estiver ligada, ela substitui as músicas. Ao desligar, a programação volta sozinha.</p>' +
        A.ligaSwitch('rdVivo', 'Transmitir ao vivo agora', 'Mostra o selo vermelho AO VIVO.', !!r.ao_vivo) +
        A.campo('rdUrl', 'Link do áudio (stream)', r.url || '', 'url', 'placeholder="https://servidor.com:8000/radio.mp3"', 'Aceita link .mp3, .aac, .m3u8 ou de rádio online (Icecast/Shoutcast).') +
        A.campo('rdVivoTitulo', 'Título da transmissão', r.ao_vivo_titulo || '', 'text', 'placeholder="Culto de Celebração"') +
        '</div>' +

        '<button class="btn btn-primario btn-bloco mt14" id="rdSalvar">💾 Salvar rádio</button>' +
        '<div id="rdMsgBox"></div>' +
        '<div class="card mt14"><b>🔗 Link da rádio</b><p class="small mt6" style="word-break:break-all">' + esc(window.IBNM.CFG.URL_APP + '#/radio') + '</p>' +
        '<div class="folha-acoes" style="margin-top:8px"><button class="btn btn-sec btn-pequeno" id="rdCopiar">Copiar link</button>' +
        '<button class="btn btn-dourado btn-pequeno" id="rdTestar">▶️ Testar agora</button></div></div>';

      document.getElementById('rdCapaArq').onchange = function () {
        if (this.files && this.files[0]) A.enviarImagem(this.files[0], 'radio', function (url) { document.getElementById('rdCapa').value = url; });
      };
      document.getElementById('rdCopiar').onclick = function () { UI.copiar(window.IBNM.CFG.URL_APP + '#/radio', 'Link copiado!'); };
      document.getElementById('rdTestar').onclick = function () { window.App.ir('#/radio'); };

      document.getElementById('rdSalvar').onclick = function () {
        var b = this;
        var novo = {
          ativa: document.getElementById('rdAtiva').checked,
          modo: document.getElementById('rdModo').value,
          ao_vivo: document.getElementById('rdVivo').checked,
          ao_vivo_titulo: document.getElementById('rdVivoTitulo').value.trim(),
          nome: document.getElementById('rdNome').value.trim() || 'Rádio IBNM',
          slogan: document.getElementById('rdSlogan').value.trim(),
          url: document.getElementById('rdUrl').value.trim(),
          capa: document.getElementById('rdCapa').value.trim(),
          mensagem: document.getElementById('rdMsg').value.trim(),
          fuso: document.getElementById('rdFuso').value,
          playlist_padrao: document.getElementById('rdPadrao').value
        };
        var msg = document.getElementById('rdMsgBox');
        if ((novo.modo === 'stream' || novo.ao_vivo) && !novo.url) {
          msg.innerHTML = '<div class="msg-erro">Para usar transmissão externa ou ao vivo, informe o link do áudio.</div>';
          return;
        }
        b.disabled = true; b.textContent = 'Salvando…';
        A.salvarConfig({ radio: novo }).then(function () {
          msg.innerHTML = '<div class="msg-ok">Rádio ' + (novo.ativa ? 'ligada' : 'desligada') + '. ' +
            (novo.ativa ? 'O player já aparece no app.' : 'Nada aparece para os membros.') + '</div>';
          atualizarOuvinte();
          var n = document.getElementById('rdNoAr');
          if (n) setTimeout(function () { n.innerHTML = noArHTML(); }, 400);
        }).catch(function (e) {
          msg.innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div>';
        }).then(function () { b.disabled = false; b.textContent = '💾 Salvar rádio'; });
      };

      carregarTudoParaNoAr();
    }).catch(function (e) { erro(box, e); });
  }

  function carregarTudoParaNoAr() {
    Radio.carregar(true, true).then(function () {
      var n = document.getElementById('rdNoAr');
      if (n) n.innerHTML = noArHTML();
    });
  }

  /* ============================================================
     2. MÚSICAS
     ============================================================ */
  function pararPrevia() {
    if (S.prev) { try { S.prev.pause(); } catch (e) {} S.prev = null; S.prevId = null; }
  }

  function musicas(box) {
    carregarMusicas().then(function () { desenharMusicas(box); }).catch(function (e) { erro(box, e); });
  }

  function opcoesCategoria(sel) {
    return Object.keys(Radio.CATEGORIAS).map(function (k) {
      return '<option value="' + k + '" ' + (sel === k ? 'selected' : '') + '>' + Radio.CATEGORIAS[k] + '</option>';
    }).join('');
  }

  function desenharMusicas(box) {
    var total = 0;
    S.musicas.forEach(function (m) { if (m.ativo) total += Number(m.duracao_seg) || 0; });
    box.innerHTML =
      '<div class="adm-aviso">Envie arquivos de áudio (MP3, M4A, AAC, OGG, WAV — até 50 MB cada). O app mede a duração sozinho. Dica: nomeie os arquivos como <b>Cantor - Música.mp3</b> e o título e o cantor já saem preenchidos.</div>' +
      '<div class="card">' +
      '<div class="campo"><label for="rmCat">Categoria das músicas que vai enviar</label><select id="rmCat">' + opcoesCategoria('louvor') + '</select></div>' +
      '<label class="btn btn-primario btn-bloco" for="rmArq" style="cursor:pointer">⬆️ Enviar músicas do aparelho</label>' +
      '<input id="rmArq" type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.opus" multiple hidden>' +
      '<button class="btn btn-sec btn-bloco mt10" id="rmLink">🔗 Adicionar por link</button>' +
      '<div id="rmProgresso"></div></div>' +
      '<div class="rd-filtros mt14"><input id="rmBusca" type="search" placeholder="Buscar música ou cantor…" value="' + esc(S.filtro) + '">' +
      '<select id="rmFiltroCat"><option value="">Todas</option>' + opcoesCategoria(S.cat) + '</select></div>' +
      '<div class="small mt6 mb10" id="rmResumo"></div>' +
      '<div class="adm-lista" id="rmLista"></div>';

    document.getElementById('rmArq').onchange = function () {
      var arqs = Array.prototype.slice.call(this.files || []);
      this.value = '';
      if (arqs.length) enviarArquivos(arqs, document.getElementById('rmCat').value);
    };
    document.getElementById('rmLink').onclick = function () { editorMusica(null, true); };
    document.getElementById('rmBusca').oninput = function () { S.filtro = this.value; listaMusicas(); };
    document.getElementById('rmFiltroCat').onchange = function () { S.cat = this.value; listaMusicas(); };
    listaMusicas(total);
  }

  function listaMusicas() {
    var lista = document.getElementById('rmLista');
    if (!lista) return;
    var q = S.filtro.trim().toLowerCase();
    var filtradas = S.musicas.filter(function (m) {
      if (S.cat && m.categoria !== S.cat) return false;
      if (!q) return true;
      return (m.titulo + ' ' + m.artista + ' ' + m.album).toLowerCase().indexOf(q) >= 0;
    });
    var total = 0, ativas = 0;
    S.musicas.forEach(function (m) { if (m.ativo) { total += Number(m.duracao_seg) || 0; ativas++; } });
    document.getElementById('rmResumo').textContent = S.musicas.length + ' música(s) • ' + ativas + ' ativa(s) • ' + totalTxt(total) + ' de programação' +
      (filtradas.length !== S.musicas.length ? ' • mostrando ' + filtradas.length : '');
    lista.innerHTML = filtradas.length ? filtradas.slice(0, 150).map(function (m) {
      var tocando = S.prevId === m.id;
      return '<div class="adm-item"><div class="tx"><b>' + esc(m.titulo || 'Sem título') + '</b>' +
        '<small>' + esc(m.artista || 'Sem artista') + ' • ' + esc(Radio.CATEGORIAS[m.categoria] || m.categoria) + ' • ' + duracaoTxt(m.duracao_seg) +
        ' • ' + (m.ativo ? '<span class="badge-on">no ar</span>' : '<span class="badge-off">oculta</span>') +
        (Number(m.duracao_seg) > 0 ? '' : ' • <span class="badge-off">sem duração</span>') + '</small></div>' +
        '<div class="acoes-mini">' +
        '<button class="mini" data-prev="' + m.id + '">' + (tocando ? '⏹️ Parar' : '▶️ Ouvir') + '</button>' +
        '<button class="mini" data-edit-m="' + m.id + '">Editar</button>' +
        '<button class="mini" data-ativo-m="' + m.id + '">' + (m.ativo ? 'Ocultar' : 'Ativar') + '</button>' +
        '<button class="mini perigo" data-del-m="' + m.id + '">Excluir</button></div></div>';
    }).join('') + (filtradas.length > 150 ? '<div class="small txt-c mt10">Mostrando 150 de ' + filtradas.length + '. Use a busca para achar as outras.</div>' : '')
      : Views.vazio('🎵', S.musicas.length ? 'Nada encontrado' : 'Nenhuma música ainda', S.musicas.length ? 'Tente outra busca.' : 'Toque em “Enviar músicas do aparelho” para começar a sua rádio.');

    UI.$$('[data-prev]', lista).forEach(function (b) {
      b.onclick = function () {
        var m = achar(S.musicas, b.getAttribute('data-prev'));
        var jaTocando = S.prevId === m.id;
        pararPrevia();
        if (!jaTocando) {
          S.prev = new Audio(m.url);
          S.prevId = m.id;
          S.prev.onended = function () { pararPrevia(); listaMusicas(); };
          S.prev.play().catch(function () { UI.toast('Não foi possível tocar este arquivo.'); pararPrevia(); listaMusicas(); });
        }
        listaMusicas();
      };
    });
    UI.$$('[data-edit-m]', lista).forEach(function (b) { b.onclick = function () { editorMusica(achar(S.musicas, b.getAttribute('data-edit-m')), false); }; });
    UI.$$('[data-ativo-m]', lista).forEach(function (b) {
      b.onclick = function () {
        var m = achar(S.musicas, b.getAttribute('data-ativo-m'));
        DB.Tabela.atualizar('ibnm_radio_musicas', { id: 'eq.' + m.id }, { ativo: !m.ativo }).then(function () {
          m.ativo = !m.ativo; listaMusicas(); atualizarOuvinte();
          UI.toast(m.ativo ? 'Música no ar.' : 'Música oculta da rádio.');
        }).catch(function (e) { UI.toast(e.message); });
      };
    });
    UI.$$('[data-del-m]', lista).forEach(function (b) {
      b.onclick = function () {
        var m = achar(S.musicas, b.getAttribute('data-del-m'));
        UI.confirmar('Excluir música', '“' + (m.titulo || 'Sem título') + '” será removida da biblioteca e de todas as playlists.', 'Excluir', true).then(function (ok) {
          if (!ok) return;
          if (S.prevId === m.id) pararPrevia();
          DB.Tabela.apagar('ibnm_radio_musicas', { id: 'eq.' + m.id }).then(function () {
            if (m.arquivo) DB.req('/storage/v1/object/radio/' + m.arquivo, { metodo: 'DELETE' }).catch(function () {});
            S.musicas = S.musicas.filter(function (x) { return x.id !== m.id; });
            listaMusicas(); atualizarOuvinte(); UI.toast('Música excluída.');
          }).catch(function (e) { UI.toast(e.message); });
        });
      };
    });
  }

  /* ---------- duração e nome do arquivo ---------- */
  function medirDuracao(src) {
    return new Promise(function (resolver) {
      var a = new Audio();
      var fim = false;
      var terminar = function (v) { if (fim) return; fim = true; clearTimeout(t); a.onloadedmetadata = a.onerror = null; resolver(v); };
      var t = setTimeout(function () { terminar(0); }, 20000);
      a.preload = 'metadata';
      a.onloadedmetadata = function () { terminar(isFinite(a.duration) ? a.duration : 0); };
      a.onerror = function () { terminar(0); };
      a.src = src;
    });
  }

  function adivinharNome(arq) {
    var base = arq.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    base = base.replace(/^\d{1,3}\s*[-.)]\s*/, '');
    var p = base.split(' - ');
    if (p.length >= 2) return { artista: p[0].trim(), titulo: p.slice(1).join(' - ').trim() };
    return { artista: '', titulo: base };
  }

  function extensao(arq) {
    var e = (arq.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
    return e || 'mp3';
  }

  function enviarArquivos(arquivos, categoria) {
    var caixa = document.getElementById('rmProgresso');
    if (!caixa) return;
    var linhas = arquivos.map(function (a, i) { return { i: i, nome: a.name, st: 'Na fila…', cls: '' }; });
    function pintar() {
      caixa.innerHTML = '<div class="rd-envio mt14">' + linhas.map(function (l) {
        return '<div class="rd-envio-l ' + l.cls + '"><span>' + esc(l.nome) + '</span><b>' + esc(l.st) + '</b></div>';
      }).join('') + '</div>';
    }
    pintar();
    var ok = 0;
    var seq = Promise.resolve();
    arquivos.forEach(function (arq, i) {
      seq = seq.then(function () {
        var l = linhas[i];
        var ext = extensao(arq);
        if (['mp3', 'm4a', 'aac', 'ogg', 'wav', 'opus', 'webm', 'mp4'].indexOf(ext) < 0 && (arq.type || '').indexOf('audio') !== 0) {
          l.st = 'Formato não aceito'; l.cls = 'erro'; pintar(); return;
        }
        if (arq.size > 50 * 1024 * 1024) { l.st = 'Maior que 50 MB'; l.cls = 'erro'; pintar(); return; }
        l.st = 'Lendo…'; pintar();
        var urlLocal = URL.createObjectURL(arq);
        return medirDuracao(urlLocal).then(function (dur) {
          URL.revokeObjectURL(urlLocal);
          if (!(dur > 0)) { l.st = 'Não consegui ler o áudio'; l.cls = 'erro'; pintar(); return; }
          l.st = 'Enviando…'; pintar();
          var caminho = 'musicas/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
          var nome = adivinharNome(arq);
          return DB.Arquivos.enviar('radio', caminho, arq).then(function () {
            return DB.Tabela.inserir('ibnm_radio_musicas', {
              titulo: nome.titulo, artista: nome.artista, categoria: categoria || 'louvor',
              duracao_seg: Math.round(dur * 100) / 100, url: DB.Arquivos.urlPublica('radio', caminho), arquivo: caminho
            });
          }).then(function (nova) {
            if (nova) S.musicas.unshift(nova);
            ok++; l.st = 'Pronto ✓'; l.cls = 'ok'; pintar();
          });
        });
      }).catch(function (e) {
        linhas[i].st = e.message || 'Erro'; linhas[i].cls = 'erro'; pintar();
      });
    });
    seq.then(function () {
      UI.toast(ok + ' de ' + arquivos.length + ' música(s) enviada(s).');
      if (S.sub === 'musicas' && document.getElementById('rmLista')) listaMusicas();
      if (ok) atualizarOuvinte();
    });
  }

  /* ---------- editar / adicionar por link ---------- */
  function editorMusica(m, porLink) {
    m = m || {};
    var novo = !m.id;
    UI.abrirFolha({
      titulo: novo ? 'Adicionar música por link' : 'Editar música',
      sub: novo ? 'Use o endereço direto de um arquivo de áudio (termina em .mp3, .m4a…).' : '',
      html:
        (novo ? A.campo('mmUrl', 'Link do áudio', '', 'url', 'placeholder="https://…/musica.mp3"') : '') +
        A.campo('mmTitulo', 'Título', m.titulo || '') +
        A.campo('mmArtista', 'Cantor / artista', m.artista || '') +
        A.campo('mmAlbum', 'Álbum (opcional)', m.album || '') +
        '<div class="campo"><label for="mmCat">Categoria</label><select id="mmCat">' + opcoesCategoria(m.categoria || 'louvor') + '</select></div>' +
        A.campo('mmCapa', 'Capa (link, opcional)', m.capa || '', 'url') +
        (novo ? '' : A.campo('mmDur', 'Duração em segundos', m.duracao_seg || '', 'number', 'min="1" step="0.01"', 'Só mude se a duração estiver errada.')) +
        A.ligaSwitch('mmAtivo', 'No ar', 'Desligue para esconder da rádio.', m.ativo !== false) +
        '<div class="folha-acoes"><button class="btn btn-sec" id="mmCancelar">Cancelar</button><button class="btn btn-primario" id="mmSalvar">Salvar</button></div><div id="mmMsg"></div>',
      montar: function () {
        document.getElementById('mmCancelar').onclick = UI.fecharFolha;
        document.getElementById('mmSalvar').onclick = function () {
          var b = this, msg = document.getElementById('mmMsg');
          var dados = {
            titulo: document.getElementById('mmTitulo').value.trim(),
            artista: document.getElementById('mmArtista').value.trim(),
            album: document.getElementById('mmAlbum').value.trim(),
            categoria: document.getElementById('mmCat').value,
            capa: document.getElementById('mmCapa').value.trim(),
            ativo: document.getElementById('mmAtivo').checked
          };
          if (!dados.titulo) { msg.innerHTML = '<div class="msg-erro">Dê um título à música.</div>'; return; }
          b.disabled = true; b.textContent = 'Salvando…';
          var acao;
          if (novo) {
            var url = document.getElementById('mmUrl').value.trim();
            if (!/^https?:\/\//i.test(url)) { msg.innerHTML = '<div class="msg-erro">Cole um link que comece com https://</div>'; b.disabled = false; b.textContent = 'Salvar'; return; }
            msg.innerHTML = '<div class="msg-ok">Lendo a duração do áudio…</div>';
            acao = medirDuracao(url).then(function (dur) {
              if (!(dur > 0)) throw new Error('Não consegui ler esse áudio. Confira se o link abre direto o arquivo.');
              dados.url = url; dados.duracao_seg = Math.round(dur * 100) / 100;
              return DB.Tabela.inserir('ibnm_radio_musicas', dados);
            });
          } else {
            var dur = Number(document.getElementById('mmDur').value);
            if (dur > 0) dados.duracao_seg = dur;
            acao = DB.Tabela.atualizar('ibnm_radio_musicas', { id: 'eq.' + m.id }, dados);
          }
          acao.then(function (salva) {
            if (novo && salva) S.musicas.unshift(salva);
            else Object.assign(m, dados);
            UI.fecharFolha(); UI.toast('Música salva.');
            if (document.getElementById('rmLista')) listaMusicas();
            atualizarOuvinte();
          }).catch(function (e) {
            msg.innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div>';
            b.disabled = false; b.textContent = 'Salvar';
          });
        };
      }
    });
  }

  /* ============================================================
     3. PLAYLISTS
     ============================================================ */
  function playlists(box) {
    Promise.all([carregarPlaylists(), S.musicas ? Promise.resolve() : carregarMusicas()]).then(function () {
      desenharPlaylists(box);
    }).catch(function (e) { erro(box, e); });
  }

  function infoPlaylist(p) {
    var its = S.itens.filter(function (i) { return i.playlist_id === p.id; });
    var dur = 0, n = 0;
    its.forEach(function (i) { var m = achar(S.musicas, i.musica_id); if (m) { n++; dur += Number(m.duracao_seg) || 0; } });
    return { n: n, dur: dur };
  }

  function desenharPlaylists(box) {
    box.innerHTML =
      '<button class="btn btn-primario btn-bloco" id="plNova">➕ Nova playlist</button>' +
      '<div class="adm-aviso mt14">Playlist é uma lista de músicas. Depois, na aba <b>Grade</b>, você escolhe em que horário cada playlist toca. Ative <b>embaralhar</b> para a ordem mudar a cada programa.</div>' +
      '<div class="adm-lista mt14">' + (S.playlists.length ? S.playlists.map(function (p) {
        var inf = infoPlaylist(p);
        return '<div class="adm-item"><div class="tx"><b>' + esc(p.nome) + '</b><small>' + inf.n + ' música(s) • ' + totalTxt(inf.dur) +
          (p.embaralhar ? ' • 🔀 embaralhada' : '') + ' • ' + (p.ativa ? '<span class="badge-on">ativa</span>' : '<span class="badge-off">desativada</span>') +
          (p.descricao ? '<br>' + esc(p.descricao) : '') + '</small></div>' +
          '<div class="acoes-mini"><button class="mini ok" data-pl-musicas="' + p.id + '">Músicas</button>' +
          '<button class="mini" data-pl-edit="' + p.id + '">Editar</button>' +
          '<button class="mini perigo" data-pl-del="' + p.id + '">Excluir</button></div></div>';
      }).join('') : Views.vazio('📋', 'Nenhuma playlist', 'Crie a primeira: por exemplo “Louvores da manhã”.')) + '</div>';

    document.getElementById('plNova').onclick = function () { editorPlaylist(null); };
    UI.$$('[data-pl-edit]', box).forEach(function (b) { b.onclick = function () { editorPlaylist(achar(S.playlists, b.getAttribute('data-pl-edit'))); }; });
    UI.$$('[data-pl-musicas]', box).forEach(function (b) { b.onclick = function () { abrirItens(b.getAttribute('data-pl-musicas')); }; });
    UI.$$('[data-pl-del]', box).forEach(function (b) {
      b.onclick = function () {
        var p = achar(S.playlists, b.getAttribute('data-pl-del'));
        UI.confirmar('Excluir playlist', '“' + p.nome + '” será apagada (as músicas continuam na biblioteca). Programas da grade que usam esta playlist ficam sem música.', 'Excluir', true).then(function (ok) {
          if (!ok) return;
          DB.Tabela.apagar('ibnm_radio_playlists', { id: 'eq.' + p.id }).then(function () {
            UI.toast('Playlist excluída.'); atualizarOuvinte(); playlists(box);
          }).catch(function (e) { UI.toast(e.message); });
        });
      };
    });
  }

  function editorPlaylist(p) {
    p = p || {};
    UI.abrirFolha({
      titulo: p.id ? 'Editar playlist' : 'Nova playlist',
      html:
        A.campo('plNome', 'Nome da playlist', p.nome || '', 'text', 'placeholder="Louvores da manhã"') +
        A.area('plDesc', 'Descrição (opcional)', p.descricao || '', '', 70) +
        A.ligaSwitch('plEmb', 'Embaralhar', 'A ordem muda a cada vez que o programa começa (igual para todos os ouvintes).', !!p.embaralhar) +
        A.ligaSwitch('plAtiva', 'Playlist ativa', 'Desligada, a playlist não toca.', p.ativa !== false) +
        '<div class="folha-acoes"><button class="btn btn-sec" id="plCancelar">Cancelar</button><button class="btn btn-primario" id="plSalvar">Salvar</button></div><div id="plMsg"></div>',
      montar: function () {
        document.getElementById('plCancelar').onclick = UI.fecharFolha;
        document.getElementById('plSalvar').onclick = function () {
          var b = this, msg = document.getElementById('plMsg');
          var dados = {
            nome: document.getElementById('plNome').value.trim(),
            descricao: document.getElementById('plDesc').value.trim(),
            embaralhar: document.getElementById('plEmb').checked,
            ativa: document.getElementById('plAtiva').checked
          };
          if (!dados.nome) { msg.innerHTML = '<div class="msg-erro">Dê um nome à playlist.</div>'; return; }
          b.disabled = true; b.textContent = 'Salvando…';
          var acao = p.id ? DB.Tabela.atualizar('ibnm_radio_playlists', { id: 'eq.' + p.id }, dados) : DB.Tabela.inserir('ibnm_radio_playlists', dados);
          acao.then(function (salva) {
            UI.fecharFolha(); UI.toast('Playlist salva.'); atualizarOuvinte();
            if (!p.id && salva) { carregarPlaylists().then(function () { abrirItens(salva.id); }); }
            else abrirSub();
          }).catch(function (e) {
            msg.innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div>';
            b.disabled = false; b.textContent = 'Salvar';
          });
        };
      }
    });
  }

  /* músicas de uma playlist (ordem, remover, adicionar) */
  function abrirItens(plId) {
    var p = achar(S.playlists, plId);
    if (!p) return;
    DB.Tabela.listar('ibnm_radio_playlist_itens', { filtros: { playlist_id: 'eq.' + plId }, ordem: 'ordem.asc,id.asc', limite: 1000 }).then(function (its) {
      var linhas = its.map(function (i, idx) {
        var m = achar(S.musicas, i.musica_id);
        return '<div class="adm-item"><div class="rd-num">' + (idx + 1) + '</div><div class="tx"><b>' + esc(m ? m.titulo : '(música removida)') + '</b>' +
          '<small>' + esc(m ? (m.artista || '—') + ' • ' + duracaoTxt(m.duracao_seg) : '') + '</small></div>' +
          '<div class="acoes-mini"><button class="mini" data-up="' + i.id + '" ' + (idx === 0 ? 'disabled' : '') + '>↑</button>' +
          '<button class="mini" data-down="' + i.id + '" ' + (idx === its.length - 1 ? 'disabled' : '') + '>↓</button>' +
          '<button class="mini perigo" data-rm="' + i.id + '">✕</button></div></div>';
      }).join('');
      var dur = 0;
      its.forEach(function (i) { var m = achar(S.musicas, i.musica_id); if (m) dur += Number(m.duracao_seg) || 0; });
      UI.abrirFolha({
        titulo: p.nome,
        sub: its.length + ' música(s) • ' + totalTxt(dur),
        html: '<button class="btn btn-primario btn-bloco" id="itAdd">➕ Adicionar músicas</button>' +
          '<div class="adm-lista mt14" style="max-height:48vh;overflow:auto">' + (linhas || Views.vazio('🎵', 'Playlist vazia', 'Toque em “Adicionar músicas”.')) + '</div>' +
          '<div class="folha-acoes"><button class="btn btn-sec" id="itFechar">Fechar</button></div>',
        montar: function (raiz) {
          document.getElementById('itFechar').onclick = function () { UI.fecharFolha(); atualizarOuvinte(); carregarPlaylists().then(function () { if (S.sub === 'playlists') abrirSub(); }); };
          document.getElementById('itAdd').onclick = function () { seletorMusicas(p, its); };
          function mover(id, delta) {
            var idx = its.map(function (x) { return x.id; }).indexOf(id);
            var outro = its[idx + delta];
            if (!outro) return;
            var a = its[idx];
            Promise.all([
              DB.Tabela.atualizar('ibnm_radio_playlist_itens', { id: 'eq.' + a.id }, { ordem: outro.ordem === a.ordem ? a.ordem + delta : outro.ordem }),
              DB.Tabela.atualizar('ibnm_radio_playlist_itens', { id: 'eq.' + outro.id }, { ordem: outro.ordem === a.ordem ? outro.ordem - delta : a.ordem })
            ]).then(function () { abrirItens(plId); }).catch(function (e) { UI.toast(e.message); });
          }
          UI.$$('[data-up]', raiz).forEach(function (b) { b.onclick = function () { mover(b.getAttribute('data-up'), -1); }; });
          UI.$$('[data-down]', raiz).forEach(function (b) { b.onclick = function () { mover(b.getAttribute('data-down'), 1); }; });
          UI.$$('[data-rm]', raiz).forEach(function (b) {
            b.onclick = function () {
              DB.Tabela.apagar('ibnm_radio_playlist_itens', { id: 'eq.' + b.getAttribute('data-rm') }).then(function () { abrirItens(plId); }).catch(function (e) { UI.toast(e.message); });
            };
          });
        }
      });
    }).catch(function (e) { UI.toast(e.message); });
  }

  function seletorMusicas(p, itensAtuais) {
    var jaTem = {};
    itensAtuais.forEach(function (i) { jaTem[i.musica_id] = true; });
    var escolhidas = {};
    function lista(q, cat) {
      q = (q || '').toLowerCase();
      return S.musicas.filter(function (m) {
        if (!m.ativo || !(Number(m.duracao_seg) > 0)) return false;
        if (cat && m.categoria !== cat) return false;
        return !q || (m.titulo + ' ' + m.artista).toLowerCase().indexOf(q) >= 0;
      });
    }
    UI.abrirFolha({
      titulo: 'Adicionar a “' + p.nome + '”',
      sub: 'Marque as músicas e toque em Adicionar.',
      html: '<div class="rd-filtros"><input id="skBusca" type="search" placeholder="Buscar…"><select id="skCat"><option value="">Todas</option>' + opcoesCategoria('') + '</select></div>' +
        '<div class="rd-sel-acoes"><button class="mini" id="skTodas">Marcar todas as visíveis</button><span class="small" id="skCont">0 marcada(s)</span></div>' +
        '<div class="adm-lista" id="skLista" style="max-height:44vh;overflow:auto"></div>' +
        '<div class="folha-acoes"><button class="btn btn-sec" id="skVoltar">Voltar</button><button class="btn btn-primario" id="skOk">Adicionar</button></div><div id="skMsg"></div>',
      montar: function () {
        function pintar() {
          var ls = lista(document.getElementById('skBusca').value, document.getElementById('skCat').value);
          document.getElementById('skLista').innerHTML = ls.length ? ls.slice(0, 200).map(function (m) {
            return '<label class="adm-item rd-sel"><input type="checkbox" data-mid="' + m.id + '" ' + (escolhidas[m.id] ? 'checked' : '') + '>' +
              '<div class="tx"><b>' + esc(m.titulo) + '</b><small>' + esc(m.artista || '—') + ' • ' + duracaoTxt(m.duracao_seg) + (jaTem[m.id] ? ' • já está na playlist' : '') + '</small></div></label>';
          }).join('') : '<div class="small txt-c">Nenhuma música encontrada.</div>';
          UI.$$('[data-mid]', document.getElementById('skLista')).forEach(function (c) {
            c.onchange = function () { escolhidas[c.getAttribute('data-mid')] = c.checked; contar(); };
          });
          contar();
        }
        function contar() {
          var n = Object.keys(escolhidas).filter(function (k) { return escolhidas[k]; }).length;
          document.getElementById('skCont').textContent = n + ' marcada(s)';
        }
        document.getElementById('skBusca').oninput = pintar;
        document.getElementById('skCat').onchange = pintar;
        document.getElementById('skTodas').onclick = function () {
          lista(document.getElementById('skBusca').value, document.getElementById('skCat').value).slice(0, 200).forEach(function (m) { escolhidas[m.id] = true; });
          pintar();
        };
        document.getElementById('skVoltar').onclick = function () { abrirItens(p.id); };
        document.getElementById('skOk').onclick = function () {
          var ids = Object.keys(escolhidas).filter(function (k) { return escolhidas[k]; });
          if (!ids.length) { document.getElementById('skMsg').innerHTML = '<div class="msg-erro">Marque ao menos uma música.</div>'; return; }
          var b = this; b.disabled = true; b.textContent = 'Adicionando…';
          var maior = 0;
          itensAtuais.forEach(function (i) { if (i.ordem > maior) maior = i.ordem; });
          var linhas = ids.map(function (id, idx) { return { playlist_id: p.id, musica_id: id, ordem: maior + idx + 1 }; });
          DB.Tabela.inserir('ibnm_radio_playlist_itens', linhas).then(function () {
            UI.toast(ids.length + ' música(s) adicionada(s).');
            abrirItens(p.id);
          }).catch(function (e) {
            document.getElementById('skMsg').innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div>';
            b.disabled = false; b.textContent = 'Adicionar';
          });
        };
        pintar();
      }
    });
  }

  /* ============================================================
     4. GRADE DE PROGRAMAÇÃO
     ============================================================ */
  function grade(box) {
    Promise.all([carregarGrade(), carregarPlaylists()]).then(function () { desenharGrade(box); }).catch(function (e) { erro(box, e); });
  }

  function desenharGrade(box) {
    var grupos = [];
    var todos = S.grade.filter(function (g) { return g.dia_semana === null || g.dia_semana === undefined; });
    if (todos.length) grupos.push(['Todos os dias', todos]);
    for (var d = 0; d < 7; d++) {
      var doDia = S.grade.filter(function (g) { return g.dia_semana === d; });
      if (doDia.length) grupos.push([DIAS[d], doDia]);
    }
    box.innerHTML =
      '<button class="btn btn-primario btn-bloco" id="grNova">➕ Novo programa</button>' +
      '<div class="adm-aviso mt14">A grade diz <b>o que toca em cada horário</b>. Se dois programas se cruzarem, vale o que começa mais tarde, e um programa de um dia específico vale mais que um de “todos os dias”. Horário sem programa toca a playlist de reserva.</div>' +
      (grupos.length ? grupos.map(function (gr) {
        return '<h4 class="rd-dia-titulo">' + gr[0] + '</h4><div class="adm-lista">' + gr[1].map(function (g) {
          var pl = achar(S.playlists, g.playlist_id);
          return '<div class="adm-item"><div class="rd-hora">' + horaCurta(g.hora_ini) + '<small>' + horaCurta(g.hora_fim) + '</small></div>' +
            '<div class="tx"><b>' + esc(g.titulo || 'Programa') + '</b><small>' + (pl ? '📋 ' + esc(pl.nome) : '<span class="badge-off">sem playlist</span>') +
            (g.locutor ? ' • 🎙️ ' + esc(g.locutor) : '') + ' • ' + (g.ativo ? '<span class="badge-on">ativo</span>' : '<span class="badge-off">pausado</span>') + '</small></div>' +
            '<div class="acoes-mini"><button class="mini" data-gr-edit="' + g.id + '">Editar</button>' +
            '<button class="mini perigo" data-gr-del="' + g.id + '">Excluir</button></div></div>';
        }).join('') + '</div>';
      }).join('') : '<div class="mt14">' + Views.vazio('🗓️', 'Grade vazia', 'Sem grade, a rádio toca todas as músicas ativas o dia inteiro. Crie programas para ter horários, como “Louvores da manhã” às 6h.') + '</div>');

    document.getElementById('grNova').onclick = function () { editorGrade(null); };
    UI.$$('[data-gr-edit]', box).forEach(function (b) { b.onclick = function () { editorGrade(achar(S.grade, b.getAttribute('data-gr-edit'))); }; });
    UI.$$('[data-gr-del]', box).forEach(function (b) {
      b.onclick = function () {
        UI.confirmar('Excluir programa', 'Este horário sai da grade.', 'Excluir', true).then(function (ok) {
          if (!ok) return;
          DB.Tabela.apagar('ibnm_radio_grade', { id: 'eq.' + b.getAttribute('data-gr-del') }).then(function () {
            UI.toast('Programa excluído.'); atualizarOuvinte(); grade(box);
          }).catch(function (e) { UI.toast(e.message); });
        });
      };
    });
  }

  function editorGrade(g) {
    g = g || {};
    var novo = !g.id;
    var diaAtual = (g.dia_semana === null || g.dia_semana === undefined) ? 'todos' : String(g.dia_semana);
    var opsDia = '<option value="todos" ' + (diaAtual === 'todos' ? 'selected' : '') + '>Todos os dias</option>' +
      (novo ? '<option value="uteis">Segunda a sexta</option><option value="fds">Sábado e domingo</option>' : '') +
      DIAS.map(function (n, i) { return '<option value="' + i + '" ' + (diaAtual === String(i) ? 'selected' : '') + '>' + n + '</option>'; }).join('');
    UI.abrirFolha({
      titulo: novo ? 'Novo programa' : 'Editar programa',
      html:
        A.campo('grTitulo', 'Nome do programa', g.titulo || '', 'text', 'placeholder="Louvores da manhã"') +
        A.campo('grLocutor', 'Locutor / apresentador (opcional)', g.locutor || '') +
        A.area('grDesc', 'Descrição (opcional)', g.descricao || '', '', 60) +
        '<div class="campo"><label for="grDia">Dia</label><select id="grDia">' + opsDia + '</select></div>' +
        '<div class="linha">' + A.campo('grIni', 'Começa às', horaCurta(g.hora_ini) || '06:00', 'time') + A.campo('grFim', 'Termina às', horaCurta(g.hora_fim) || '09:00', 'time') + '</div>' +
        '<div class="dica" style="margin:-6px 0 10px">Se terminar depois da meia-noite (ex.: das 22:00 às 02:00), é só colocar o horário final menor que o inicial.</div>' +
        '<div class="campo"><label for="grPl">Playlist que toca neste horário</label><select id="grPl"><option value="">Escolha…</option>' +
        S.playlists.map(function (p) { return '<option value="' + p.id + '" ' + (g.playlist_id === p.id ? 'selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select></div>' +
        A.ligaSwitch('grAtivo', 'Programa ativo', 'Pausado, o horário volta a tocar a playlist de reserva.', g.ativo !== false) +
        '<div class="folha-acoes"><button class="btn btn-sec" id="grCancelar">Cancelar</button><button class="btn btn-primario" id="grSalvar">Salvar</button></div><div id="grMsg"></div>',
      montar: function () {
        document.getElementById('grCancelar').onclick = UI.fecharFolha;
        document.getElementById('grSalvar').onclick = function () {
          var b = this, msg = document.getElementById('grMsg');
          var base = {
            titulo: document.getElementById('grTitulo').value.trim(),
            locutor: document.getElementById('grLocutor').value.trim(),
            descricao: document.getElementById('grDesc').value.trim(),
            hora_ini: document.getElementById('grIni').value,
            hora_fim: document.getElementById('grFim').value,
            playlist_id: document.getElementById('grPl').value || null,
            ativo: document.getElementById('grAtivo').checked
          };
          var dia = document.getElementById('grDia').value;
          if (!base.titulo) { msg.innerHTML = '<div class="msg-erro">Dê um nome ao programa.</div>'; return; }
          if (!base.hora_ini || !base.hora_fim) { msg.innerHTML = '<div class="msg-erro">Informe o horário de início e de fim.</div>'; return; }
          if (base.hora_ini === base.hora_fim) { msg.innerHTML = '<div class="msg-erro">O início e o fim não podem ser iguais.</div>'; return; }
          if (!base.playlist_id) { msg.innerHTML = '<div class="msg-erro">Escolha a playlist deste programa.</div>'; return; }
          b.disabled = true; b.textContent = 'Salvando…';
          var acao;
          if (novo) {
            var dias = dia === 'todos' ? [null] : dia === 'uteis' ? [1, 2, 3, 4, 5] : dia === 'fds' ? [0, 6] : [Number(dia)];
            acao = DB.Tabela.inserir('ibnm_radio_grade', dias.map(function (d) { return Object.assign({}, base, { dia_semana: d }); }));
          } else {
            acao = DB.Tabela.atualizar('ibnm_radio_grade', { id: 'eq.' + g.id }, Object.assign({}, base, { dia_semana: dia === 'todos' ? null : Number(dia) }));
          }
          acao.then(function () {
            UI.fecharFolha(); UI.toast('Programa salvo.'); atualizarOuvinte(); abrirSub();
          }).catch(function (e) {
            msg.innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div>';
            b.disabled = false; b.textContent = 'Salvar';
          });
        };
      }
    });
  }

  /* ============================================================
     5. PEDIDOS
     ============================================================ */
  function pedidos(box) {
    DB.Tabela.listar('ibnm_radio_pedidos', { ordem: 'criado_em.desc', limite: 100 }).then(function (lista) {
      var pend = lista.filter(function (p) { return p.status === 'pendente'; }).length;
      box.innerHTML = '<div class="adm-aviso">Pedidos de música e dedicatórias enviados pelos ouvintes. ' + pend + ' aguardando. Depois de colocar a música na playlist ou ler o recado, marque como <b>atendido</b>.</div>' +
        '<div class="adm-lista">' + (lista.length ? lista.map(function (p) {
          var d = new Date(p.criado_em);
          return '<div class="adm-item"><div class="tx"><b>🎵 ' + esc(p.musica) + '</b><small>' + esc(p.nome || 'Ouvinte') + ' • ' + d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) +
            ' • <span class="status-pill ' + (p.status === 'atendido' ? 'confirmado' : p.status === 'pendente' ? 'pendente' : '') + '">' + p.status + '</span>' +
            (p.mensagem ? '<br>💬 ' + esc(p.mensagem) : '') + '</small></div>' +
            '<div class="acoes-mini">' + (p.status !== 'atendido' ? '<button class="mini ok" data-ped="atendido" data-id="' + p.id + '">Atendido</button>' : '') +
            (p.status === 'pendente' ? '<button class="mini" data-ped="recusado" data-id="' + p.id + '">Recusar</button>' : '') +
            '<button class="mini perigo" data-ped-del="' + p.id + '">Excluir</button></div></div>';
        }).join('') : Views.vazio('🙏', 'Nenhum pedido ainda', 'Quando alguém pedir uma música na rádio, aparece aqui.')) + '</div>';
      UI.$$('[data-ped]', box).forEach(function (b) {
        b.onclick = function () {
          DB.Tabela.atualizar('ibnm_radio_pedidos', { id: 'eq.' + b.getAttribute('data-id') }, { status: b.getAttribute('data-ped') }).then(function () { pedidos(box); }).catch(function (e) { UI.toast(e.message); });
        };
      });
      UI.$$('[data-ped-del]', box).forEach(function (b) {
        b.onclick = function () {
          DB.Tabela.apagar('ibnm_radio_pedidos', { id: 'eq.' + b.getAttribute('data-ped-del') }).then(function () { pedidos(box); }).catch(function (e) { UI.toast(e.message); });
        };
      });
    }).catch(function (e) { erro(box, e); });
  }

  /* ============================================================
     6. NÚMEROS
     ============================================================ */
  function stats(box) {
    DB.rpc('ibnm_radio_stats', {}).then(function (s) {
      s = s || {};
      var top = Array.isArray(s.top) ? s.top : [];
      var maior = top.length ? top[0].total : 1;
      box.innerHTML =
        '<div class="rd-cards">' +
        cartao('👥', s.ouvintes_agora || 0, 'ouvindo agora') +
        cartao('▶️', s.reproducoes_hoje || 0, 'músicas ouvidas hoje') +
        cartao('📅', s.reproducoes_7d || 0, 'nos últimos 7 dias') +
        cartao('🙏', s.pedidos_pendentes || 0, 'pedidos aguardando') +
        cartao('🎵', s.musicas || 0, 'músicas na biblioteca') +
        cartao('📋', s.playlists || 0, 'playlists') + '</div>' +
        '<section class="secao mt14"><h3 class="sec-titulo mb10">Mais ouvidas (30 dias)</h3><div class="card">' +
        (top.length ? top.map(function (t, i) {
          return '<div class="rd-top"><span class="rd-num">' + (i + 1) + '</span><div class="rd-top-tx"><b>' + esc(t.titulo || 'Sem título') + '</b><small>' + esc(t.artista || '') + '</small>' +
            '<div class="rd-top-barra"><i style="width:' + Math.max(6, Math.round((t.total / maior) * 100)) + '%"></i></div></div><b>' + t.total + '</b></div>';
        }).join('') : '<span class="small">Os números aparecem conforme as pessoas ouvirem a rádio.</span>') + '</div></section>' +
        '<button class="btn btn-sec btn-bloco mt14" id="stAtualizar">🔄 Atualizar</button>';
      document.getElementById('stAtualizar').onclick = function () { abrirSub(); };
    }).catch(function (e) {
      box.innerHTML = '<div class="msg-erro">' + esc(e.message) + '</div><div class="adm-aviso mt10">Se aparecer erro de função, rode o arquivo <b>sql/02-radio.sql</b> no Supabase (SQL Editor).</div>';
    });
  }

  function cartao(ic, n, txt) {
    return '<div class="rd-card"><span>' + ic + '</span><b>' + n + '</b><small>' + txt + '</small></div>';
  }

  window.IBNM.AdminRadio = { montar: montar };
})();

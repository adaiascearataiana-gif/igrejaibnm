/* ============================================================
   MINISTÉRIOS — escalas de serviço e repertório de louvor
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  function Views() { return window.IBNM.Views; }
  function vazio(e, t, s) { return Views().vazio(e, t, s); }
  function meuId() { var u = Auth.usuario(); return u ? u.id : null; }
  function voltar(ir, rot) { return '<div class="detalhe-topo"><button class="voltar" data-ir="' + (ir || '#/inicio') + '">← ' + (rot || 'Início') + '</button></div>'; }
  function titulo(t) { return '<h2 style="font-size:1.2rem;margin:0 0 12px">' + t + '</h2>'; }

  /* ============================================================
     ESCALAS (#/escalas): minhas escalas + todas publicadas
     ============================================================ */
  var escAba = 'minhas';
  function escalas() {
    if (!Auth.logado()) return { html: voltar() + '<div class="card mt14 txt-c"><b>Entre para ver as escalas</b><button class="btn btn-primario btn-bloco mt10" data-ir="#/entrar">Entrar ou criar conta</button></div>' };
    var html = voltar() + titulo('📋 Escalas de serviço') +
      '<div class="abas"><button class="aba' + (escAba === 'minhas' ? ' on' : '') + '" data-aba="minhas">Minhas escalas</button><button class="aba' + (escAba === 'todas' ? ' on' : '') + '" data-aba="todas">Todas</button></div><div id="escCorpo">' + UI.esqueleto(3, 100) + '</div>';
    return {
      html: html,
      montar: function (raiz) {
        UI.$$('[data-aba]', raiz).forEach(function (b) { b.onclick = function () { escAba = b.getAttribute('data-aba'); UI.$$('[data-aba]', raiz).forEach(function (x) { x.classList.toggle('on', x === b); }); desenhar(); }; });
        var desenhar = function () {
          var c = document.getElementById('escCorpo'); if (!c) return;
          c.innerHTML = UI.esqueleto(3, 100);
          var hoje = UI.hojeISO();
          Promise.all([
            DB.Tabela.listar('ibnm_escalas', { filtros: { publicado: 'eq.true', data: 'gte.' + hoje }, ordem: 'data.asc,hora.asc', limite: 60 }),
            DB.Tabela.listar('ibnm_escala_pessoas', { limite: 1000 }),
            DB.Tabela.listar('ibnm_grupos', { select: 'id,nome,icone', limite: 200 }).catch(function () { return []; })
          ]).then(function (r) {
            if (!document.getElementById('escCorpo')) return;
            var escs = r[0], pessoas = r[1], grupos = {}; r[2].forEach(function (g) { grupos[g.id] = g; });
            var porEscala = {}; pessoas.forEach(function (p) { (porEscala[p.escala_id] = porEscala[p.escala_id] || []).push(p); });
            if (escAba === 'minhas') escs = escs.filter(function (e) { return (porEscala[e.id] || []).some(function (p) { return p.user_id === meuId(); }); });
            if (!escs.length) { c.innerHTML = vazio('📋', escAba === 'minhas' ? 'Você não está em nenhuma escala' : 'Nenhuma escala publicada', escAba === 'minhas' ? 'Quando a liderança escalar você, aparece aqui e você confirma com um toque.' : 'As escalas dos próximos dias aparecem aqui.'); return; }
            c.innerHTML = escs.map(function (e) {
              var ps = porEscala[e.id] || [], g = grupos[e.grupo_id] || {}, minha = ps.filter(function (p) { return p.user_id === meuId(); })[0];
              var dc = UI.dataCurta(e.data);
              return '<div class="card escala' + (minha ? ' minha' : '') + '"><div class="escala-topo"><div class="evento-data"><b>' + dc.dia + '</b><small>' + dc.mes + '</small></div><div><b>' + UI.esc(e.titulo) + '</b><div class="small">' + (g.icone || '🤝') + ' ' + UI.esc(g.nome || 'Ministério') + (e.hora ? ' · ' + UI.hora(e.hora) : '') + ' · ' + UI.esc(UI.DIAS[UI.deISO(e.data).getDay()]) + '</div></div></div>' +
                (e.observacao ? '<p class="small">' + UI.esc(e.observacao) + '</p>' : '') +
                '<div class="escala-pessoas">' + ps.map(function (p) { return '<span class="pessoa' + (p.confirmado ? ' ok' : '') + (p.pediu_troca ? ' troca' : '') + '">' + (p.confirmado ? '✅ ' : p.pediu_troca ? '🔄 ' : '') + UI.esc(UI.primeiroNome(p.nome)) + (p.funcao ? ' <i>' + UI.esc(p.funcao) + '</i>' : '') + '</span>'; }).join('') + '</div>' +
                (minha ? '<div class="linha mt10" style="gap:8px;flex-wrap:wrap">' + (minha.confirmado ? '<span class="msg-ok" style="flex:1">Você confirmou. Obrigado por servir! 🙌</span>' : '<button class="btn btn-ok" data-conf="' + minha.id + '">✅ Confirmar presença</button>') + (minha.pediu_troca ? '<span class="small">Troca solicitada</span>' : '<button class="btn btn-sec" data-troca="' + minha.id + '">🔄 Pedir troca</button>') + '<button class="btn btn-fantasma" data-ics="' + e.id + '">📅 Agenda</button></div>' : '') +
                '</div>';
            }).join('');
            UI.$$('[data-conf]', c).forEach(function (b) { b.onclick = function () { b.disabled = true; DB.Tabela.atualizar('ibnm_escala_pessoas', { id: 'eq.' + b.getAttribute('data-conf') }, { confirmado: true, pediu_troca: false }).then(function () { UI.toast('Presença confirmada! 🙌'); UI.vibrar(); desenhar(); }).catch(function (e) { UI.toast(e.message); b.disabled = false; }); }; });
            UI.$$('[data-troca]', c).forEach(function (b) { b.onclick = function () { UI.confirmar('Pedir troca?', 'A liderança do ministério será avisada para encontrar outra pessoa.', 'Pedir troca').then(function (ok) { if (ok) DB.Tabela.atualizar('ibnm_escala_pessoas', { id: 'eq.' + b.getAttribute('data-troca') }, { pediu_troca: true, confirmado: false }).then(function () { UI.toast('Pedido de troca enviado.'); desenhar(); }); }); }; });
            UI.$$('[data-ics]', c).forEach(function (b) { b.onclick = function () { var e = escs.filter(function (x) { return x.id === b.getAttribute('data-ics'); })[0]; UI.baixarICS({ id: 'escala-' + e.id, titulo: 'Escala: ' + e.titulo, descricao: e.observacao || '', local: '', data: e.data, hora: e.hora }); }; });
          }).catch(function () { c.innerHTML = '<div class="small">Não foi possível carregar as escalas agora.</div>'; });
        };
        desenhar();
      }
    };
  }

  /* ============================================================
     LOUVOR (#/louvor): repertório, letras/cifras e repertório do culto
     ============================================================ */
  var louvorBusca = '', louvorAba = 'repertorio';
  function louvor() {
    if (!Auth.logado()) return { html: voltar() + '<div class="card mt14 txt-c"><b>Entre para ver o repertório</b><p class="small mt6">Letras, cifras e o repertório de cada culto para a equipe de louvor.</p><button class="btn btn-primario btn-bloco mt10" data-ir="#/entrar">Entrar ou criar conta</button></div>' };
    var html = voltar() + titulo('🎵 Louvor') +
      '<div class="abas"><button class="aba' + (louvorAba === 'repertorio' ? ' on' : '') + '" data-aba="repertorio">Músicas</button><button class="aba' + (louvorAba === 'cultos' ? ' on' : '') + '" data-aba="cultos">Repertório dos cultos</button></div><div id="lvCorpo"></div>';
    return {
      html: html,
      montar: function (raiz) {
        UI.$$('[data-aba]', raiz).forEach(function (b) { b.onclick = function () { louvorAba = b.getAttribute('data-aba'); UI.$$('[data-aba]', raiz).forEach(function (x) { x.classList.toggle('on', x === b); }); desenhar(); }; });
        var musicas = null;
        var carregar = function () { return musicas ? Promise.resolve(musicas) : DB.Tabela.listar('ibnm_louvor', { filtros: { ativo: 'eq.true' }, ordem: 'titulo.asc', limite: 500 }).then(function (r) { musicas = r; return r; }); };
        var desenhar = function () {
          var c = document.getElementById('lvCorpo'); if (!c) return;
          c.innerHTML = UI.esqueleto(4, 60);
          if (louvorAba === 'repertorio') {
            carregar().then(function (lista) {
              if (!document.getElementById('lvCorpo')) return;
              c.innerHTML = '<div class="campo"><input id="lvQ" placeholder="Buscar música, artista ou tom…" value="' + UI.esc(louvorBusca) + '"></div><div id="lvLista"></div>';
              var el = document.getElementById('lvLista'), inp = document.getElementById('lvQ');
              var filtrar = function () {
                var q = inp.value.trim().toLowerCase(); louvorBusca = q;
                var f = lista.filter(function (m) { return !q || (m.titulo + ' ' + m.artista + ' ' + m.tom + ' ' + m.categoria).toLowerCase().indexOf(q) >= 0; });
                if (!f.length) { el.innerHTML = vazio('🎵', lista.length ? 'Nada encontrado' : 'Repertório vazio', lista.length ? 'Tente outra palavra.' : 'A liderança de louvor cadastra as músicas no painel.'); return; }
                el.innerHTML = '<div class="menu-lista">' + f.map(function (m) { return '<button class="menu-item" data-mus="' + m.id + '"><span class="ic">🎵</span><span class="tx"><b>' + UI.esc(m.titulo) + '</b><small>' + UI.esc([m.artista, m.tom ? 'Tom ' + m.tom : '', m.categoria].filter(Boolean).join(' · ')) + '</small></span><span class="seta">›</span></button>'; }).join('') + '</div>';
                UI.$$('[data-mus]', el).forEach(function (b) { b.onclick = function () { verMusica(lista.filter(function (m) { return m.id === b.getAttribute('data-mus'); })[0]); }; });
              };
              inp.oninput = filtrar; filtrar();
            }).catch(function () { c.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
            return;
          }
          Promise.all([carregar(), DB.Tabela.listar('ibnm_setlists', { ordem: 'data.desc', limite: 30 })]).then(function (r) {
            if (!document.getElementById('lvCorpo')) return;
            var lista = r[0], sets = r[1], porId = {}; lista.forEach(function (m) { porId[m.id] = m; });
            if (!sets.length) { c.innerHTML = vazio('🎼', 'Nenhum repertório montado', 'O repertório de cada culto aparece aqui para a equipe ensaiar.'); return; }
            c.innerHTML = sets.map(function (s) {
              var itens = Array.isArray(s.itens) ? s.itens : [];
              return '<div class="card setlist"><b>' + UI.esc(s.titulo || 'Culto') + '</b><div class="small mb10">' + UI.dataLonga(s.data) + '</div><ol>' + itens.map(function (it) { var m = porId[it.id]; return '<li' + (m ? ' class="link" data-mus="' + m.id + '"' : '') + '>' + UI.esc(it.titulo || (m && m.titulo) || '') + (it.tom || (m && m.tom) ? ' <span class="selo">' + UI.esc(it.tom || m.tom) + '</span>' : '') + '</li>'; }).join('') + '</ol></div>';
            }).join('');
            UI.$$('[data-mus]', c).forEach(function (b) { b.onclick = function () { verMusica(porId[b.getAttribute('data-mus')]); }; });
          }).catch(function () { c.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
        };
        desenhar();
      }
    };
  }
  function verMusica(m) {
    if (!m) return;
    var temCifra = !!String(m.cifra || '').trim();
    var yt = m.youtube ? (window.IBNM.Comunidade ? window.IBNM.Comunidade.youtubeEmbed(m.youtube) : '') : '';
    var modo = 'letra';
    var corpo = UI.abrirFolha({
      titulo: m.titulo, sub: [m.artista, m.tom ? 'Tom ' + m.tom : ''].filter(Boolean).join(' · '),
      html: (temCifra ? '<div class="abas"><button class="aba on" data-m="letra">Letra</button><button class="aba" data-m="cifra">Cifra</button></div>' : '') +
        '<div class="linha mb10" style="gap:6px"><button class="btn btn-sec" id="lvMenor">A−</button><button class="btn btn-sec" id="lvMaior">A+</button><button class="btn btn-sec" id="lvRolar">▶ Rolar</button>' + (yt ? '<a class="btn btn-fantasma" href="' + UI.esc(m.youtube) + '" target="_blank" rel="noopener">▶️ Ouvir</a>' : '') + '</div>' +
        '<pre class="letra" id="lvTexto">' + UI.esc(m.letra || 'Letra não cadastrada.') + '</pre>',
      montar: function (c) {
        var pre = document.getElementById('lvTexto'), tam = 1.0, rolando = null;
        UI.$$('[data-m]', c).forEach(function (b) { b.onclick = function () { modo = b.getAttribute('data-m'); UI.$$('[data-m]', c).forEach(function (x) { x.classList.toggle('on', x === b); }); pre.textContent = modo === 'cifra' ? m.cifra : (m.letra || ''); pre.classList.toggle('cifra', modo === 'cifra'); }; });
        document.getElementById('lvMenor').onclick = function () { tam = Math.max(0.7, tam - 0.1); pre.style.fontSize = tam + 'rem'; };
        document.getElementById('lvMaior').onclick = function () { tam = Math.min(1.8, tam + 0.1); pre.style.fontSize = tam + 'rem'; };
        document.getElementById('lvRolar').onclick = function () {
          var folha = c.closest('.folha');
          if (rolando) { clearInterval(rolando); rolando = null; this.textContent = '▶ Rolar'; return; }
          this.textContent = '⏸ Parar';
          rolando = setInterval(function () { folha.scrollTop += 1; }, 60);
        };
      }
    });
    return corpo;
  }

  window.IBNM.Rotas = window.IBNM.Rotas || {};
  window.IBNM.Rotas.escalas = { tela: escalas, menu: 'mais', login: 'Escalas' };
  window.IBNM.Rotas.louvor = { tela: louvor, menu: 'mais', login: 'Louvor' };
  window.IBNM.Ministerios = { escalas: escalas, louvor: louvor, verMusica: verMusica };
})();

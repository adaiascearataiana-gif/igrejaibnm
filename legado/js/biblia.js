/* ============================================================
   BÍBLIA — leitura offline, versículo do dia, planos de leitura,
   favoritos, anotações e busca (texto Almeida, domínio público)
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;

  var B = {
    livros: null,          /* [{a:'gn', n:'Gênesis', c:50, t:'at'}] */
    cache: {},             /* a -> [[v,v,...],[...]] */
    versao: 'Almeida Revista (domínio público)',
    busca: '',
    aba: 'ler'
  };

  /* ---------------- dados ---------------- */
  function url(arq) { return CFG.PASTA_APP + 'biblia/' + arq; }

  function pegarJSON(arq) {
    return fetch(url(arq)).then(function (r) { if (!r.ok) throw new Error('Arquivo não encontrado'); return r.json(); });
  }

  function carregarLivros() {
    if (B.livros) return Promise.resolve(B.livros);
    return pegarJSON('livros.json').then(function (l) {
      B.livros = Array.isArray(l) ? l : [];
      return B.livros;
    }).catch(function () { B.livros = []; return B.livros; });
  }

  function carregarLivro(ab) {
    if (B.cache[ab]) return Promise.resolve(B.cache[ab]);
    return pegarJSON(ab + '.json').then(function (caps) {
      if (!Array.isArray(caps)) throw new Error('vazio');
      B.cache[ab] = caps;
      return caps;
    });
  }

  function livro(ab) {
    return (B.livros || []).filter(function (l) { return l.a === ab; })[0] || null;
  }

  function baixarTudo(aoProgredir) {
    return carregarLivros().then(function (ls) {
      var i = 0;
      return ls.reduce(function (p, l) {
        return p.then(function () {
          return carregarLivro(l.a).catch(function () {}).then(function () { i++; if (aoProgredir) aoProgredir(i, ls.length); });
        });
      }, Promise.resolve());
    });
  }

  /* ---------------- referência bonita ---------------- */
  function ref(ab, cap, v) {
    var l = livro(ab);
    return (l ? l.n : ab) + ' ' + cap + (v ? ':' + v : '');
  }

  /* ---------------- sequência de leitura (dias seguidos) ---------------- */
  function sequencia() {
    try { return JSON.parse(localStorage.getItem('ibnm.seq') || 'null') || { dias: 0, ultimo: '' }; } catch (e) { return { dias: 0, ultimo: '' }; }
  }
  function registrarLeitura() {
    var s = sequencia(), hoje = UI.hojeISO();
    if (s.ultimo === hoje) return s;
    var ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    s.dias = (s.ultimo === UI.iso(ontem)) ? (s.dias || 0) + 1 : 1;
    s.ultimo = hoje;
    try { localStorage.setItem('ibnm.seq', JSON.stringify(s)); } catch (e) {}
    return s;
  }

  /* ---------------- última leitura ---------------- */
  function ultima() {
    try { return JSON.parse(localStorage.getItem('ibnm.biblia.ultimo') || 'null'); } catch (e) { return null; }
  }
  function guardarUltima(ab, cap) {
    try { localStorage.setItem('ibnm.biblia.ultimo', JSON.stringify({ ab: ab, cap: cap, em: Date.now() })); } catch (e) {}
  }

  /* ---------------- favoritos ---------------- */
  function favoritos() {
    try { return JSON.parse(localStorage.getItem('ibnm.favs') || '[]') || []; } catch (e) { return []; }
  }
  function guardarFavoritos(lista) { try { localStorage.setItem('ibnm.favs', JSON.stringify(lista.slice(0, 500))); } catch (e) {} }
  function ehFavorito(chave) { return favoritos().some(function (f) { return f.ref === chave; }); }
  function alternarFavorito(chave, texto) {
    var lista = favoritos();
    var tem = ehFavorito(chave);
    if (tem) lista = lista.filter(function (f) { return f.ref !== chave; });
    else lista.unshift({ ref: chave, texto: texto, em: Date.now() });
    guardarFavoritos(lista);
    if (Auth.logado()) {
      if (tem) DB.Tabela.apagar('ibnm_favoritos', { ref: 'eq.' + chave, user_id: 'eq.' + (Auth.usuario() || {}).id }).catch(function () {});
      else DB.Tabela.inserir('ibnm_favoritos', { ref: chave, texto: texto }, { upsert: true, conflito: 'user_id,ref' }).catch(function () {});
    }
    return !tem;
  }
  function sincronizarFavoritos() {
    if (!Auth.logado()) return Promise.resolve();
    return DB.Tabela.listar('ibnm_favoritos', { ordem: 'criado_em.desc', limite: 500 }).then(function (r) {
      var locais = favoritos();
      var mapa = {};
      (r || []).forEach(function (f) { mapa[f.ref] = { ref: f.ref, texto: f.texto, em: new Date(f.criado_em).getTime() }; });
      locais.forEach(function (f) { if (!mapa[f.ref]) { mapa[f.ref] = f; DB.Tabela.inserir('ibnm_favoritos', { ref: f.ref, texto: f.texto }, { upsert: true, conflito: 'user_id,ref' }).catch(function () {}); } });
      guardarFavoritos(Object.keys(mapa).map(function (k) { return mapa[k]; }).sort(function (a, b) { return (b.em || 0) - (a.em || 0); }));
    }).catch(function () {});
  }

  /* ---------------- versículo do dia ---------------- */
  var VERSICULOS_DIA = [
    'jo 3 16', 'sl 23 1', 'fp 4 13', 'jr 29 11', 'rm 8 28', 'pv 3 5', 'is 41 10', 'sl 46 1', 'mt 11 28', 'js 1 9',
    'sl 119 105', 'rm 12 2', 'gl 5 22', '2tm 1 7', 'hb 11 1', 'sl 37 5', 'is 40 31', 'mt 6 33', '1co 13 4', 'sl 27 1',
    'rm 5 8', 'ef 2 8', 'jo 14 6', 'sl 91 1', 'fp 4 6', '1pe 5 7', 'pv 18 10', 'sl 34 8', 'is 53 5', 'mt 5 16',
    'jo 8 32', 'rm 15 13', 'sl 121 1', 'lm 3 22', 'tg 1 5', 'cl 3 23', 'sl 103 2', 'jo 10 10', '2co 5 17', 'sl 1 1',
    'pv 16 3', 'mt 28 20', 'rm 10 9', 'dt 31 6', 'sl 139 14', 'is 26 3', '1jo 4 19', 'sl 100 4', 'jo 15 5', 'hb 13 8',
    'sl 19 14', 'mq 6 8', 'ef 6 10', 'sl 73 26', 'mt 7 7', 'rm 8 38', 'pv 22 6', 'sl 55 22', 'is 43 2', '1ts 5 16',
    'jo 16 33', 'sl 32 8', 'gl 2 20', 'sl 118 24', '2co 12 9', 'jo 1 12', 'sl 51 10', 'rm 6 23', 'ne 8 10', 'hb 4 16',
    'sl 16 11', 'mt 22 37', 'ef 3 20', 'sl 62 1', 'is 55 8', 'jo 13 34', 'sl 86 5', 'rm 8 1', 'pv 4 23', '1co 10 13',
    'sl 145 18', 'mt 19 26', 'cl 3 2', 'sl 40 1', 'is 9 6', 'lc 1 37', 'sl 42 11', 'rm 12 12', 'ap 21 4', 'sl 90 12',
    'jo 11 25', 'ef 4 32', 'sl 143 8', 'tg 4 8', '1jo 1 9', 'sl 63 1', 'hb 12 1', 'sl 18 2', 'jo 6 35', 'mt 5 9'
  ];

  function refDoDia(d) {
    d = d || new Date();
    var inicio = new Date(d.getFullYear(), 0, 0);
    var dia = Math.floor((d - inicio) / 86400000);
    var p = VERSICULOS_DIA[dia % VERSICULOS_DIA.length].split(' ');
    return { ab: p[0], cap: Number(p[1]), v: Number(p[2]) };
  }

  function versiculoDoDia() {
    var r = refDoDia();
    return carregarLivros().then(function () {
      return carregarLivro(r.ab).then(function (caps) {
        var texto = (caps[r.cap - 1] || [])[r.v - 1] || '';
        return { ab: r.ab, cap: r.cap, v: r.v, texto: texto, ref: ref(r.ab, r.cap, r.v) };
      });
    }).catch(function () { return null; });
  }

  /* cartão do versículo do dia (tela inicial) — preenchido depois que a Bíblia carrega */
  function cartaoVersiculoDia() {
    return '<section class="secao"><div class="card vdia" id="vdia">' +
      '<div class="vdia-topo"><span>✨ Versículo do dia</span><small>' + UI.esc(UI.dataBR(UI.hojeISO())) + '</small></div>' +
      '<div class="esqueleto" style="height:54px"></div></div></section>';
  }

  function preencherVersiculoDia() {
    var el = document.getElementById('vdia');
    if (!el) return;
    versiculoDoDia().then(function (v) {
      if (!document.getElementById('vdia')) return;
      if (!v || !v.texto) { el.closest('section').remove(); return; }
      el.innerHTML = '<div class="vdia-topo"><span>✨ Versículo do dia</span><small>' + UI.esc(UI.dataBR(UI.hojeISO())) + '</small></div>' +
        '<p class="vdia-texto">“' + UI.esc(v.texto) + '”</p><b class="vdia-ref">' + UI.esc(v.ref) + '</b>' +
        '<div class="vdia-acoes">' +
        '<button class="mini" data-ir="#/biblia/' + v.ab + '/' + v.cap + '">📖 Ler capítulo</button>' +
        '<button class="mini" id="vdiaComp">🔗 Compartilhar</button>' +
        '<button class="mini" id="vdiaImg">🖼️ Imagem</button>' +
        '</div>';
      document.getElementById('vdiaComp').onclick = function () {
        UI.compartilhar({ titulo: 'Versículo do dia', texto: '“' + v.texto + '” — ' + v.ref, url: CFG.URL_APP + '#/biblia/' + v.ab + '/' + v.cap });
      };
      document.getElementById('vdiaImg').onclick = function () { if (window.IBNM.Extras) window.IBNM.Extras.imagemVersiculo(v.texto, v.ref); };
    });
  }

  /* ---------------- planos de leitura ---------------- */
  var PLANOS = {
    biblia365: { nome: 'Bíblia em 1 ano', sub: 'Toda a Bíblia em 365 dias (3 a 4 capítulos por dia)', dias: 365, ic: '📚' },
    nt90: { nome: 'Novo Testamento em 90 dias', sub: 'Dos Evangelhos ao Apocalipse (cerca de 3 capítulos por dia)', dias: 90, ic: '✝️' },
    evangelhos40: { nome: 'Os 4 Evangelhos em 40 dias', sub: 'A vida de Jesus em Mateus, Marcos, Lucas e João', dias: 40, ic: '🕊️' },
    salmos30: { nome: 'Salmos em 30 dias', sub: '5 salmos por dia para orar e louvar', dias: 30, ic: '🎶' },
    pv31: { nome: 'Provérbios em 31 dias', sub: 'Um capítulo de sabedoria por dia', dias: 31, ic: '💡' }
  };

  function capitulosDoPlano(id) {
    var ls = B.livros || [], caps = [];
    var add = function (filtro) { ls.forEach(function (l) { if (filtro(l)) for (var c = 1; c <= l.c; c++) caps.push({ ab: l.a, cap: c }); }); };
    if (id === 'biblia365') add(function () { return true; });
    else if (id === 'nt90') add(function (l) { return l.t === 'nt'; });
    else if (id === 'evangelhos40') add(function (l) { return ['mt', 'mc', 'lc', 'jo'].indexOf(l.a) >= 0; });
    else if (id === 'salmos30') add(function (l) { return l.a === 'sl'; });
    else if (id === 'pv31') add(function (l) { return l.a === 'pv'; });
    return caps;
  }

  function diasDoPlano(id) {
    var caps = capitulosDoPlano(id), n = PLANOS[id].dias, dias = [], por = caps.length / n, acc = 0;
    for (var d = 0; d < n; d++) {
      var fim = Math.round((d + 1) * por);
      dias.push(caps.slice(acc, fim));
      acc = fim;
    }
    return dias;
  }

  function estadoPlano(id) {
    try { return JSON.parse(localStorage.getItem('ibnm.plano.' + id) || 'null') || { inicio: '', feitos: [] }; } catch (e) { return { inicio: '', feitos: [] }; }
  }
  function guardarPlano(id, st) { try { localStorage.setItem('ibnm.plano.' + id, JSON.stringify(st)); } catch (e) {} }

  function iniciarPlano(id) {
    var st = estadoPlano(id);
    if (!st.inicio) { st.inicio = UI.hojeISO(); guardarPlano(id, st); }
    try { localStorage.setItem('ibnm.plano.ativo', id); } catch (e) {}
  }
  function planoAtivo() { try { return localStorage.getItem('ibnm.plano.ativo') || ''; } catch (e) { return ''; } }

  function marcarDia(id, dia, feito) {
    var st = estadoPlano(id);
    var tem = st.feitos.indexOf(dia) >= 0;
    if (feito && !tem) st.feitos.push(dia);
    if (!feito && tem) st.feitos = st.feitos.filter(function (d) { return d !== dia; });
    guardarPlano(id, st);
    registrarLeitura();
    if (Auth.logado()) {
      if (feito) DB.Tabela.inserir('ibnm_leitura', { plano: id, dia: dia }, { upsert: true, conflito: 'user_id,plano,dia' }).catch(function () {});
      else DB.Tabela.apagar('ibnm_leitura', { plano: 'eq.' + id, dia: 'eq.' + dia, user_id: 'eq.' + (Auth.usuario() || {}).id }).catch(function () {});
    }
  }

  function diaDeHoje(id) {
    var st = estadoPlano(id);
    if (!st.inicio) return 1;
    var dif = Math.floor((UI.deISO(UI.hojeISO()) - UI.deISO(st.inicio)) / 86400000);
    return Math.min(PLANOS[id].dias, Math.max(1, dif + 1));
  }

  function sincronizarPlanos() {
    if (!Auth.logado()) return Promise.resolve();
    return DB.Tabela.listar('ibnm_leitura', { limite: 2000 }).then(function (r) {
      var porPlano = {};
      (r || []).forEach(function (x) { (porPlano[x.plano] = porPlano[x.plano] || []).push(x.dia); });
      Object.keys(porPlano).forEach(function (id) {
        if (!PLANOS[id]) return;
        var st = estadoPlano(id);
        porPlano[id].forEach(function (d) { if (st.feitos.indexOf(d) < 0) st.feitos.push(d); });
        if (!st.inicio) st.inicio = UI.hojeISO();
        guardarPlano(id, st);
      });
    }).catch(function () {});
  }

  /* ---------------- anotações ---------------- */
  function anotacoesLocais() { try { return JSON.parse(localStorage.getItem('ibnm.anotacoes') || '[]') || []; } catch (e) { return []; } }
  function guardarAnotacoesLocais(l) { try { localStorage.setItem('ibnm.anotacoes', JSON.stringify(l.slice(0, 300))); } catch (e) {} }

  function anotar(chave, titulo, textoExistente, id) {
    UI.abrirFolha({
      titulo: id ? 'Editar anotação' : 'Nova anotação',
      sub: titulo,
      html: '<div class="campo"><label>Sua anotação</label><textarea id="anTexto" style="min-height:140px" placeholder="O que Deus falou com você neste texto?">' + UI.esc(textoExistente || '') + '</textarea></div>' +
        '<div class="folha-acoes">' + (id ? '<button class="btn btn-perigo" id="anApagar">Apagar</button>' : '<button class="btn btn-sec" id="anCancelar">Cancelar</button>') +
        '<button class="btn btn-primario" id="anSalvar">Salvar</button></div>',
      montar: function () {
        var c = document.getElementById('anCancelar'); if (c) c.onclick = UI.fecharFolha;
        var a = document.getElementById('anApagar');
        if (a) a.onclick = function () {
          if (Auth.logado() && id && String(id).length > 20) DB.Tabela.apagar('ibnm_anotacoes', { id: 'eq.' + id }).catch(function () {});
          guardarAnotacoesLocais(anotacoesLocais().filter(function (x) { return String(x.id) !== String(id); }));
          UI.fecharFolha(); UI.toast('Anotação apagada.'); window.App.render();
        };
        document.getElementById('anSalvar').onclick = function () {
          var t = document.getElementById('anTexto').value.trim();
          if (!t) { UI.toast('Escreva algo antes de salvar.'); return; }
          var lista = anotacoesLocais();
          var item = { id: id || ('l' + Date.now()), ref: chave, titulo: titulo, texto: t, em: Date.now() };
          lista = lista.filter(function (x) { return String(x.id) !== String(item.id); }); lista.unshift(item); guardarAnotacoesLocais(lista);
          if (Auth.logado()) {
            var acao = (id && String(id).length > 20) ? DB.Tabela.atualizar('ibnm_anotacoes', { id: 'eq.' + id }, { texto: t, titulo: titulo }) : DB.Tabela.inserir('ibnm_anotacoes', { ref: chave, titulo: titulo, texto: t });
            acao.then(function (r) {
              if (r && r.id && !id) { lista = anotacoesLocais(); var l = lista.filter(function (x) { return x.id === item.id; })[0]; if (l) { l.id = r.id; guardarAnotacoesLocais(lista); } }
            }).catch(function () {});
          }
          UI.fecharFolha(); UI.toast('Anotação salva.');
        };
      }
    });
  }

  function sincronizarAnotacoes() {
    if (!Auth.logado()) return Promise.resolve();
    return DB.Tabela.listar('ibnm_anotacoes', { ordem: 'atualizado_em.desc', limite: 300 }).then(function (r) {
      var locais = anotacoesLocais(), mapa = {};
      (r || []).forEach(function (a) { mapa[a.id] = { id: a.id, ref: a.ref, titulo: a.titulo, texto: a.texto, em: new Date(a.atualizado_em).getTime() }; });
      locais.forEach(function (a) { if (!mapa[a.id]) mapa[a.id] = a; });
      guardarAnotacoesLocais(Object.keys(mapa).map(function (k) { return mapa[k]; }).sort(function (a, b) { return (b.em || 0) - (a.em || 0); }));
    }).catch(function () {});
  }

  /* ---------------- leitura em voz alta ---------------- */
  function ler(texto) {
    if (window.IBNM.Extras && window.IBNM.Extras.ler) return window.IBNM.Extras.ler(texto);
    UI.toast('Leitura em voz alta não disponível neste aparelho.');
  }

  /* ============================================================
     TELA: #/biblia  |  #/biblia/<livro>  |  #/biblia/<livro>/<cap>
     ============================================================ */
  function partes() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/');
    return { ab: h[1] || '', cap: Number(h[2] || 0) || 0 };
  }

  function topo(titulo, voltar, extra) {
    return '<div class="detalhe-topo"><button class="voltar" data-ir="' + (voltar || '#/inicio') + '">← ' + (voltar === '#/biblia' ? 'Bíblia' : 'Início') + '</button>' + (extra || '') + '</div>' +
      (titulo ? '<h2 style="font-size:1.2rem;margin:0 0 12px">' + titulo + '</h2>' : '');
  }

  function tela() {
    var p = partes();
    if (p.ab && p.cap) return telaCapitulo(p.ab, p.cap);
    if (p.ab) return telaLivro(p.ab);
    return telaInicio();
  }

  function telaInicio() {
    var u = ultima();
    var seq = sequencia();
    var ativo = planoAtivo();
    var html = topo('', '#/inicio') +
      '<div class="card biblia-capa"><div><span class="selo">📖 Bíblia Sagrada</span><h2>Leia, marque e anote</h2>' +
      '<p>' + UI.esc(B.versao) + ' · funciona sem internet depois de baixada.</p></div>' +
      (seq.dias > 1 ? '<div class="seq">🔥 ' + seq.dias + ' dias<br><small>seguidos lendo</small></div>' : '') + '</div>' +
      '<div class="abas" style="margin-top:12px">' +
      ['ler:📖 Ler', 'planos:🗓️ Planos', 'favs:⭐ Favoritos', 'notas:✍️ Anotações', 'buscar:🔍 Buscar'].map(function (x) {
        var k = x.split(':')[0], r = x.split(':')[1];
        return '<button data-baba="' + k + '" class="' + (B.aba === k ? 'on' : '') + '">' + r + '</button>';
      }).join('') + '</div><div id="bibCorpo">' + UI.esqueleto(4, 60) + '</div>';

    return {
      html: html,
      montar: function (raiz) {
        UI.$$('[data-baba]', raiz).forEach(function (b) { b.onclick = function () { B.aba = b.getAttribute('data-baba'); window.App.render(); }; });
        var corpo = document.getElementById('bibCorpo');
        carregarLivros().then(function () {
          if (!document.getElementById('bibCorpo')) return;
          if (!B.livros.length) { corpo.innerHTML = '<div class="vazio"><span class="em">📴</span><b>Bíblia ainda não baixada</b>Conecte-se à internet uma vez para carregar os livros.</div>'; return; }
          ({ ler: abaLer, planos: abaPlanos, favs: abaFavoritos, notas: abaAnotacoes, buscar: abaBuscar })[B.aba](corpo, u);
        });
      }
    };
  }

  function abaLer(corpo, u) {
    var html = '';
    if (u && livro(u.ab)) {
      html += '<button class="card card-clicavel continuar" data-ir="#/biblia/' + u.ab + '/' + u.cap + '"><div><small>Continuar lendo</small><b>' + UI.esc(ref(u.ab, u.cap)) + '</b></div><span class="evento-seta">›</span></button>';
    }
    html += '<div class="campo"><input id="bibFiltro" placeholder="Procurar livro (ex.: Salmos, João)…"></div>';
    var grupo = function (t, titulo) {
      return '<h3 class="sec-titulo mb10" style="margin-top:14px">' + titulo + '</h3><div class="livros">' +
        B.livros.filter(function (l) { return l.t === t; }).map(function (l) {
          return '<button class="livro" data-ir="#/biblia/' + l.a + '" data-nome="' + UI.esc(l.n.toLowerCase()) + '"><b>' + UI.esc(l.n) + '</b><small>' + l.c + ' cap.</small></button>';
        }).join('') + '</div>';
    };
    html += grupo('at', 'Antigo Testamento') + grupo('nt', 'Novo Testamento');
    html += '<div class="card mt14" style="text-align:center"><p class="small" style="margin:0 0 8px">Baixe a Bíblia inteira para ler sem internet.</p><button class="btn btn-sec" id="bibBaixar">⬇️ Baixar para ler offline</button></div>';
    corpo.innerHTML = html;
    var f = document.getElementById('bibFiltro');
    f.oninput = function () {
      var q = f.value.trim().toLowerCase();
      UI.$$('.livro', corpo).forEach(function (b) { b.style.display = (!q || b.getAttribute('data-nome').indexOf(q) >= 0) ? '' : 'none'; });
    };
    document.getElementById('bibBaixar').onclick = function () {
      var b = this; b.disabled = true;
      baixarTudo(function (i, n) { b.textContent = 'Baixando ' + i + ' de ' + n + '…'; }).then(function () { b.textContent = '✅ Bíblia salva neste aparelho'; UI.toast('Pronto! A Bíblia agora funciona sem internet.'); });
    };
  }

  function telaLivro(ab) {
    var html = topo('', '#/biblia') + '<div id="bibCorpo">' + UI.esqueleto(2, 60) + '</div>';
    return {
      html: html,
      montar: function () {
        carregarLivros().then(function () {
          var l = livro(ab), corpo = document.getElementById('bibCorpo');
          if (!corpo) return;
          if (!l) { corpo.innerHTML = '<div class="vazio">Livro não encontrado.</div>'; return; }
          var caps = '';
          for (var c = 1; c <= l.c; c++) caps += '<button class="cap" data-ir="#/biblia/' + ab + '/' + c + '">' + c + '</button>';
          corpo.innerHTML = '<h2 style="font-size:1.25rem;margin:0 0 4px">' + UI.esc(l.n) + '</h2><p class="small" style="margin:0 0 12px">Escolha o capítulo</p><div class="caps">' + caps + '</div>';
        });
      }
    };
  }

  function telaCapitulo(ab, cap) {
    var html = topo('', '#/biblia/' + ab, '<button class="voltar" id="bibOuvir" style="margin-left:auto">🔊 Ouvir</button>') +
      '<div id="bibCorpo">' + UI.esqueleto(6, 40) + '</div>';
    return {
      html: html,
      montar: function (raiz) {
        var btn = document.getElementById('bibOuvir');
        carregarLivros().then(function () { return carregarLivro(ab); }).then(function (caps) {
          var corpo = document.getElementById('bibCorpo');
          if (!corpo) return;
          var l = livro(ab);
          var versos = caps[cap - 1];
          if (!l || !versos) { corpo.innerHTML = '<div class="vazio">Capítulo não encontrado.</div>'; return; }
          guardarUltima(ab, cap);
          registrarLeitura();
          var chaveCap = ab + ' ' + cap;
          corpo.innerHTML = '<article class="card leitura"><h2>' + UI.esc(l.n) + ' ' + cap + '</h2>' +
            versos.map(function (v, i) {
              var chave = ab + ' ' + cap + ':' + (i + 1);
              return '<span class="vs' + (ehFavorito(chave) ? ' fav' : '') + '" data-v="' + (i + 1) + '"><sup>' + (i + 1) + '</sup>' + UI.esc(v) + ' </span>';
            }).join('') + '</article>' +
            '<div class="cap-nav">' +
            (cap > 1 ? '<button class="btn btn-sec" data-ir="#/biblia/' + ab + '/' + (cap - 1) + '">‹ Anterior</button>' : '<span></span>') +
            '<button class="btn btn-sec" id="bibNota">✍️ Anotar</button>' +
            (cap < l.c ? '<button class="btn btn-primario" data-ir="#/biblia/' + ab + '/' + (cap + 1) + '">Próximo ›</button>' : '<button class="btn btn-primario" data-ir="#/biblia">Livros</button>') +
            '</div>' +
            '<p class="small txt-c" style="margin-top:10px">Toque em um versículo para copiar, compartilhar, favoritar ou criar uma imagem.</p>';

          document.getElementById('bibNota').onclick = function () { anotar(chaveCap, ref(ab, cap)); };
          btn.onclick = function () { ler(l.n + ' capítulo ' + cap + '. ' + versos.join(' ')); };

          UI.$$('.vs', corpo).forEach(function (el) {
            el.onclick = function () {
              var n = Number(el.getAttribute('data-v')), texto = versos[n - 1], chave = ab + ' ' + cap + ':' + n, r = ref(ab, cap, n);
              UI.$$('.vs.sel', corpo).forEach(function (x) { x.classList.remove('sel'); });
              el.classList.add('sel');
              UI.abrirFolha({
                titulo: r, sub: '“' + texto.slice(0, 120) + (texto.length > 120 ? '…' : '') + '”',
                html: '<div class="grid2" style="gap:8px">' +
                  '<button class="btn btn-sec" id="vCopiar">📋 Copiar</button>' +
                  '<button class="btn btn-sec" id="vComp">🔗 Compartilhar</button>' +
                  '<button class="btn btn-sec" id="vFav">' + (ehFavorito(chave) ? '💛 Remover favorito' : '⭐ Favoritar') + '</button>' +
                  '<button class="btn btn-sec" id="vImg">🖼️ Criar imagem</button>' +
                  '<button class="btn btn-sec" id="vNota">✍️ Anotar</button>' +
                  '<button class="btn btn-sec" id="vOuvir">🔊 Ouvir</button></div>',
                montar: function () {
                  document.getElementById('vCopiar').onclick = function () { UI.copiar('“' + texto + '” — ' + r, 'Versículo copiado!'); UI.fecharFolha(); };
                  document.getElementById('vComp').onclick = function () { UI.compartilhar({ titulo: r, texto: '“' + texto + '” — ' + r, url: CFG.URL_APP + '#/biblia/' + ab + '/' + cap }); UI.fecharFolha(); };
                  document.getElementById('vFav').onclick = function () { var agora = alternarFavorito(chave, texto); el.classList.toggle('fav', agora); UI.toast(agora ? 'Salvo nos favoritos ⭐' : 'Removido dos favoritos.'); UI.fecharFolha(); };
                  document.getElementById('vImg').onclick = function () { UI.fecharFolha(); if (window.IBNM.Extras) window.IBNM.Extras.imagemVersiculo(texto, r); };
                  document.getElementById('vNota').onclick = function () { UI.fecharFolha(); setTimeout(function () { anotar(chave, r); }, 250); };
                  document.getElementById('vOuvir').onclick = function () { UI.fecharFolha(); ler(r + '. ' + texto); };
                }
              });
            };
          });
        }).catch(function () {
          var corpo = document.getElementById('bibCorpo');
          if (corpo) corpo.innerHTML = '<div class="vazio"><span class="em">📴</span><b>Sem internet</b>Este livro ainda não foi baixado. Conecte-se uma vez e ele fica salvo.</div>';
        });
      }
    };
  }

  /* ---------------- aba: planos ---------------- */
  function abaPlanos(corpo) {
    var ativo = planoAtivo();
    var html = '';
    Object.keys(PLANOS).forEach(function (id) {
      var p = PLANOS[id], st = estadoPlano(id), pct = st.feitos.length / p.dias * 100;
      html += '<div class="card plano' + (ativo === id ? ' ativo' : '') + '" data-plano="' + id + '"><div class="plano-ic">' + p.ic + '</div><div style="flex:1;min-width:0"><b>' + p.nome + '</b><small>' + p.sub + '</small>' +
        (st.inicio ? UI.progresso(pct) + '<small>' + st.feitos.length + ' de ' + p.dias + ' dias · ' + Math.round(pct) + '%</small>' : '') + '</div><span class="evento-seta">›</span></div>';
    });
    corpo.innerHTML = '<p class="small" style="margin:0 0 10px">Escolha um plano. Marque o dia como lido e acompanhe seu progresso — ele fica salvo na sua conta.</p>' + html;
    UI.$$('[data-plano]', corpo).forEach(function (c) { c.onclick = function () { abrirPlano(c.getAttribute('data-plano')); }; });
  }

  function abrirPlano(id) {
    var p = PLANOS[id], st = estadoPlano(id), dias = diasDoPlano(id);
    var hoje = st.inicio ? diaDeHoje(id) : 1;
    var lista = '';
    var de = Math.max(1, hoje - 3), ate = Math.min(p.dias, hoje + 6);
    for (var d = de; d <= ate; d++) {
      var feito = st.feitos.indexOf(d) >= 0;
      lista += '<div class="plano-dia' + (d === hoje ? ' hoje' : '') + (feito ? ' feito' : '') + '">' +
        '<label class="checkline"><input type="checkbox" data-dia="' + d + '" ' + (feito ? 'checked' : '') + '><b>Dia ' + d + (d === hoje ? ' · hoje' : '') + '</b></label>' +
        '<div class="plano-caps">' + dias[d - 1].map(function (c) { return '<button class="mini" data-ir="#/biblia/' + c.ab + '/' + c.cap + '">' + UI.esc(ref(c.ab, c.cap)) + '</button>'; }).join('') + '</div></div>';
    }
    UI.abrirFolha({
      titulo: p.ic + ' ' + p.nome, sub: p.sub,
      html: (st.inicio ? '<p class="small">Começou em ' + UI.dataBR(st.inicio) + ' · ' + st.feitos.length + ' de ' + p.dias + ' dias lidos</p>' + UI.progresso(st.feitos.length / p.dias * 100) : '<button class="btn btn-primario btn-bloco" id="plIniciar">Começar este plano hoje</button>') +
        '<div class="mt14">' + lista + '</div>' +
        (st.inicio ? '<button class="link-fino mt14" id="plReiniciar">Recomeçar do zero</button>' : ''),
      montar: function () {
        var ini = document.getElementById('plIniciar');
        if (ini) ini.onclick = function () { iniciarPlano(id); UI.fecharFolha(); UI.toast('Plano iniciado! Bom tempo com Deus.'); window.App.render(); };
        var rei = document.getElementById('plReiniciar');
        if (rei) rei.onclick = function () { guardarPlano(id, { inicio: UI.hojeISO(), feitos: [] }); UI.fecharFolha(); window.App.render(); };
        UI.$$('[data-dia]').forEach(function (ch) {
          ch.onchange = function () {
            if (!st.inicio) iniciarPlano(id);
            marcarDia(id, Number(ch.getAttribute('data-dia')), ch.checked);
            if (ch.checked) UI.toast('Dia marcado como lido ✅');
          };
        });
        UI.$$('#folhaConteudo [data-ir]').forEach(function (b) { b.addEventListener('click', function () { UI.fecharFolha(); }); });
      }
    });
  }

  /* ---------------- aba: favoritos ---------------- */
  function abaFavoritos(corpo) {
    var lista = favoritos();
    corpo.innerHTML = lista.length ? lista.map(function (f) {
      var p = f.ref.split(/[ :]/);
      return '<div class="card fav-item"><div class="versiculo" style="margin:0">“' + UI.esc(f.texto) + '”<b>' + UI.esc(nomeRef(f.ref)) + '</b></div>' +
        '<div class="vdia-acoes"><button class="mini" data-ir="#/biblia/' + p[0] + '/' + p[1] + '">📖 Abrir</button><button class="mini" data-comp="' + UI.esc(f.ref) + '">🔗 Compartilhar</button><button class="mini" data-rem="' + UI.esc(f.ref) + '">✕ Remover</button></div></div>';
    }).join('') : '<div class="vazio"><span class="em">⭐</span><b>Nenhum favorito ainda</b>Ao ler, toque em um versículo e escolha “Favoritar”.</div>';
    UI.$$('[data-rem]', corpo).forEach(function (b) { b.onclick = function () { var f = lista.filter(function (x) { return x.ref === b.getAttribute('data-rem'); })[0]; alternarFavorito(f.ref, f.texto); abaFavoritos(corpo); }; });
    UI.$$('[data-comp]', corpo).forEach(function (b) { b.onclick = function () { var f = lista.filter(function (x) { return x.ref === b.getAttribute('data-comp'); })[0]; UI.compartilhar({ titulo: nomeRef(f.ref), texto: '“' + f.texto + '” — ' + nomeRef(f.ref) }); }; });
    if (Auth.logado()) sincronizarFavoritos().then(function () { if (favoritos().length !== lista.length && document.getElementById('bibCorpo')) abaFavoritos(corpo); });
  }

  function nomeRef(chave) {
    var m = /^(\S+) (\d+)(?::(\d+))?$/.exec(chave);
    if (!m) return chave;
    return ref(m[1], Number(m[2]), m[3] ? Number(m[3]) : 0);
  }

  /* ---------------- aba: anotações ---------------- */
  function abaAnotacoes(corpo) {
    var lista = anotacoesLocais();
    corpo.innerHTML = lista.length ? lista.map(function (a) {
      return '<div class="card nota" data-nota="' + UI.esc(a.id) + '"><b>' + UI.esc(a.titulo || nomeRef(a.ref)) + '</b><p>' + UI.esc(a.texto) + '</p><small>' + UI.esc(UI.tempoRelativo(new Date(a.em || Date.now()).toISOString())) + ' · toque para editar</small></div>';
    }).join('') : '<div class="vazio"><span class="em">✍️</span><b>Nenhuma anotação</b>Ao ler a Bíblia ou o devocional, toque em “Anotar” para guardar o que Deus falou com você.</div>';
    UI.$$('[data-nota]', corpo).forEach(function (c) { c.onclick = function () { var a = lista.filter(function (x) { return String(x.id) === c.getAttribute('data-nota'); })[0]; anotar(a.ref, a.titulo || nomeRef(a.ref), a.texto, a.id); }; });
    if (Auth.logado()) sincronizarAnotacoes().then(function () { if (anotacoesLocais().length !== lista.length && document.getElementById('bibCorpo')) abaAnotacoes(corpo); });
  }

  /* ---------------- aba: busca ---------------- */
  function abaBuscar(corpo) {
    corpo.innerHTML = '<div class="campo"><input id="bibQ" placeholder="Palavra ou frase (ex.: amor, não temas)" value="' + UI.esc(B.busca) + '"></div>' +
      '<div class="linha" style="gap:8px"><button class="btn btn-primario" id="bibBuscar">🔍 Buscar</button><select id="bibOnde" class="btn btn-sec" style="flex:1"><option value="">Toda a Bíblia</option><option value="at">Antigo Testamento</option><option value="nt">Novo Testamento</option></select></div>' +
      '<div id="bibRes" class="mt14"></div>';
    var fazer = function () {
      var q = document.getElementById('bibQ').value.trim();
      B.busca = q;
      if (q.length < 3) { UI.toast('Digite pelo menos 3 letras.'); return; }
      var onde = document.getElementById('bibOnde').value;
      var res = document.getElementById('bibRes');
      res.innerHTML = '<div class="small">Procurando… (a primeira busca baixa os livros)</div>';
      var norm = function (t) { return t.toLowerCase().normalize ? t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t.toLowerCase(); };
      var nq = norm(q), achados = [];
      var ls = B.livros.filter(function (l) { return !onde || l.t === onde; });
      ls.reduce(function (p, l) {
        return p.then(function () {
          if (achados.length >= 80) return;
          return carregarLivro(l.a).then(function (caps) {
            caps.forEach(function (vs, ci) { vs.forEach(function (v, vi) { if (achados.length < 80 && norm(v).indexOf(nq) >= 0) achados.push({ ab: l.a, cap: ci + 1, v: vi + 1, texto: v }); }); });
          }).catch(function () {});
        });
      }, Promise.resolve()).then(function () {
        if (!document.getElementById('bibRes')) return;
        res.innerHTML = achados.length ? '<p class="small">' + achados.length + (achados.length >= 80 ? '+' : '') + ' resultado(s)</p>' + achados.map(function (a) {
          return '<div class="card card-clicavel" data-ir="#/biblia/' + a.ab + '/' + a.cap + '" style="margin-bottom:8px"><b style="font-size:.85rem;color:var(--verde-2)">' + UI.esc(ref(a.ab, a.cap, a.v)) + '</b><p style="margin:4px 0 0">' + UI.esc(a.texto) + '</p></div>';
        }).join('') : '<div class="vazio">Nada encontrado para “' + UI.esc(q) + '”.</div>';
      });
    };
    document.getElementById('bibBuscar').onclick = fazer;
    document.getElementById('bibQ').onkeydown = function (e) { if (e.key === 'Enter') fazer(); };
    if (B.busca) fazer();
  }

  /* ---------------- cartão do plano ativo (tela inicial) ---------------- */
  function cartaoPlanoInicio() {
    var id = planoAtivo();
    if (!id || !PLANOS[id]) return '';
    var p = PLANOS[id], st = estadoPlano(id), hoje = diaDeHoje(id), feito = st.feitos.indexOf(hoje) >= 0;
    return '<section class="secao"><div class="card card-clicavel plano-home" data-ir="#/biblia"><div class="plano-ic">' + p.ic + '</div><div style="flex:1;min-width:0"><b>' + p.nome + ' · dia ' + hoje + '</b>' +
      '<small>' + (feito ? '✅ Leitura de hoje concluída' : 'Leitura de hoje ainda não marcada') + '</small>' + UI.progresso(st.feitos.length / p.dias * 100) + '</div><span class="evento-seta">›</span></div></section>';
  }

  /* registro das telas */
  window.IBNM.Rotas = window.IBNM.Rotas || {};
  window.IBNM.Rotas.biblia = { tela: tela, menu: 'devocional' };

  window.IBNM.Biblia = {
    carregarLivros: carregarLivros, carregarLivro: carregarLivro, livro: livro, ref: ref,
    versiculoDoDia: versiculoDoDia, cartaoVersiculoDia: cartaoVersiculoDia, preencherVersiculoDia: preencherVersiculoDia,
    cartaoPlanoInicio: cartaoPlanoInicio, PLANOS: PLANOS, estadoPlano: estadoPlano, diasDoPlano: diasDoPlano,
    anotar: anotar, favoritos: favoritos, registrarLeitura: registrarLeitura, sequencia: sequencia,
    sincronizar: function () { return Promise.all([sincronizarFavoritos(), sincronizarAnotacoes(), sincronizarPlanos()]); }
  };
})();

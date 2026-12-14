/* ============================================================
   COMUNIDADE — oração (mural, "estou orando", anônimo, testemunho),
   testemunhos, galeria de fotos, enquetes, grupos/ministérios,
   fale com o pastor, transmissão ao vivo, inscrições e check-in.
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  function Views() { return window.IBNM.Views; }
  function Estado() { return Views().Estado; }
  function config() { return Views().config(); }
  function vazio(e, t, s) { return Views().vazio(e, t, s); }
  function voltar(ir, rot) { return '<div class="detalhe-topo"><button class="voltar" data-ir="' + (ir || '#/inicio') + '">← ' + (rot || 'Início') + '</button></div>'; }
  function titulo(t) { return '<h2 style="font-size:1.2rem;margin:0 0 12px">' + t + '</h2>'; }
  function meuId() { var u = Auth.usuario(); return u ? u.id : null; }
  function meuNome() { return (Auth.perfil && Auth.perfil.nome) || ''; }
  function pedirLogin(t, s) {
    return '<div class="card mt14 txt-c"><b>' + UI.esc(t || 'Entre para participar') + '</b><p class="small mt6">' + UI.esc(s || 'É rápido e gratuito.') + '</p><button class="btn btn-primario btn-bloco mt10" data-ir="#/entrar">Entrar ou criar conta</button></div>';
  }
  function ocupado(b, txt) { b.disabled = true; b.setAttribute('data-txt', b.textContent); b.textContent = txt || 'Enviando…'; }
  function livre(b) { b.disabled = false; b.textContent = b.getAttribute('data-txt') || b.textContent; }
  function erroEm(id, e) { var m = document.getElementById(id); if (m) m.innerHTML = '<div class="msg-erro">' + UI.esc((e && e.message) || 'Não foi possível agora.') + '</div>'; }

  /* ============================================================
     ORAÇÃO (substitui a tela antiga): enviar + meus pedidos + mural
     ============================================================ */
  var orAba = 'enviar';
  function oracao() {
    var html = voltar() +
      '<div class="card hero-oracao"><div style="font-size:1.6rem">🙏</div>' +
      '<h2 style="margin:6px 0 4px;font-size:1.18rem">Podemos orar com você?</h2>' +
      '<p style="margin:0;font-size:.86rem;opacity:.9">Escreva o seu pedido. A equipe de intercessão e a igreja oram por você.</p></div>';
    if (!Auth.logado()) return { html: html + pedirLogin('Entre para enviar seu pedido', 'Assim conseguimos acompanhar e guardar o seu pedido com cuidado.') };

    html += '<div class="abas mt14"><button class="aba' + (orAba === 'enviar' ? ' on' : '') + '" data-aba="enviar">✍️ Enviar</button><button class="aba' + (orAba === 'meus' ? ' on' : '') + '" data-aba="meus">Meus pedidos</button><button class="aba' + (orAba === 'mural' ? ' on' : '') + '" data-aba="mural">Mural da igreja</button></div><div id="orCorpo"></div>';
    return {
      html: html,
      montar: function (raiz) {
        UI.$$('[data-aba]', raiz).forEach(function (b) { b.onclick = function () { orAba = b.getAttribute('data-aba'); UI.$$('[data-aba]', raiz).forEach(function (x) { x.classList.toggle('on', x === b); }); desenharOracao(); }; });
        desenharOracao();
      }
    };
  }
  function desenharOracao() {
    var c = document.getElementById('orCorpo');
    if (!c) return;
    if (orAba === 'enviar') {
      c.innerHTML = '<div class="card"><div class="campo"><label>Seu pedido de oração</label><textarea id="orTexto" placeholder="Escreva aqui com as suas palavras…" style="min-height:130px"></textarea></div>' +
        '<label class="checkline"><input type="checkbox" id="orPrivado" checked> Manter em sigilo (só o pastor e a equipe veem)</label>' +
        '<label class="checkline" id="orAnonLinha" style="display:none"><input type="checkbox" id="orAnon"> Mostrar no mural sem o meu nome (anônimo)</label>' +
        '<button class="btn btn-primario btn-bloco" id="orEnviar">🙏 Enviar pedido</button><div id="orMsg"></div></div>' +
        '<p class="small txt-c mt10">Se desmarcar o sigilo, o pedido aparece no <b>Mural da igreja</b> e os irmãos podem tocar em “Estou orando”.</p>';
      var priv = document.getElementById('orPrivado');
      priv.onchange = function () { document.getElementById('orAnonLinha').style.display = priv.checked ? 'none' : 'flex'; };
      document.getElementById('orEnviar').onclick = function () {
        var txt = document.getElementById('orTexto').value.trim();
        var msg = document.getElementById('orMsg');
        if (txt.length < 5) { msg.innerHTML = '<div class="msg-erro">Escreva um pouco mais sobre o seu pedido.</div>'; return; }
        var b = this; ocupado(b);
        DB.Tabela.inserir('ibnm_oracoes', { nome: meuNome(), pedido: txt, privado: priv.checked, anonimo: !priv.checked && document.getElementById('orAnon').checked }).then(function () {
          msg.innerHTML = '<div class="msg-ok">Recebemos seu pedido. Estamos orando por você! 🙏</div>';
          document.getElementById('orTexto').value = ''; livre(b); UI.vibrar();
        }).catch(function (e) { erroEm('orMsg', e); livre(b); });
      };
      return;
    }
    c.innerHTML = UI.esqueleto(3, 90);
    if (orAba === 'meus') {
      DB.Tabela.listar('ibnm_oracoes', { filtros: { user_id: 'eq.' + meuId() }, ordem: 'criado_em.desc', limite: 50 }).then(function (lista) {
        if (orAba !== 'meus' || !document.getElementById('orCorpo')) return;
        if (!lista.length) { c.innerHTML = vazio('🙏', 'Nenhum pedido ainda', 'Quando você enviar um pedido, ele aparece aqui.'); return; }
        c.innerHTML = lista.map(function (o) {
          return '<div class="oracao-item" data-id="' + o.id + '"><p>' + UI.esc(o.pedido) + '</p>' +
            '<small>' + UI.esc(UI.tempoRelativo(o.criado_em)) + ' • ' + (o.privado ? '🔒 em sigilo' : '👥 no mural' + (o.anonimo ? ' (anônimo)' : '') + ' • 🙏 ' + (o.apoios || 0) + ' orando') +
            ' • <b style="color:' + (o.status === 'atendido' ? 'var(--ok)' : 'var(--aviso)') + '">' + (o.status === 'atendido' ? 'atendido' : 'orando') + '</b></small>' +
            (o.resposta ? '<div class="oracao-resposta">💬 ' + UI.esc(o.resposta) + '</div>' : '') +
            (o.testemunho ? '<div class="oracao-resposta ok">🌟 Deus respondeu: ' + UI.esc(o.testemunho) + '</div>' : '<button class="link-fino" data-test="' + o.id + '">🌟 Deus respondeu? Conte como</button>') +
            '</div>';
        }).join('');
        UI.$$('[data-test]', c).forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-test');
            UI.abrirFolha({ titulo: 'Deus respondeu! 🌟', sub: 'Conte em poucas palavras. Isso anima a fé de toda a igreja.', html: '<div class="campo"><textarea id="tTxt" style="min-height:110px" placeholder="Ex.: Fiz o exame e deu tudo certo. Glória a Deus!"></textarea></div><label class="checkline"><input type="checkbox" id="tPub" checked> Publicar também em Testemunhos (após aprovação)</label><button class="btn btn-primario btn-bloco" id="tOk">Enviar</button>',
              montar: function () {
                document.getElementById('tOk').onclick = function () {
                  var t = document.getElementById('tTxt').value.trim(); if (t.length < 5) { UI.toast('Escreva um pouco mais.'); return; }
                  var ps = [DB.Tabela.atualizar('ibnm_oracoes', { id: 'eq.' + id }, { testemunho: t, status: 'atendido' })];
                  if (document.getElementById('tPub').checked) ps.push(DB.Tabela.inserir('ibnm_testemunhos', { nome: meuNome(), titulo: 'Oração respondida', texto: t }));
                  Promise.all(ps).then(function () { UI.fecharFolha(); UI.toast('Glória a Deus! Testemunho registrado. 🌟'); desenharOracao(); }).catch(function (e) { UI.toast(e.message); });
                };
              } });
          };
        });
      }).catch(function () { c.innerHTML = '<div class="small">Não foi possível carregar seus pedidos agora.</div>'; });
      return;
    }
    /* mural */
    Promise.all([
      DB.Tabela.listar('ibnm_oracoes', { filtros: { privado: 'eq.false' }, ordem: 'criado_em.desc', limite: 60 }),
      DB.Tabela.listar('ibnm_oracao_apoios', { filtros: { user_id: 'eq.' + meuId() }, select: 'oracao_id' }).catch(function () { return []; })
    ]).then(function (r) {
      if (orAba !== 'mural' || !document.getElementById('orCorpo')) return;
      var lista = r[0], meus = {}; r[1].forEach(function (a) { meus[a.oracao_id] = true; });
      if (!lista.length) { c.innerHTML = vazio('🤝', 'O mural está vazio', 'Pedidos enviados sem sigilo aparecem aqui para a igreja orar junto.'); return; }
      c.innerHTML = '<p class="small mb10">Toque em <b>🙏 Estou orando</b> para avisar que você orou por este pedido.</p>' + lista.map(function (o) {
        var nome = o.anonimo ? 'Alguém da igreja' : (UI.primeiroNome(o.nome) || 'Alguém');
        return '<div class="oracao-item mural" data-id="' + o.id + '"><div class="mural-topo"><b>' + UI.esc(nome) + '</b><small>' + UI.esc(UI.tempoRelativo(o.criado_em)) + '</small></div><p>' + UI.esc(o.pedido) + '</p>' +
          (o.testemunho ? '<div class="oracao-resposta ok">🌟 Deus respondeu: ' + UI.esc(o.testemunho) + '</div>' : '') +
          '<button class="btn-orar' + (meus[o.id] ? ' on' : '') + '" data-apoio="' + o.id + '">🙏 <span>' + (meus[o.id] ? 'Estou orando' : 'Orar por isso') + '</span> · <i>' + (o.apoios || 0) + '</i></button></div>';
      }).join('');
      UI.$$('[data-apoio]', c).forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-apoio'), on = b.classList.contains('on'), n = b.querySelector('i');
          b.disabled = true;
          var p = on ? DB.Tabela.apagar('ibnm_oracao_apoios', { oracao_id: 'eq.' + id, user_id: 'eq.' + meuId() }) : DB.Tabela.inserir('ibnm_oracao_apoios', { oracao_id: id });
          p.then(function () {
            b.classList.toggle('on', !on); b.querySelector('span').textContent = on ? 'Orar por isso' : 'Estou orando';
            n.textContent = Math.max(0, Number(n.textContent) + (on ? -1 : 1)); if (!on) UI.vibrar();
          }).catch(function (e) { UI.toast(e.message); }).then(function () { b.disabled = false; });
        };
      });
    }).catch(function () { c.innerHTML = '<div class="small">Não foi possível carregar o mural agora.</div>'; });
  }

  /* ============================================================
     TESTEMUNHOS
     ============================================================ */
  function testemunhos() {
    var html = voltar() + titulo('🌟 Testemunhos') +
      '<p class="small mb10">Histórias do que Deus tem feito na vida da nossa igreja.</p>' +
      (Auth.logado() ? '<button class="btn btn-primario btn-bloco mb10" id="tNovo">✍️ Contar meu testemunho</button>' : pedirLogin('Entre para contar o seu testemunho')) +
      '<div id="tLista">' + UI.esqueleto(3, 110) + '</div>';
    return {
      html: html,
      montar: function () {
        var lista = document.getElementById('tLista');
        var desenhar = function () {
          DB.Tabela.listar('ibnm_testemunhos', { ordem: 'criado_em.desc', limite: 60 }).then(function (r) {
            Estado().testemunhos = r.filter(function (t) { return t.status === 'aprovado'; });
            if (!document.getElementById('tLista')) return;
            if (!r.length) { lista.innerHTML = vazio('🌟', 'Ainda não há testemunhos', 'Seja o primeiro a contar o que Deus fez!'); return; }
            lista.innerHTML = r.map(function (t) {
              var meu = t.user_id === meuId();
              return '<article class="card testemunho' + (t.status !== 'aprovado' ? ' pend' : '') + '">' +
                (t.imagem ? '<img src="' + UI.esc(t.imagem) + '" alt="" loading="lazy">' : '') +
                '<h3>' + UI.esc(t.titulo || 'Testemunho') + '</h3><div class="prosa">' + UI.rico(t.texto) + '</div>' +
                '<div class="testemunho-rodape"><span>— ' + UI.esc(t.anonimo ? 'Anônimo' : (t.nome || 'Membro')) + ' · ' + UI.esc(UI.tempoRelativo(t.criado_em)) + '</span>' +
                (t.status === 'pendente' ? '<span class="selo">⏳ aguardando aprovação</span>' : t.status === 'recusado' ? '<span class="selo">não publicado</span>' : '<button class="link-fino" data-comp="' + t.id + '">🔗 Compartilhar</button>') +
                (meu ? '<button class="link-fino" data-del="' + t.id + '">Apagar</button>' : '') + '</div></article>';
            }).join('');
            UI.$$('[data-comp]', lista).forEach(function (b) { b.onclick = function () { var t = r.filter(function (x) { return x.id === b.getAttribute('data-comp'); })[0]; UI.compartilhar({ titulo: t.titulo, texto: '🌟 ' + t.titulo + '\n\n' + t.texto + '\n\n— ' + (t.anonimo ? 'Anônimo' : t.nome) + ' · ' + (config().nome || 'IBNM'), url: location.origin + location.pathname + '#/testemunhos' }); }; });
            UI.$$('[data-del]', lista).forEach(function (b) { b.onclick = function () { UI.confirmar('Apagar testemunho?', 'Esta ação não pode ser desfeita.', 'Apagar', true).then(function (ok) { if (ok) DB.Tabela.apagar('ibnm_testemunhos', { id: 'eq.' + b.getAttribute('data-del') }).then(desenhar); }); }; });
          }).catch(function () { lista.innerHTML = Auth.logado() ? '<div class="small">Não foi possível carregar agora.</div>' : vazio('🔒', 'Entre para ler os testemunhos', 'Os testemunhos são compartilhados entre os membros.'); });
        };
        desenhar();
        var novo = document.getElementById('tNovo');
        if (novo) novo.onclick = function () {
          UI.abrirFolha({ titulo: 'Meu testemunho', sub: 'A liderança revisa antes de publicar.',
            html: '<div class="campo"><label>Título</label><input id="ntTit" placeholder="Ex.: Deus curou minha mãe"></div><div class="campo"><label>Conte o que aconteceu</label><textarea id="ntTxt" style="min-height:140px" placeholder="Com suas palavras…"></textarea></div><div class="campo"><label>Foto (opcional)</label><input type="file" id="ntImg" accept="image/*"></div><label class="checkline"><input type="checkbox" id="ntAnon"> Publicar sem o meu nome</label><button class="btn btn-primario btn-bloco" id="ntOk">Enviar para aprovação</button><div id="ntMsg"></div>',
            montar: function () {
              document.getElementById('ntOk').onclick = function () {
                var tit = document.getElementById('ntTit').value.trim(), txt = document.getElementById('ntTxt').value.trim();
                if (tit.length < 3 || txt.length < 10) { document.getElementById('ntMsg').innerHTML = '<div class="msg-erro">Preencha o título e conte com mais detalhes.</div>'; return; }
                var b = this; ocupado(b);
                var f = document.getElementById('ntImg').files[0];
                var caminho = 'testemunhos/' + meuId() + '/' + Date.now() + '.' + ((f && f.name.split('.').pop()) || 'jpg').toLowerCase();
                (f ? DB.Arquivos.enviar('igreja-publico', caminho, f).then(function () { return DB.Arquivos.urlPublica('igreja-publico', caminho); }) : Promise.resolve('')).then(function (url) {
                  return DB.Tabela.inserir('ibnm_testemunhos', { nome: meuNome(), titulo: tit, texto: txt, imagem: url || '', anonimo: document.getElementById('ntAnon').checked });
                }).then(function () { UI.fecharFolha(); UI.toast('Obrigado por compartilhar! Em breve será publicado. 🌟'); desenhar(); }).catch(function (e) { erroEm('ntMsg', e); livre(b); });
              };
            } });
        };
      }
    };
  }

  /* ============================================================
     GALERIA DE FOTOS
     ============================================================ */
  function galeria() {
    var partes = (location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/');
    var albumId = partes[1] || '';
    if (albumId) return album(albumId);
    var html = voltar() + titulo('📷 Galeria') + '<div id="gLista" class="albuns">' + UI.esqueleto(4, 150) + '</div>';
    return {
      html: html,
      montar: function () {
        DB.Tabela.listar('ibnm_albuns', { filtros: { publicado: 'eq.true' }, ordem: 'data.desc', limite: 60 }).then(function (r) {
          var el = document.getElementById('gLista'); if (!el) return;
          if (!r.length) { el.innerHTML = vazio('📷', 'Nenhum álbum ainda', 'As fotos dos cultos e eventos vão aparecer aqui.'); return; }
          el.innerHTML = r.map(function (a) {
            return '<button class="album" data-ir="#/galeria/' + a.id + '">' + (a.capa ? '<img src="' + UI.esc(a.capa) + '" alt="" loading="lazy">' : '<div class="album-sem">📷</div>') + '<div class="album-tx"><b>' + UI.esc(a.titulo) + '</b><small>' + (a.data ? UI.dataBR(a.data) : '') + '</small></div></button>';
          }).join('');
        }).catch(function () { var el = document.getElementById('gLista'); if (el) el.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
      }
    };
  }
  function album(id) {
    var html = voltar('#/galeria', 'Galeria') + '<div id="aTopo"></div><div id="aFotos" class="fotos">' + UI.esqueleto(6, 110) + '</div>';
    return {
      html: html,
      montar: function () {
        Promise.all([DB.Tabela.um('ibnm_albuns', { filtros: { id: 'eq.' + id } }), DB.Tabela.listar('ibnm_fotos', { filtros: { album_id: 'eq.' + id }, ordem: 'ordem.asc,criado_em.asc', limite: 300 })]).then(function (r) {
          var a = r[0], fotos = r[1], topo = document.getElementById('aTopo'), el = document.getElementById('aFotos');
          if (!el) return;
          if (!a) { el.innerHTML = vazio('📷', 'Álbum não encontrado', ''); return; }
          topo.innerHTML = titulo(UI.esc(a.titulo)) + (a.descricao ? '<p class="small mb10">' + UI.esc(a.descricao) + '</p>' : '');
          if (!fotos.length) { el.innerHTML = vazio('📷', 'Sem fotos neste álbum', ''); return; }
          el.innerHTML = fotos.map(function (f, i) { return '<button class="foto" data-i="' + i + '"><img src="' + UI.esc(f.url) + '" alt="' + UI.esc(f.legenda || '') + '" loading="lazy"></button>'; }).join('');
          UI.$$('.foto', el).forEach(function (b) { b.onclick = function () { verFoto(fotos, Number(b.getAttribute('data-i'))); }; });
        });
      }
    };
  }
  function verFoto(fotos, i) {
    var f = fotos[i];
    UI.abrirFolha({ caixa: true, html: '<div class="lightbox"><img src="' + UI.esc(f.url) + '" alt="">' + (f.legenda ? '<p>' + UI.esc(f.legenda) + '</p>' : '') +
      '<div class="lb-nav"><button class="btn btn-sec" id="lbAnt" ' + (i === 0 ? 'disabled' : '') + '>‹</button><span>' + (i + 1) + ' / ' + fotos.length + '</span><button class="btn btn-sec" id="lbProx" ' + (i >= fotos.length - 1 ? 'disabled' : '') + '>›</button></div>' +
      '<div class="folha-acoes"><a class="btn btn-fantasma" href="' + UI.esc(f.url) + '" download target="_blank" rel="noopener">⬇️ Baixar</a><button class="btn btn-sec" id="lbComp">🔗 Compartilhar</button></div></div>',
      montar: function () {
        document.getElementById('lbAnt').onclick = function () { verFoto(fotos, i - 1); };
        document.getElementById('lbProx').onclick = function () { verFoto(fotos, i + 1); };
        document.getElementById('lbComp').onclick = function () { UI.compartilhar({ titulo: f.legenda || 'Foto', texto: f.legenda || '', url: f.url }); };
      } });
  }

  /* ============================================================
     ENQUETES
     ============================================================ */
  function cartaoEnquete(e, meuVoto, resultado) {
    var ops = Array.isArray(e.opcoes) ? e.opcoes : [];
    var total = 0, cont = {};
    (resultado || []).forEach(function (r) { cont[r.opcao] = Number(r.votos); total += Number(r.votos); });
    var mostrar = meuVoto !== null && meuVoto !== undefined || !e.ativa;
    return '<div class="card enquete" data-enq="' + e.id + '"><div class="enq-topo"><b>📊 ' + UI.esc(e.pergunta) + '</b>' + (e.ativa ? (e.encerra_em ? '<small>até ' + UI.dataBR(e.encerra_em) + '</small>' : '') : '<small>encerrada</small>') + '</div>' +
      ops.map(function (o, i) {
        var n = cont[i] || 0, pct = total ? Math.round(n * 100 / total) : 0;
        if (mostrar) return '<div class="enq-res' + (meuVoto === i ? ' meu' : '') + '"><div class="enq-barra" style="width:' + pct + '%"></div><span>' + UI.esc(o) + (meuVoto === i ? ' ✓' : '') + '</span><b>' + pct + '%</b></div>';
        return '<button class="btn btn-sec btn-bloco enq-op" data-op="' + i + '">' + UI.esc(o) + '</button>';
      }).join('') +
      '<small class="small">' + total + ' voto' + (total === 1 ? '' : 's') + (mostrar && e.ativa ? ' · <button class="link-fino" data-trocar="1">trocar meu voto</button>' : '') + '</small></div>';
  }
  function montarEnquete(card, e, aoVotar) {
    if (!card) return;
    UI.$$('.enq-op', card).forEach(function (b) {
      b.onclick = function () {
        if (!Auth.logado()) { UI.toast('Entre para votar.'); window.App.ir('#/entrar'); return; }
        b.disabled = true;
        DB.Tabela.inserir('ibnm_enquete_votos', { enquete_id: e.id, opcao: Number(b.getAttribute('data-op')) }, { upsert: true, conflito: 'enquete_id,user_id' }).then(function () { UI.vibrar(); aoVotar(); }).catch(function (er) { UI.toast(er.message); b.disabled = false; });
      };
    });
    var tr = card.querySelector('[data-trocar]');
    if (tr) tr.onclick = function () { DB.Tabela.apagar('ibnm_enquete_votos', { enquete_id: 'eq.' + e.id, user_id: 'eq.' + meuId() }).then(aoVotar); };
  }
  function dadosEnquete(e) {
    return Promise.all([
      DB.rpc('ibnm_enquete_resultado', { p_enquete: e.id }).catch(function () { return []; }),
      Auth.logado() ? DB.Tabela.um('ibnm_enquete_votos', { filtros: { enquete_id: 'eq.' + e.id, user_id: 'eq.' + meuId() } }).catch(function () { return null; }) : Promise.resolve(null)
    ]).then(function (r) { return { resultado: r[0], meu: r[1] ? r[1].opcao : null }; });
  }
  function enquetes() {
    var html = voltar() + titulo('📊 Enquetes') + '<div id="eLista">' + UI.esqueleto(2, 160) + '</div>';
    return {
      html: html,
      montar: function () {
        var el = document.getElementById('eLista');
        var desenhar = function () {
          DB.Tabela.listar('ibnm_enquetes', { ordem: 'criado_em.desc', limite: 30 }).then(function (lista) {
            if (!document.getElementById('eLista')) return;
            if (!lista.length) { el.innerHTML = vazio('📊', 'Nenhuma enquete no momento', 'Quando a igreja quiser a sua opinião, aparece aqui.'); return; }
            el.innerHTML = '';
            lista.forEach(function (e) {
              var box = document.createElement('div'); box.innerHTML = UI.esqueleto(1, 120); el.appendChild(box);
              dadosEnquete(e).then(function (d) { box.innerHTML = cartaoEnquete(e, d.meu, d.resultado); montarEnquete(box.firstChild, e, desenhar); });
            });
          }).catch(function () { el.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
        };
        desenhar();
      }
    };
  }
  /* enquete ativa para o início */
  function preencherEnqueteInicio() {
    var alvo = document.getElementById('enqInicio');
    if (!alvo) return;
    DB.Tabela.listar('ibnm_enquetes', { filtros: { ativa: 'eq.true' }, ordem: 'criado_em.desc', limite: 1 }).then(function (l) {
      var e = l[0]; if (!e || !document.getElementById('enqInicio')) { if (alvo) alvo.remove(); return; }
      var desenhar = function () { dadosEnquete(e).then(function (d) { if (!document.getElementById('enqInicio')) return; alvo.innerHTML = cartaoEnquete(e, d.meu, d.resultado); montarEnquete(alvo.firstChild, e, desenhar); }); };
      desenhar();
    }).catch(function () { alvo.remove(); });
  }

  /* ============================================================
     GRUPOS E MINISTÉRIOS
     ============================================================ */
  function grupos() {
    var partes = (location.hash || '').replace(/^#\/?/, '').split('/');
    var html = voltar() + titulo('🤝 Grupos e ministérios') + '<p class="small mb10">Encontre o seu lugar para servir e crescer junto.</p><div id="gpLista">' + UI.esqueleto(4, 90) + '</div>';
    return {
      html: html,
      montar: function () {
        var el = document.getElementById('gpLista');
        Promise.all([
          DB.Tabela.listar('ibnm_grupos', { filtros: { ativo: 'eq.true' }, ordem: 'ordem.asc,nome.asc', limite: 100 }),
          Auth.logado() ? DB.Tabela.listar('ibnm_grupo_membros', { filtros: { user_id: 'eq.' + meuId() } }).catch(function () { return []; }) : Promise.resolve([])
        ]).then(function (r) {
          var lista = r[0], meus = {}; r[1].forEach(function (m) { meus[m.grupo_id] = m; });
          Estado().grupos = lista;
          if (!document.getElementById('gpLista')) return;
          if (!lista.length) { el.innerHTML = vazio('🤝', 'Nenhum grupo cadastrado', 'Os ministérios e pequenos grupos vão aparecer aqui.'); return; }
          var tipos = [['ministerio', 'Ministérios'], ['grupo', 'Pequenos grupos e células']];
          el.innerHTML = tipos.map(function (t) {
            var itens = lista.filter(function (g) { return g.tipo === t[0]; });
            if (!itens.length) return '';
            return '<h3 class="sec-titulo mb10 mt14">' + t[1] + '</h3><div class="menu-lista">' + itens.map(function (g) {
              return '<button class="menu-item" data-grupo="' + g.id + '"><span class="ic">' + (g.icone || (g.tipo === 'grupo' ? '🏠' : '🤝')) + '</span><span class="tx"><b>' + UI.esc(g.nome) + (meus[g.id] ? ' <span class="badge-on">' + (meus[g.id].papel === 'lider' ? 'líder' : 'participo') + '</span>' : '') + '</b><small>' + UI.esc([g.lider_nome ? 'Líder: ' + g.lider_nome : '', g.dia_semana !== null && g.dia_semana !== undefined ? UI.DIAS[g.dia_semana] + (g.hora ? ' ' + UI.hora(g.hora) : '') : ''].filter(Boolean).join(' · ')) + '</small></span><span class="seta">›</span></button>';
            }).join('') + '</div>';
          }).join('');
          UI.$$('[data-grupo]', el).forEach(function (b) { b.onclick = function () { detalheGrupo(lista.filter(function (g) { return g.id === b.getAttribute('data-grupo'); })[0], meus[b.getAttribute('data-grupo')]); }; });
          if (partes[1]) { var g = lista.filter(function (x) { return x.id === partes[1]; })[0]; if (g) detalheGrupo(g, meus[g.id]); }
        }).catch(function () { el.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
      }
    };
  }
  function detalheGrupo(g, minha) {
    if (!g) return;
    var wpp = String(g.whatsapp || '').replace(/\D/g, '');
    var html = (g.imagem ? '<img src="' + UI.esc(g.imagem) + '" alt="" style="width:100%;border-radius:14px;margin-bottom:12px">' : '') +
      (g.descricao ? '<div class="prosa">' + UI.rico(g.descricao) + '</div>' : '') +
      (g.lider_nome ? '<div class="info-linha"><span class="ic">👤</span><div><b>Liderança</b>' + UI.esc(g.lider_nome) + '</div></div>' : '') +
      (g.dia_semana !== null && g.dia_semana !== undefined ? '<div class="info-linha"><span class="ic">🗓️</span><div><b>Encontros</b>' + UI.esc(UI.DIAS[g.dia_semana] + (g.hora ? ' às ' + UI.hora(g.hora) : '')) + '</div></div>' : '') +
      (g.local ? '<div class="info-linha"><span class="ic">📍</span><div><b>Local</b>' + UI.esc(g.local) + '</div></div>' : '') +
      '<div id="gpMembros" class="small mt10"></div>' +
      '<div class="folha-acoes" style="flex-wrap:wrap">' +
      (wpp ? '<a class="btn btn-ok" href="https://wa.me/55' + wpp.replace(/^55/, '') + '?text=' + encodeURIComponent('Olá! Vi o grupo "' + g.nome + '" no app da igreja e quero participar.') + '" target="_blank" rel="noopener">💬 WhatsApp do grupo</a>' : '') +
      (Auth.logado() ? (minha ? '<button class="btn btn-sec" id="gpSair">Sair do grupo</button>' : '<button class="btn btn-primario" id="gpEntrar">✋ Quero participar</button>') : '<button class="btn btn-primario" data-ir="#/entrar">Entrar para participar</button>') +
      '<button class="btn btn-fantasma" data-ir="#/escalas">📋 Escalas</button></div>';
    UI.abrirFolha({ titulo: g.nome, sub: g.tipo === 'grupo' ? 'Pequeno grupo' : 'Ministério', html: html,
      montar: function () {
        if (Auth.logado()) DB.Tabela.listar('ibnm_grupo_membros', { filtros: { grupo_id: 'eq.' + g.id }, select: 'nome,papel', limite: 200 }).then(function (m) {
          var el = document.getElementById('gpMembros'); if (!el) return;
          el.innerHTML = m.length ? '<b>' + m.length + ' participante' + (m.length > 1 ? 's' : '') + ':</b> ' + UI.esc(m.map(function (x) { return UI.primeiroNome(x.nome) + (x.papel === 'lider' ? ' (líder)' : ''); }).join(', ')) : '';
        }).catch(function () {});
        var en = document.getElementById('gpEntrar');
        if (en) en.onclick = function () { ocupado(en, 'Entrando…'); DB.Tabela.inserir('ibnm_grupo_membros', { grupo_id: g.id, nome: meuNome() }).then(function () { UI.fecharFolha(); UI.toast('Você agora participa de ' + g.nome + '! 🎉'); window.App.render(); }).catch(function (e) { UI.toast(e.message); livre(en); }); };
        var sa = document.getElementById('gpSair');
        if (sa) sa.onclick = function () { DB.Tabela.apagar('ibnm_grupo_membros', { grupo_id: 'eq.' + g.id, user_id: 'eq.' + meuId() }).then(function () { UI.fecharFolha(); UI.toast('Você saiu do grupo.'); window.App.render(); }); };
      } });
  }

  /* ============================================================
     FALE COM O PASTOR
     ============================================================ */
  function pastor() {
    var c = config(), p = c.pastoral || {};
    var wpp = String(p.whatsapp || c.whatsapp || '').replace(/\D/g, '');
    var html = voltar() +
      '<div class="card hero-oracao"><div style="font-size:1.6rem">💙</div><h2 style="margin:6px 0 4px;font-size:1.18rem">Fale com o pastor</h2><p style="margin:0;font-size:.86rem;opacity:.9">' + UI.esc(p.texto || 'Precisa de uma conversa, oração ou aconselhamento? Estamos aqui.') + '</p></div>' +
      (wpp ? '<a class="btn btn-ok btn-bloco mt14" href="https://wa.me/55' + wpp.replace(/^55/, '') + '?text=' + encodeURIComponent('Olá, pastor. Gostaria de conversar.') + '" target="_blank" rel="noopener">💬 Conversar pelo WhatsApp</a>' : '') +
      '<div class="card mt14"><b>Ou envie uma mensagem em sigilo pelo app</b><p class="small mt6">Só o pastor e a equipe pastoral veem. Pode ser um pedido de visita, aconselhamento ou oração.</p>' +
      (Auth.logado() ? '<div class="campo mt10"><select id="fpTipo"><option value="Conversa">Quero conversar</option><option value="Visita">Pedido de visita</option><option value="Aconselhamento">Aconselhamento</option><option value="Oração">Oração</option><option value="Outro">Outro</option></select></div><div class="campo"><textarea id="fpTxt" style="min-height:120px" placeholder="Escreva aqui…"></textarea></div><div class="campo"><label>Melhor horário/telefone para contato (opcional)</label><input id="fpCont" placeholder="Ex.: à tarde, (85) 9…"></div><button class="btn btn-primario btn-bloco" id="fpOk">Enviar em sigilo</button><div id="fpMsg"></div>' : '<button class="btn btn-primario btn-bloco mt10" data-ir="#/entrar">Entrar para enviar</button>') + '</div>';
    return {
      html: html,
      montar: function () {
        var b = document.getElementById('fpOk');
        if (b) b.onclick = function () {
          var txt = document.getElementById('fpTxt').value.trim();
          if (txt.length < 5) { erroEm('fpMsg', { message: 'Escreva um pouco mais.' }); return; }
          ocupado(b);
          var cont = document.getElementById('fpCont').value.trim();
          DB.Tabela.inserir('ibnm_oracoes', { nome: meuNome(), pedido: '[' + document.getElementById('fpTipo').value + ' pastoral] ' + txt + (cont ? '\nContato: ' + cont : ''), privado: true }).then(function () {
            document.getElementById('fpMsg').innerHTML = '<div class="msg-ok">Mensagem enviada. O pastor vai receber com carinho. 💙</div>'; document.getElementById('fpTxt').value = ''; livre(b);
          }).catch(function (e) { erroEm('fpMsg', e); livre(b); });
        };
      }
    };
  }

  /* ============================================================
     TRANSMISSÃO AO VIVO
     ============================================================ */
  function youtubeEmbed(url) {
    var m = String(url || '').match(/(?:youtu\.be\/|v=|\/live\/|embed\/)([\w-]{6,})/);
    if (m) return 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1';
    var ch = String(url || '').match(/youtube\.com\/(?:channel\/|@)([\w-]+)/);
    if (ch && String(url).indexOf('/channel/') >= 0) return 'https://www.youtube.com/embed/live_stream?channel=' + ch[1] + '&autoplay=1';
    return '';
  }
  function aovivo() {
    var c = config(), t = c.transmissao || {}, links = c.links || {};
    var url = t.url || links.youtube || '';
    var emb = youtubeEmbed(url);
    var html = voltar() + titulo('🔴 ' + UI.esc(t.titulo || 'Culto ao vivo')) +
      (t.ativa ? '<div class="ao-vivo-selo">● AO VIVO AGORA</div>' : (t.horario ? '<p class="small mb10">Próxima transmissão: <b>' + UI.esc(t.horario) + '</b></p>' : '')) +
      (emb && (t.ativa || /embed\/[\w-]{6,}/.test(emb)) ? '<div class="video"><iframe src="' + UI.esc(emb) + '" title="Transmissão" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>' : '') +
      (url ? '<a class="btn btn-primario btn-bloco mt14" href="' + UI.esc(url) + '" target="_blank" rel="noopener">▶️ Abrir no YouTube</a>' : '<div class="vazio"><span class="em">📺</span><b>Sem transmissão cadastrada</b>Quando a igreja transmitir, o link aparece aqui.</div>') +
      (c.radio && c.radio.ativa ? '<button class="btn btn-sec btn-bloco mt10" data-ir="#/radio">📻 Ouvir a rádio</button>' : '') +
      '<div class="card mt14"><b>Está acompanhando de casa?</b><p class="small mt6">Marque presença e participe da oferta pelo app.</p><div class="linha" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sec" data-ir="#/checkin">✅ Marcar presença</button><button class="btn btn-dourado" data-ir="#/oferta">💚 Ofertar</button></div></div>';
    return { html: html };
  }

  /* ============================================================
     INSCRIÇÕES EM EVENTOS + CHECK-IN
     ============================================================ */
  function blocoInscricao(ev) {
    if (!ev || !ev.inscricao) return '';
    return '<div class="card insc" id="inscBox" data-ev="' + ev.id + '"><b>📝 Inscrições abertas</b>' +
      (ev.valor > 0 ? '<p class="small">Valor: <b>' + UI.money(ev.valor) + '</b> (pagamento via PIX na tela Ofertar)</p>' : '') +
      (ev.inscricao_ate ? '<p class="small">Até ' + UI.dataBR(ev.inscricao_ate) + '</p>' : '') +
      '<div id="inscVagas" class="small"></div><div id="inscAcao" class="mt10">' + (Auth.logado() ? '' : '<button class="btn btn-primario btn-bloco" data-ir="#/entrar">Entrar para se inscrever</button>') + '</div></div>';
  }
  function montarInscricao(ev) {
    var box = document.getElementById('inscBox');
    if (!box || !ev) return;
    var vagasEl = document.getElementById('inscVagas'), acao = document.getElementById('inscAcao');
    var encerrou = ev.inscricao_ate && ev.inscricao_ate < UI.hojeISO();
    var atualizar = function () {
      Promise.all([
        DB.rpc('ibnm_inscritos', { p_evento: ev.id }).catch(function () { return 0; }),
        Auth.logado() ? DB.Tabela.um('ibnm_inscricoes', { filtros: { evento_id: 'eq.' + ev.id, user_id: 'eq.' + meuId() } }).catch(function () { return null; }) : Promise.resolve(null)
      ]).then(function (r) {
        var n = Number(r[0]) || 0, minha = r[1];
        if (!document.getElementById('inscBox')) return;
        var restam = ev.vagas ? Math.max(0, ev.vagas - n) : null;
        vagasEl.innerHTML = (ev.vagas ? '<b>' + restam + '</b> de ' + ev.vagas + ' vagas restantes' : n + ' inscrito' + (n === 1 ? '' : 's')) + (ev.vagas ? UI.progresso(Math.round(n * 100 / ev.vagas)) : '');
        if (!Auth.logado()) return;
        if (minha && minha.status !== 'cancelado') {
          acao.innerHTML = '<div class="msg-ok">✅ Você está inscrito' + (minha.qtd > 1 ? ' (' + minha.qtd + ' pessoas)' : '') + (minha.status === 'pago' ? ' · pago' : '') + '.</div><button class="link-fino mt6" id="inscCancelar">Cancelar inscrição</button>';
          document.getElementById('inscCancelar').onclick = function () { UI.confirmar('Cancelar inscrição?', 'Você pode se inscrever de novo se houver vagas.', 'Cancelar inscrição', true).then(function (ok) { if (ok) DB.Tabela.atualizar('ibnm_inscricoes', { id: 'eq.' + minha.id }, { status: 'cancelado' }).then(atualizar); }); };
        } else if (encerrou) acao.innerHTML = '<div class="msg-erro">Inscrições encerradas.</div>';
        else if (restam === 0) acao.innerHTML = '<div class="msg-erro">Vagas esgotadas.</div>';
        else {
          acao.innerHTML = '<div class="linha" style="gap:8px;align-items:center"><label class="small">Pessoas</label><select id="inscQtd" style="width:80px">' + [1, 2, 3, 4, 5].map(function (q) { return '<option>' + q + '</option>'; }).join('') + '</select><button class="btn btn-primario" style="flex:1" id="inscOk">Confirmar inscrição</button></div><div id="inscMsg"></div>';
          document.getElementById('inscOk').onclick = function () {
            var b = this; ocupado(b, 'Inscrevendo…');
            DB.Tabela.inserir('ibnm_inscricoes', { evento_id: ev.id, nome: meuNome(), telefone: (Auth.perfil && Auth.perfil.telefone) || '', qtd: Number(document.getElementById('inscQtd').value), status: 'confirmado' }, { upsert: true, conflito: 'evento_id,user_id' })
              .then(function () { UI.toast('Inscrição confirmada! 🎉'); UI.vibrar(); atualizar(); }).catch(function (e) { erroEm('inscMsg', e); livre(b); });
          };
        }
      });
    };
    atualizar();
  }
  function inscricoes() {
    if (!Auth.logado()) return { html: voltar() + pedirLogin('Entre para ver suas inscrições') };
    var html = voltar('#/mais', 'Voltar') + titulo('📝 Minhas inscrições') + '<div id="miLista">' + UI.esqueleto(3, 80) + '</div>';
    return {
      html: html,
      montar: function () {
        DB.Tabela.listar('ibnm_inscricoes', { filtros: { user_id: 'eq.' + meuId() }, ordem: 'criado_em.desc', limite: 50 }).then(function (l) {
          var el = document.getElementById('miLista'); if (!el) return;
          if (!l.length) { el.innerHTML = vazio('📝', 'Nenhuma inscrição', 'Eventos com inscrição aparecem na Agenda com o botão de inscrever.'); return; }
          var evs = {}; (Estado().eventos || []).forEach(function (e) { evs[e.id] = e; });
          el.innerHTML = l.map(function (i) {
            var ev = evs[i.evento_id] || {};
            return '<div class="card" style="margin-bottom:10px"><b>' + UI.esc(ev.titulo || 'Evento') + '</b><div class="small">' + (ev.data ? UI.dataLonga(ev.data) : '') + (ev.hora ? ' às ' + UI.hora(ev.hora) : '') + '</div><div class="small">' + (i.qtd > 1 ? i.qtd + ' pessoas · ' : '') + '<b style="color:' + (i.status === 'cancelado' ? 'var(--vermelho)' : 'var(--ok)') + '">' + (i.status === 'cancelado' ? 'cancelada' : i.status === 'pago' ? 'paga' : 'confirmada') + '</b></div></div>';
          }).join('');
        });
      }
    };
  }
  function checkin() {
    var partes = (location.hash || '').replace(/^#\/?/, '').split('/');
    var cod = (partes[1] || '').toUpperCase();
    if (!Auth.logado()) return { html: voltar() + pedirLogin('Entre para marcar presença', 'A presença fica registrada no seu nome.') };
    var html = voltar() + '<div class="card hero" style="text-align:center"><div style="font-size:2.4rem">✅</div><h2>Marcar presença</h2><p>Digite o código mostrado no telão ou leia o QR Code do culto.</p>' +
      '<div class="campo mt14"><input id="ckCod" placeholder="CÓDIGO" value="' + UI.esc(cod) + '" style="text-transform:uppercase;text-align:center;font-size:1.4rem;letter-spacing:.2em;font-weight:800"></div>' +
      '<button class="btn btn-primario btn-bloco" id="ckOk">Confirmar presença</button><div id="ckMsg" class="mt10"></div></div>' +
      '<div class="card mt14"><b>Minhas presenças</b><div id="ckLista" class="mt6 small">' + UI.esqueleto(2, 30) + '</div></div>';
    return {
      html: html,
      montar: function () {
        var listar = function () {
          DB.Tabela.listar('ibnm_presencas', { filtros: { user_id: 'eq.' + meuId() }, ordem: 'criado_em.desc', limite: 20, select: 'codigo,criado_em' }).then(function (l) {
            var el = document.getElementById('ckLista'); if (!el) return;
            el.innerHTML = l.length ? l.map(function (p) { return '<div>✅ ' + UI.esc(p.codigo) + ' · ' + UI.dataBR(p.criado_em) + '</div>'; }).join('') : 'Nenhuma presença registrada ainda.';
          }).catch(function () {});
        };
        listar();
        var fazer = function () {
          var c = document.getElementById('ckCod').value.trim().toUpperCase();
          if (!c) return;
          var b = document.getElementById('ckOk'); ocupado(b, 'Confirmando…');
          DB.rpc('ibnm_fazer_checkin', { p_codigo: c }).then(function (r) {
            livre(b);
            if (r && r.ok) { document.getElementById('ckMsg').innerHTML = '<div class="msg-ok">🎉 Presença confirmada' + (r.titulo ? ' em <b>' + UI.esc(r.titulo) + '</b>' : '') + '!</div>'; UI.vibrar(); listar(); }
            else document.getElementById('ckMsg').innerHTML = '<div class="msg-erro">' + UI.esc((r && r.erro) || 'Código inválido.') + '</div>';
          }).catch(function (e) { livre(b); erroEm('ckMsg', e); });
        };
        document.getElementById('ckOk').onclick = fazer;
        if (cod) fazer();
      }
    };
  }

  /* ============================================================
     SOU VISITANTE (#/visitante) — público, sem conta
     ============================================================ */
  function visitante() {
    var c = config();
    var html = voltar('#/igreja', 'Nossa igreja') +
      '<div class="card hero" style="text-align:center"><div style="font-size:2.4rem">👋</div><h2>Seja bem-vindo(a)!</h2><p>Que alegria ter você conosco. Deixe seu contato e a gente te manda uma mensagem de boas-vindas.</p></div>' +
      '<div class="card mt14"><div class="campo"><label>Seu nome</label><input id="vsNome" value="' + UI.esc(meuNome()) + '"></div>' +
      '<div class="campo"><label>WhatsApp</label><input id="vsTel" type="tel" inputmode="tel" placeholder="(85) 99999-9999" value="' + UI.esc((Auth.perfil && Auth.perfil.telefone) || '') + '"></div>' +
      '<div class="campo"><label>Como conheceu a igreja?</label><select id="vsComo"><option>Convite de um amigo/familiar</option><option>Redes sociais</option><option>Passando em frente</option><option>Rádio</option><option>Internet</option><option>Outro</option></select></div>' +
      '<div class="campo"><label>Quer deixar um recado ou pedido de oração? (opcional)</label><textarea id="vsObs" style="min-height:80px"></textarea></div>' +
      '<button class="btn btn-primario btn-bloco" id="vsOk">Enviar</button><div id="vsMsg"></div></div>' +
      (c.horarios && c.horarios.length ? '<div class="card mt14"><b>Nossos horários</b>' + c.horarios.map(function (h) { return '<div class="horario"><b>' + UI.esc(h.dia) + ' — ' + UI.esc(h.titulo) + '</b><span>' + UI.esc(h.hora) + '</span></div>'; }).join('') + '</div>' : '');
    return {
      html: html,
      montar: function () {
        document.getElementById('vsOk').onclick = function () {
          var nome = document.getElementById('vsNome').value.trim(), tel = document.getElementById('vsTel').value.trim();
          if (nome.length < 2) { erroEm('vsMsg', { message: 'Diga seu nome, por favor.' }); return; }
          var b = this; ocupado(b);
          DB.Tabela.inserir('ibnm_pessoas', { nome: nome, telefone: tel, situacao: 'visitante', como_conheceu: document.getElementById('vsComo').value, observacao: document.getElementById('vsObs').value.trim(), primeira_visita: UI.hojeISO(), user_id: meuId() }).then(function () {
            document.getElementById('vsMsg').innerHTML = '<div class="msg-ok">Recebemos! Seja muito bem-vindo(a) à família. 💙</div>'; UI.vibrar(); b.textContent = 'Enviado ✓';
          }).catch(function (e) { erroEm('vsMsg', e); livre(b); });
        };
      }
    };
  }

  /* ============================================================
     CARTÕES PARA O INÍCIO
     ============================================================ */
  function cartoesInicio() {
    var c = config(), t = c.transmissao || {}, html = '';
    if (t.ativa) html += '<button class="card aovivo-card" data-ir="#/aovivo"><span class="ao-vivo-selo">● AO VIVO</span><b>' + UI.esc(t.titulo || 'Culto ao vivo') + '</b><small>Toque para assistir</small></button>';
    html += '<div id="enqInicio"></div>';
    return html;
  }
  function aposRenderInicio() { preencherEnqueteInicio(); }

  /* registro das telas */
  window.IBNM.Rotas = window.IBNM.Rotas || {};
  window.IBNM.Rotas.testemunhos = { tela: testemunhos, menu: 'mais' };
  window.IBNM.Rotas.galeria = { tela: galeria, menu: 'mais' };
  window.IBNM.Rotas.enquetes = { tela: enquetes, menu: 'mais' };
  window.IBNM.Rotas.grupos = { tela: grupos, menu: 'mais' };
  window.IBNM.Rotas.pastor = { tela: pastor, menu: 'mais' };
  window.IBNM.Rotas.aovivo = { tela: aovivo, menu: 'inicio' };
  window.IBNM.Rotas.inscricoes = { tela: inscricoes, menu: 'mais', login: 'Minhas inscrições' };
  window.IBNM.Rotas.checkin = { tela: checkin, menu: 'agenda', login: 'Marcar presença' };
  window.IBNM.Rotas.visitante = { tela: visitante, menu: 'inicio' };

  window.IBNM.Comunidade = { oracao: oracao, testemunhos: testemunhos, galeria: galeria, enquetes: enquetes, grupos: grupos, pastor: pastor, aovivo: aovivo, checkin: checkin, blocoInscricao: blocoInscricao, montarInscricao: montarInscricao, cartoesInicio: cartoesInicio, aposRenderInicio: aposRenderInicio, youtubeEmbed: youtubeEmbed };
})();

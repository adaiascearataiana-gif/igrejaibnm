/* ============================================================
   FINANCEIRO E SECRETARIA (lado do membro) — histórico de ofertas,
   campanhas, transparência e carteirinha digital.
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;
  function Views() { return window.IBNM.Views; }
  function Estado() { return Views().Estado; }
  function config() { return Views().config(); }
  function vazio(e, t, s) { return Views().vazio(e, t, s); }
  function meuId() { var u = Auth.usuario(); return u ? u.id : null; }
  function voltar(ir, rot) { return '<div class="detalhe-topo"><button class="voltar" data-ir="' + (ir || '#/inicio') + '">← ' + (rot || 'Início') + '</button></div>'; }
  function titulo(t) { return '<h2 style="font-size:1.2rem;margin:0 0 12px">' + t + '</h2>'; }
  function pedirLogin(t) { return voltar() + '<div class="card mt14 txt-c"><b>' + UI.esc(t) + '</b><button class="btn btn-primario btn-bloco mt10" data-ir="#/entrar">Entrar ou criar conta</button></div>'; }

  /* ============================================================
     MINHAS OFERTAS (#/minhasofertas): histórico, totais e comprovante anual
     ============================================================ */
  var anoSel = null;
  function minhasOfertas() {
    if (!Auth.logado()) return { html: pedirLogin('Entre para ver o histórico das suas ofertas') };
    var html = voltar('#/oferta', 'Ofertar') + titulo('🧾 Minhas ofertas') + '<div id="moCorpo">' + UI.esqueleto(3, 90) + '</div>';
    return {
      html: html,
      montar: function () {
        DB.Tabela.listar('ibnm_ofertas', { filtros: { user_id: 'eq.' + meuId() }, ordem: 'criado_em.desc', limite: 500 }).then(function (lista) {
          var c = document.getElementById('moCorpo'); if (!c) return;
          if (!lista.length) { c.innerHTML = vazio('🧾', 'Nenhuma oferta registrada', 'Quando você registrar uma oferta na tela Ofertar, ela aparece aqui.'); return; }
          var anos = {}; lista.forEach(function (o) { var a = String(o.criado_em).slice(0, 4); anos[a] = anos[a] || []; anos[a].push(o); });
          var listaAnos = Object.keys(anos).sort().reverse();
          if (!anoSel || !anos[anoSel]) anoSel = listaAnos[0];
          var desenhar = function () {
            var doAno = anos[anoSel], total = 0, conf = 0, porTipo = {}, porMes = {};
            doAno.forEach(function (o) { var v = Number(o.valor) || 0; total += v; if (o.status === 'confirmado') conf += v; porTipo[o.tipo] = (porTipo[o.tipo] || 0) + v; var m = Number(String(o.criado_em).slice(5, 7)) - 1; porMes[m] = (porMes[m] || 0) + v; });
            var maxMes = Math.max.apply(null, Object.keys(porMes).map(function (k) { return porMes[k]; }).concat([1]));
            c.innerHTML = '<div class="abas">' + listaAnos.map(function (a) { return '<button class="aba' + (a === anoSel ? ' on' : '') + '" data-ano="' + a + '">' + a + '</button>'; }).join('') + '</div>' +
              '<div class="grid2"><div class="card kpi"><small>Total em ' + anoSel + '</small><b>' + UI.money(total) + '</b></div><div class="card kpi"><small>Confirmado pela igreja</small><b style="color:var(--ok)">' + UI.money(conf) + '</b></div></div>' +
              '<div class="card mt14"><b>Por mês</b><div class="barras">' + UI.MESES.map(function (m, i) { var v = porMes[i] || 0; return '<div class="barra" title="' + m + ': ' + UI.money(v) + '"><i style="height:' + (v ? Math.max(6, Math.round(v * 100 / maxMes)) : 2) + '%"></i><small>' + m.slice(0, 3) + '</small></div>'; }).join('') + '</div></div>' +
              '<div class="card mt14"><b>Por tipo</b>' + Object.keys(porTipo).map(function (t) { return '<div class="linha-tipo"><span>' + UI.esc(t) + '</span><b>' + UI.money(porTipo[t]) + '</b></div>'; }).join('') + '</div>' +
              '<button class="btn btn-sec btn-bloco mt14" id="moDecl">📄 Gerar declaração anual (' + anoSel + ')</button>' +
              '<h3 class="sec-titulo mb10 mt20">Lançamentos</h3><div class="lista-minha">' + doAno.map(function (o) {
                return '<div class="item"><div><b>' + UI.esc(o.tipo) + '</b><div class="small">' + UI.dataBR(o.criado_em) + (o.comprovante_url ? ' • 📎 comprovante' : '') + (o.observacao ? ' • ' + UI.esc(o.observacao) : '') + '</div></div><div style="text-align:right"><b>' + UI.money(o.valor) + '</b><br><span class="status-pill ' + o.status + '">' + (o.status === 'confirmado' ? 'confirmado' : 'aguardando') + '</span></div></div>';
              }).join('') + '</div>';
            UI.$$('[data-ano]', c).forEach(function (b) { b.onclick = function () { anoSel = b.getAttribute('data-ano'); desenhar(); }; });
            document.getElementById('moDecl').onclick = function () { declaracao(anoSel, doAno, total, conf); };
          };
          desenhar();
        }).catch(function () { var c = document.getElementById('moCorpo'); if (c) c.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
      }
    };
  }
  function declaracao(ano, lista, total, conf) {
    var c = config(), p = Auth.perfil || {};
    var html = '<div class="docimp"><h2>' + UI.esc(c.nome || CFG.NOME) + '</h2>' + (c.cnpj ? '<p>CNPJ ' + UI.esc(c.cnpj) + '</p>' : '') + (Views().enderecoCompleto() ? '<p>' + UI.esc(Views().enderecoCompleto()) + '</p>' : '') +
      '<h3>Declaração de contribuições — ' + ano + '</h3>' +
      '<p>Declaramos, para os devidos fins, que <b>' + UI.esc(p.nome || '') + '</b>' + (p.matricula ? ' (matrícula ' + p.matricula + ')' : '') + ' registrou neste aplicativo, no ano de ' + ano + ', contribuições no valor total de <b>' + UI.money(total) + '</b>, das quais <b>' + UI.money(conf) + '</b> foram confirmadas pela tesouraria.</p>' +
      '<table><tr><th>Data</th><th>Tipo</th><th>Valor</th><th>Situação</th></tr>' + lista.slice().reverse().map(function (o) { return '<tr><td>' + UI.dataBR(o.criado_em) + '</td><td>' + UI.esc(o.tipo) + '</td><td>' + UI.money(o.valor) + '</td><td>' + (o.status === 'confirmado' ? 'confirmada' : 'aguardando') + '</td></tr>'; }).join('') + '</table>' +
      '<p class="small">Documento gerado pelo app em ' + UI.dataLonga(UI.hojeISO()) + '. Valores "aguardando" dependem de confirmação da tesouraria.</p></div>';
    imprimir('Declaração ' + ano, html);
  }
  function imprimir(tituloDoc, html) {
    var w = window.open('', '_blank');
    if (!w) { UI.toast('Permita janelas pop-up para gerar o documento.'); return; }
    w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + UI.esc(tituloDoc) + '</title><style>body{font-family:Georgia,serif;max-width:720px;margin:30px auto;padding:0 20px;color:#111;line-height:1.5}h2{margin:0;color:#016e8a}h3{margin:24px 0 10px}table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}th{background:#eef6f7}.small{font-size:.8rem;color:#555}.cart{border:2px solid #016e8a;border-radius:16px;padding:20px;max-width:380px;background:linear-gradient(135deg,#eef6f7,#fff)}.assin{margin-top:60px;display:flex;justify-content:space-between;gap:30px}.assin div{flex:1;border-top:1px solid #333;text-align:center;padding-top:6px;font-size:.85rem}@media print{button{display:none}}</style></head><body>' + html + '<p style="text-align:center;margin-top:30px"><button onclick="window.print()" style="padding:10px 18px;font-size:1rem">🖨️ Imprimir / Salvar PDF</button></p></body></html>');
    w.document.close();
  }

  /* ============================================================
     CAMPANHAS (#/campanhas)
     ============================================================ */
  function cartaoCampanha(cp, compacto) {
    var meta = Number(cp.meta) || 0, arr = Number(cp.arrecadado) || 0, pct = meta ? Math.min(100, Math.round(arr * 100 / meta)) : 0;
    var dias = cp.fim ? Math.ceil((UI.deISO(cp.fim) - new Date()) / 86400000) : null;
    return '<div class="card campanha" data-cp="' + cp.id + '">' + (cp.imagem && !compacto ? '<img src="' + UI.esc(cp.imagem) + '" alt="">' : '') +
      '<b>🎯 ' + UI.esc(cp.titulo) + '</b>' + (cp.descricao && !compacto ? '<div class="prosa small">' + UI.rico(cp.descricao) + '</div>' : '') +
      (meta ? '<div class="small mt6"><b>' + UI.money(arr) + '</b> de ' + UI.money(meta) + ' · ' + pct + '%</div>' + UI.progresso(pct, 'var(--dourado)') : '<div class="small mt6">Arrecadado: <b>' + UI.money(arr) + '</b></div>') +
      (dias !== null ? '<div class="small">' + (dias > 0 ? 'Faltam ' + dias + ' dia' + (dias > 1 ? 's' : '') : 'Encerrada') + '</div>' : '') +
      (cp.ativa ? '<button class="btn btn-dourado btn-bloco mt10" data-ofertar="' + cp.id + '">💚 Contribuir com esta campanha</button>' : '') + '</div>';
  }
  function montarCampanhas(raiz, lista) {
    UI.$$('[data-ofertar]', raiz).forEach(function (b) {
      b.onclick = function () {
        var cp = lista.filter(function (x) { return x.id === b.getAttribute('data-ofertar'); })[0];
        try { sessionStorage.setItem('ibnm.campanha', JSON.stringify({ id: cp.id, titulo: cp.titulo })); } catch (e) {}
        window.App.ir('#/oferta');
      };
    });
  }
  function campanhas() {
    var html = voltar() + titulo('🎯 Campanhas') + '<div id="cpLista">' + UI.esqueleto(2, 180) + '</div>';
    return {
      html: html,
      montar: function () {
        DB.Tabela.listar('ibnm_campanhas', { ordem: 'ativa.desc,criado_em.desc', limite: 30 }).then(function (lista) {
          var el = document.getElementById('cpLista'); if (!el) return;
          Estado().campanhas = lista;
          if (!lista.length) { el.innerHTML = vazio('🎯', 'Nenhuma campanha no momento', 'Campanhas especiais (missões, construção, ação social) aparecem aqui.'); return; }
          el.innerHTML = lista.map(function (cp) { return cartaoCampanha(cp); }).join('');
          montarCampanhas(el, lista);
        }).catch(function () { var el = document.getElementById('cpLista'); if (el) el.innerHTML = '<div class="small">Não foi possível carregar agora.</div>'; });
      }
    };
  }
  function campanhaEscolhida() { try { return JSON.parse(sessionStorage.getItem('ibnm.campanha') || 'null'); } catch (e) { return null; } }
  function limparCampanha() { try { sessionStorage.removeItem('ibnm.campanha'); } catch (e) {} }
  /* cartão compacto da campanha ativa para o início */
  function preencherCampanhaInicio() {
    var alvo = document.getElementById('cpInicio'); if (!alvo) return;
    DB.Tabela.listar('ibnm_campanhas', { filtros: { ativa: 'eq.true' }, ordem: 'criado_em.desc', limite: 1 }).then(function (l) {
      if (!document.getElementById('cpInicio')) return;
      if (!l.length) { alvo.remove(); return; }
      alvo.innerHTML = cartaoCampanha(l[0], true);
      montarCampanhas(alvo, l);
    }).catch(function () { alvo.remove(); });
  }

  /* ============================================================
     TRANSPARÊNCIA (#/transparencia)
     ============================================================ */
  function transparencia() {
    var html = voltar() + titulo('📊 Transparência') + '<p class="small mb10">Prestação de contas mensal da igreja, para a glória de Deus e a confiança de todos.</p><div id="trLista">' + UI.esqueleto(3, 80) + '</div>';
    return {
      html: html,
      montar: function () {
        DB.Tabela.listar('ibnm_transparencia', { filtros: { publicado: 'eq.true' }, ordem: 'mes.desc', limite: 24 }).then(function (lista) {
          var el = document.getElementById('trLista'); if (!el) return;
          if (!lista.length) { el.innerHTML = vazio('📊', 'Nenhum relatório publicado', 'A tesouraria publica aqui o resumo de entradas e saídas de cada mês.'); return; }
          el.innerHTML = lista.map(function (t) {
            var d = UI.deISO(t.mes), ent = Number(t.entradas) || 0, sai = Number(t.saidas) || 0, saldo = ent - sai;
            return '<div class="card transp"><div class="transp-topo"><b>' + UI.capitalizar(UI.MESES[d.getMonth()]) + ' de ' + d.getFullYear() + '</b><span class="' + (saldo >= 0 ? 'ok' : 'neg') + '">' + (saldo >= 0 ? '+' : '') + UI.money(saldo) + '</span></div>' +
              '<div class="grid2"><div><small>Entradas</small><b style="color:var(--ok)">' + UI.money(ent) + '</b></div><div><small>Saídas</small><b style="color:var(--vermelho)">' + UI.money(sai) + '</b></div></div>' +
              (t.descricao ? '<div class="prosa small mt6">' + UI.rico(t.descricao) + '</div>' : '') +
              (t.arquivo ? '<a class="btn btn-sec btn-bloco mt10" href="' + UI.esc(t.arquivo) + '" target="_blank" rel="noopener">📎 Ver relatório completo</a>' : '') + '</div>';
          }).join('');
        }).catch(function () { var el = document.getElementById('trLista'); if (el) el.innerHTML = '<div class="small">' + (Auth.logado() ? 'Não foi possível carregar agora.' : 'Entre para ver a prestação de contas.') + '</div>'; });
      }
    };
  }

  /* ============================================================
     CARTEIRINHA DIGITAL (#/carteirinha)
     ============================================================ */
  function carteirinha() {
    if (!Auth.logado()) return { html: pedirLogin('Entre para ver sua carteirinha de membro') };
    var p = Auth.perfil || {}, c = config();
    var cod = (c.sigla || CFG.SIGLA) + '-' + (p.matricula || '0000');
    var qr = window.IBNM.PIX && window.IBNM.PIX.qrSvg ? window.IBNM.PIX.qrSvg(CFG.URL_APP + '#/membro/' + (p.matricula || ''), { tamanho: 110 }) : '';
    var html = voltar('#/perfil', 'Perfil') + titulo('🪪 Carteirinha de membro') +
      '<div class="cartao-membro"><div class="cm-topo"><img src="' + CFG.PASTA_APP + 'icons/logo.png" alt="" onerror="this.style.display=\'none\'"><div><b>' + UI.esc(c.nome || CFG.NOME) + '</b><small>' + UI.esc(c.cidade ? c.cidade + (c.uf ? ' - ' + c.uf : '') : '') + '</small></div></div>' +
      '<div class="cm-corpo">' + (p.foto_url ? '<img class="cm-foto" src="' + UI.esc(p.foto_url) + '" alt="">' : '<div class="cm-foto cm-ini">' + UI.esc((p.nome || '?').charAt(0).toUpperCase()) + '</div>') +
      '<div class="cm-dados"><b>' + UI.esc(p.nome || '') + '</b><small>' + UI.esc(p.situacao === 'congregado' ? 'Congregado(a)' : p.situacao === 'novo_convertido' ? 'Novo convertido' : 'Membro') + (p.membro_desde ? ' desde ' + UI.dataBR(p.membro_desde) : '') + '</small>' + (p.ministerio ? '<small>' + UI.esc(p.ministerio) + '</small>' : '') + '<small>Matrícula <b>' + UI.esc(cod) + '</b></small></div></div>' +
      '<div class="cm-rodape"><div class="cm-qr">' + qr + '</div><small>Válida enquanto durar o vínculo com a igreja.<br>Apresente à secretaria quando solicitado.</small></div></div>' +
      '<div class="linha mt14" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sec" id="cmImp">🖨️ Imprimir / PDF</button><button class="btn btn-fantasma" data-ir="#/perfil">✏️ Atualizar meus dados</button></div>' +
      (!p.foto_url ? '<p class="small mt10">Dica: coloque uma foto no seu perfil para ela aparecer na carteirinha.</p>' : '');
    return {
      html: html,
      montar: function () {
        document.getElementById('cmImp').onclick = function () {
          var cart = document.querySelector('.cartao-membro');
          imprimir('Carteirinha', '<h2>' + UI.esc(c.nome || CFG.NOME) + '</h2><h3>Carteirinha de membro</h3><div class="cart"><p><b>' + UI.esc(p.nome || '') + '</b><br>' + (p.situacao === 'congregado' ? 'Congregado(a)' : 'Membro') + (p.membro_desde ? ' desde ' + UI.dataBR(p.membro_desde) : '') + '<br>Matrícula ' + UI.esc(cod) + (p.ministerio ? '<br>' + UI.esc(p.ministerio) : '') + '</p>' + (cart ? cart.querySelector('.cm-qr').innerHTML : '') + '</div><div class="assin"><div>Pastor</div><div>Secretaria</div></div>');
        };
      }
    };
  }

  window.IBNM.Rotas = window.IBNM.Rotas || {};
  window.IBNM.Rotas.minhasofertas = { tela: minhasOfertas, menu: 'oferta', login: 'Minhas ofertas' };
  window.IBNM.Rotas.campanhas = { tela: campanhas, menu: 'oferta' };
  window.IBNM.Rotas.transparencia = { tela: transparencia, menu: 'mais' };
  window.IBNM.Rotas.carteirinha = { tela: carteirinha, menu: 'mais', login: 'Carteirinha' };
  window.IBNM.Financeiro = { minhasOfertas: minhasOfertas, campanhas: campanhas, transparencia: transparencia, carteirinha: carteirinha, campanhaEscolhida: campanhaEscolhida, limparCampanha: limparCampanha, preencherCampanhaInicio: preencherCampanhaInicio, imprimir: imprimir, cartaoCampanha: cartaoCampanha };
})();

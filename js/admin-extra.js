/* ============================================================
   PAINEL — abas novas da 2.0: visão geral, comunidade, ministérios,
   secretaria, financeiro, notificações, permissões, ao vivo e erros.
   Cada aba declara a área (seção) necessária; o painel mostra só o que
   a pessoa pode administrar (Auth.pode).
   ============================================================ */
(function () {
  var DB = window.IBNM.DB;
  var UI = window.IBNM.UI;
  var Auth = DB.Auth;
  var CFG = window.IBNM.CFG;
  function Views() { return window.IBNM.Views; }
  function estado() { return Views().Estado; }
  function cfg() { return estado().config || {}; }
  function vazio(e, t, s) { return Views().vazio(e, t, s); }
  function recarregarAba() { if (window.IBNM.Admin) window.IBNM.Admin.abrirAba(); }

  /* ---------- construtores de campo (iguais ao admin.js) ---------- */
  function campo(id, rotulo, valor, tipo, extra, dica) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><input id="' + id + '" type="' + (tipo || 'text') + '" value="' + UI.esc(valor === null || valor === undefined ? '' : valor) + '" ' + (extra || '') + '>' + (dica ? '<div class="dica">' + dica + '</div>' : '') + '</div>';
  }
  function area(id, rotulo, valor, dica, altura) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><textarea id="' + id + '" style="min-height:' + (altura || 110) + 'px">' + UI.esc(valor || '') + '</textarea>' + (dica ? '<div class="dica">' + dica + '</div>' : '') + '</div>';
  }
  function selecao(id, rotulo, valor, opcoes) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><select id="' + id + '">' + opcoes.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + UI.esc(v) + '" ' + (String(valor) === String(v) ? 'selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') + '</select></div>';
  }
  function ligaSwitch(id, rotulo, sub, ligado) {
    return '<div class="switch"><div class="sw-tx"><b>' + rotulo + '</b><small>' + (sub || '') + '</small></div><input type="checkbox" id="' + id + '" ' + (ligado ? 'checked' : '') + '></div>';
  }
  function dataInput(v) { return String(v || '').slice(0, 10); }
  function val(id) { var el = document.getElementById(id); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; }
  function enviarArquivo(bucket, pasta, arquivo) {
    var ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase();
    var caminho = pasta + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    return DB.Arquivos.enviar(bucket, caminho, arquivo).then(function () { return DB.Arquivos.urlPublica(bucket, caminho); });
  }
  function campoImagem(id, rotulo, valor, bucket, pasta) {
    return '<div class="campo"><label>' + rotulo + '</label><div class="linha" style="gap:8px;align-items:center"><input id="' + id + '" value="' + UI.esc(valor || '') + '" placeholder="https://… ou envie um arquivo" style="flex:1"><label class="btn btn-sec" style="cursor:pointer;white-space:nowrap">📎 Enviar<input type="file" accept="image/*,.pdf" hidden data-upload="' + id + '" data-bucket="' + bucket + '" data-pasta="' + pasta + '"></label></div></div>';
  }
  function ligarUploads(raiz) {
    UI.$$('[data-upload]', raiz || document).forEach(function (inp) {
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        UI.toast('Enviando…');
        enviarArquivo(inp.getAttribute('data-bucket'), inp.getAttribute('data-pasta'), f).then(function (url) { document.getElementById(inp.getAttribute('data-upload')).value = url; UI.toast('Arquivo enviado.'); }).catch(function (e) { UI.toast(e.message || 'Não foi possível enviar.'); });
      };
    });
  }

  /* ============================================================
     CRUD GENÉRICO — lista + editor em folha
     ============================================================ */
  function crud(corpo, o) {
    var listar = function () {
      return DB.Tabela.listar(o.tabela, { ordem: o.ordem || 'criado_em.desc', filtros: o.filtros, limite: o.limite || 200 });
    };
    listar().then(function (lista) {
      corpo.innerHTML = (o.topo || '') +
        '<button class="btn btn-primario btn-bloco" id="crNovo">➕ ' + (o.novo || 'Adicionar') + '</button>' +
        (o.aviso ? '<div class="adm-aviso mt14">' + o.aviso + '</div>' : '') +
        (o.busca ? '<div class="campo mt14"><input id="crBusca" placeholder="Buscar…"></div>' : '') +
        '<div class="adm-lista mt14" id="crLista">' + (lista.length ? lista.map(function (it) {
          var l = o.linha(it);
          return '<div class="adm-item" data-busca="' + UI.esc(String(l.busca || l.t || '').toLowerCase()) + '"><div class="tx"><b>' + l.t + '</b><small>' + (l.s || '') + '</small></div>' +
            '<div class="acoes-mini">' + (l.extras || '') + '<button class="mini" data-cr-ed="' + it.id + '">Editar</button>' + (o.semExcluir ? '' : '<button class="mini perigo" data-cr-del="' + it.id + '">Excluir</button>') + '</div></div>';
        }).join('') : vazio(o.vazio[0], o.vazio[1], o.vazio[2])) + '</div>';
      document.getElementById('crNovo').onclick = function () { editor(null); };
      var busca = document.getElementById('crBusca');
      if (busca) busca.oninput = function () { var q = busca.value.toLowerCase().trim(); UI.$$('.adm-item', document.getElementById('crLista')).forEach(function (el) { el.hidden = q && el.getAttribute('data-busca').indexOf(q) < 0; }); };
      UI.$$('[data-cr-ed]', corpo).forEach(function (b) { b.onclick = function () { editor(lista.filter(function (x) { return String(x.id) === b.getAttribute('data-cr-ed'); })[0]); }; });
      UI.$$('[data-cr-del]', corpo).forEach(function (b) {
        b.onclick = function () {
          UI.confirmar('Excluir?', 'Esta ação não pode ser desfeita.', 'Excluir', true).then(function (ok) {
            if (!ok) return;
            DB.Tabela.apagar(o.tabela, { id: 'eq.' + b.getAttribute('data-cr-del') }).then(function () { UI.toast('Excluído.'); if (o.aoMudar) o.aoMudar(); recarregarAba(); }).catch(function (e) { UI.toast(e.message); });
          });
        };
      });
      if (o.montarLista) o.montarLista(corpo, lista);
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });

    function editor(item) {
      item = item || {};
      UI.abrirFolha({
        titulo: item.id ? (o.editarTitulo || 'Editar') : (o.novo || 'Adicionar'),
        sub: o.sub || '',
        html: o.form(item) + '<div class="folha-acoes"><button class="btn btn-sec" id="crCancelar">Cancelar</button><button class="btn btn-primario" id="crSalvar">Salvar</button></div><div id="crMsg"></div>',
        montar: function (raiz) {
          ligarUploads(raiz);
          if (o.montarForm) o.montarForm(item, raiz);
          document.getElementById('crCancelar').onclick = UI.fecharFolha;
          document.getElementById('crSalvar').onclick = function () {
            var b = this, msg = document.getElementById('crMsg');
            var dados;
            try { dados = o.ler(item); } catch (e) { msg.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; return; }
            if (!dados) return;
            b.disabled = true; b.textContent = 'Salvando…';
            var acao = item.id ? DB.Tabela.atualizar(o.tabela, { id: 'eq.' + item.id }, dados) : DB.Tabela.inserir(o.tabela, dados);
            acao.then(function (salvo) { return o.aposSalvar ? o.aposSalvar(salvo || item, dados) : null; })
              .then(function () { UI.fecharFolha(); UI.toast('Salvo.'); if (o.aoMudar) o.aoMudar(); recarregarAba(); })
              .catch(function (e) { msg.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; b.disabled = false; b.textContent = 'Salvar'; });
          };
        }
      });
    }
    return { editor: editor };
  }
  function exigir(dados, chave, msg) { if (!dados[chave]) throw new Error(msg); }

  /* ============================================================
     VISÃO GERAL
     ============================================================ */
  function abaPainel(corpo) {
    DB.rpc('ibnm_dashboard', {}).then(function (d) {
      d = d || {};
      var kpi = function (ic, t, v, ir) { return '<button class="card kpi" ' + (ir ? 'data-adm-ir="' + ir + '"' : '') + '><small>' + ic + ' ' + t + '</small><b>' + v + '</b></button>'; };
      corpo.innerHTML = '<div class="grid2">' +
        kpi('👥', 'Pessoas no app', d.membros || 0, 'membros') + kpi('🆕', 'Novas este mês', d.novos_mes || 0, 'membros') +
        kpi('🎂', 'Aniversariantes do mês', d.aniversariantes_mes || 0, 'membros') + kpi('🙏', 'Orações em aberto', d.oracoes_abertas || 0, 'oracoes') +
        kpi('💚', 'Ofertas do mês', UI.money(d.ofertas_mes || 0), 'ofertas') + kpi('⏳', 'Ofertas a confirmar', d.ofertas_pendentes || 0, 'ofertas') +
        kpi('✅', 'Presenças (7 dias)', d.presencas_semana || 0, 'presenca') + kpi('🔔', 'Celulares com notificação', d.push || 0, 'push') +
        kpi('🌟', 'Testemunhos a aprovar', d.testemunhos_pendentes || 0, 'testemunhos') + kpi('📝', 'Inscrições ativas', d.inscricoes_abertas || 0, 'inscricoes') +
        '</div><div class="adm-aviso mt14">Toque em um número para ir direto à área. Os dados são atualizados a cada abertura do painel.</div>';
      UI.$$('[data-adm-ir]', corpo).forEach(function (b) { b.onclick = function () { window.IBNM.Admin.irAba(b.getAttribute('data-adm-ir')); }; });
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }

  /* ============================================================
     AO VIVO, PASTOR, PRIVACIDADE, CONGREGAÇÕES (config)
     ============================================================ */
  function abaAoVivo(corpo) {
    var c = cfg(), t = c.transmissao || {}, p = c.pastoral || {};
    corpo.innerHTML = '<div class="card"><h3 class="sec-titulo mb10">🔴 Transmissão ao vivo</h3>' +
      ligaSwitch('tvAtiva', 'Estamos ao vivo agora', 'Mostra o banner "AO VIVO" na tela inicial e no menu.', !!t.ativa) +
      campo('tvTitulo', 'Título', t.titulo || 'Culto ao vivo') + campo('tvUrl', 'Link do YouTube (vídeo, live ou canal)', t.url || '', 'url', 'placeholder="https://youtube.com/live/…"') +
      campo('tvHorario', 'Horário das transmissões (texto livre)', t.horario || '', 'text', 'placeholder="Domingos às 18h"') + '</div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">💙 Fale com o pastor</h3>' +
      campo('fpWpp', 'WhatsApp do pastor (só números)', p.whatsapp || '', 'tel', 'placeholder="85999999999"', 'Se vazio, usa o WhatsApp da igreja.') +
      area('fpTexto', 'Texto de acolhimento', p.texto || '', '', 80) + '</div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">🔒 Texto de privacidade (LGPD)</h3>' + area('prTexto', 'Como a igreja cuida dos dados', c.privacidade || '', 'Aparece em Mais › Privacidade.', 100) + '</div>' +
      '<div class="card mt14"><h3 class="sec-titulo mb10">⛪ Congregações / pontos de pregação</h3>' + area('cgTexto', 'Uma por linha: Nome | Endereço | Horário', (Array.isArray(c.congregacoes) ? c.congregacoes : []).map(function (x) { return [x.nome, x.endereco, x.horario].join(' | '); }).join('\n'), 'Aparecem em Nossa igreja.', 80) + '</div>' +
      '<button class="btn btn-primario btn-bloco mt14" id="tvSalvar">Salvar</button><div id="tvMsg"></div>';
    document.getElementById('tvSalvar').onclick = function () {
      var b = this; b.disabled = true;
      var cong = val('cgTexto').split('\n').map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return p[0] ? { nome: p[0], endereco: p[1] || '', horario: p[2] || '' } : null; }).filter(Boolean);
      window.IBNM.Admin.salvarConfig({
        transmissao: { ativa: val('tvAtiva'), titulo: val('tvTitulo').trim(), url: val('tvUrl').trim(), horario: val('tvHorario').trim() },
        pastoral: { whatsapp: val('fpWpp').replace(/\D/g, ''), texto: val('fpTexto').trim() },
        privacidade: val('prTexto').trim(), congregacoes: cong
      }).then(function () { UI.toast('Salvo!'); b.disabled = false; }).catch(function (e) { document.getElementById('tvMsg').innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; b.disabled = false; });
    };
  }

  /* ============================================================
     COMUNIDADE: testemunhos, álbuns, enquetes
     ============================================================ */
  function abaTestemunhos(corpo) {
    DB.Tabela.listar('ibnm_testemunhos', { ordem: 'criado_em.desc', limite: 200 }).then(function (lista) {
      var pend = lista.filter(function (t) { return t.status === 'pendente'; });
      corpo.innerHTML = '<div class="adm-aviso">Os testemunhos enviados pelos membros só aparecem no app depois que você <b>aprovar</b>.' + (pend.length ? ' <b>' + pend.length + ' aguardando.</b>' : '') + '</div>' +
        '<div class="adm-lista mt14">' + (lista.length ? lista.map(function (t) {
          return '<div class="adm-item" style="flex-direction:column;align-items:stretch"><div class="tx"><b>' + UI.esc(t.titulo) + ' <span class="' + (t.status === 'aprovado' ? 'badge-on' : 'badge-off') + '">' + t.status + '</span></b><small>' + UI.esc(t.anonimo ? 'Anônimo (' + t.nome + ')' : t.nome) + ' • ' + UI.dataBR(t.criado_em) + '</small></div>' +
            '<p style="margin:6px 0;font-size:.86rem;white-space:pre-wrap">' + UI.esc(t.texto) + '</p>' + (t.imagem ? '<img src="' + UI.esc(t.imagem) + '" style="max-height:140px;border-radius:10px;object-fit:cover">' : '') +
            '<div class="acoes-mini" style="justify-content:flex-start;margin-top:8px">' + (t.status !== 'aprovado' ? '<button class="mini ok" data-st="aprovado" data-id="' + t.id + '">✔ Aprovar</button>' : '') + (t.status !== 'recusado' ? '<button class="mini" data-st="recusado" data-id="' + t.id + '">Recusar</button>' : '') + '<button class="mini perigo" data-del="' + t.id + '">Excluir</button></div></div>';
        }).join('') : vazio('🌟', 'Nenhum testemunho', 'Os testemunhos enviados pelos membros chegam aqui.')) + '</div>';
      UI.$$('[data-st]', corpo).forEach(function (b) { b.onclick = function () { DB.Tabela.atualizar('ibnm_testemunhos', { id: 'eq.' + b.getAttribute('data-id') }, { status: b.getAttribute('data-st') }).then(function () { UI.toast('Atualizado.'); recarregarAba(); }); }; });
      UI.$$('[data-del]', corpo).forEach(function (b) { b.onclick = function () { UI.confirmar('Excluir testemunho?', '', 'Excluir', true).then(function (ok) { if (ok) DB.Tabela.apagar('ibnm_testemunhos', { id: 'eq.' + b.getAttribute('data-del') }).then(recarregarAba); }); }; });
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }

  function abaGaleria(corpo) {
    crud(corpo, {
      tabela: 'ibnm_albuns', ordem: 'data.desc', novo: 'Criar álbum', vazio: ['📷', 'Nenhum álbum', 'Crie um álbum e envie as fotos.'],
      aviso: 'Crie o álbum, depois toque em <b>Fotos</b> para enviar várias de uma vez.',
      linha: function (a) { return { t: UI.esc(a.titulo), s: (a.data ? UI.dataBR(a.data) : '') + ' • ' + (a.publicado ? '<span class="badge-on">publicado</span>' : '<span class="badge-off">oculto</span>'), extras: '<button class="mini" data-fotos="' + a.id + '">📷 Fotos</button>' }; },
      form: function (a) { return campo('alTitulo', 'Título', a.titulo) + campo('alData', 'Data', dataInput(a.data) || UI.hojeISO(), 'date') + area('alDesc', 'Descrição', a.descricao, '', 70) + campoImagem('alCapa', 'Capa (opcional)', a.capa, 'igreja-publico', 'albuns') + ligaSwitch('alPub', 'Publicar', '', a.publicado !== false); },
      ler: function () { var d = { titulo: val('alTitulo').trim(), data: val('alData') || null, descricao: val('alDesc').trim(), capa: val('alCapa').trim(), publicado: val('alPub') }; exigir(d, 'titulo', 'Dê um título ao álbum.'); return d; },
      montarLista: function (raiz, lista) { UI.$$('[data-fotos]', raiz).forEach(function (b) { b.onclick = function () { fotosAlbum(lista.filter(function (x) { return x.id === b.getAttribute('data-fotos'); })[0]); }; }); }
    });
  }
  function fotosAlbum(a) {
    var desenhar = function () {
      DB.Tabela.listar('ibnm_fotos', { filtros: { album_id: 'eq.' + a.id }, ordem: 'ordem.asc,criado_em.asc', limite: 300 }).then(function (fotos) {
        UI.abrirFolha({
          titulo: a.titulo, sub: fotos.length + ' foto' + (fotos.length === 1 ? '' : 's'),
          html: '<label class="btn btn-primario btn-bloco" style="cursor:pointer">📷 Enviar fotos (pode escolher várias)<input type="file" id="afArq" accept="image/*" multiple hidden></label><div id="afProg" class="small mt6"></div>' +
            '<div class="fotos mt14">' + fotos.map(function (f) { return '<div class="foto adm"><img src="' + UI.esc(f.url) + '" alt=""><button class="mini perigo" data-del-f="' + f.id + '">✕</button>' + (!a.capa || a.capa !== f.url ? '<button class="mini" data-capa="' + UI.esc(f.url) + '">capa</button>' : '') + '</div>'; }).join('') + '</div>',
          montar: function (raiz) {
            document.getElementById('afArq').onchange = function () {
              var arqs = Array.prototype.slice.call(this.files), i = 0, prog = document.getElementById('afProg');
              var prox = function () {
                if (i >= arqs.length) { UI.toast('Fotos enviadas!'); desenhar(); return; }
                prog.textContent = 'Enviando ' + (i + 1) + ' de ' + arqs.length + '…';
                enviarArquivo('igreja-publico', 'albuns/' + a.id, arqs[i]).then(function (url) { return DB.Tabela.inserir('ibnm_fotos', { album_id: a.id, url: url, ordem: fotos.length + i }); }).then(function () { i++; prox(); }).catch(function (e) { UI.toast(e.message); });
              };
              prox();
            };
            UI.$$('[data-del-f]', raiz).forEach(function (b) { b.onclick = function () { DB.Tabela.apagar('ibnm_fotos', { id: 'eq.' + b.getAttribute('data-del-f') }).then(desenhar); }; });
            UI.$$('[data-capa]', raiz).forEach(function (b) { b.onclick = function () { DB.Tabela.atualizar('ibnm_albuns', { id: 'eq.' + a.id }, { capa: b.getAttribute('data-capa') }).then(function () { a.capa = b.getAttribute('data-capa'); UI.toast('Capa definida.'); desenhar(); }); }; });
          }
        });
      });
    };
    desenhar();
  }

  function abaEnquetes(corpo) {
    crud(corpo, {
      tabela: 'ibnm_enquetes', novo: 'Criar enquete', vazio: ['📊', 'Nenhuma enquete', 'Pergunte algo à igreja.'],
      linha: function (e) { return { t: UI.esc(e.pergunta), s: (Array.isArray(e.opcoes) ? e.opcoes.length : 0) + ' opções • ' + (e.ativa ? '<span class="badge-on">ativa</span>' : '<span class="badge-off">encerrada</span>'), extras: '<button class="mini" data-res="' + e.id + '">Resultado</button>' }; },
      form: function (e) { return campo('enPerg', 'Pergunta', e.pergunta) + area('enOps', 'Opções (uma por linha)', (Array.isArray(e.opcoes) ? e.opcoes : []).join('\n'), '', 100) + campo('enFim', 'Encerra em (opcional)', dataInput(e.encerra_em), 'date') + ligaSwitch('enAtiva', 'Ativa (aparece na tela inicial)', 'Só uma enquete ativa aparece no início: a mais recente.', e.ativa !== false); },
      ler: function () { var ops = val('enOps').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); var d = { pergunta: val('enPerg').trim(), opcoes: ops, encerra_em: val('enFim') || null, ativa: val('enAtiva') }; exigir(d, 'pergunta', 'Escreva a pergunta.'); if (ops.length < 2) throw new Error('Informe pelo menos 2 opções.'); return d; },
      montarLista: function (raiz, lista) {
        UI.$$('[data-res]', raiz).forEach(function (b) {
          b.onclick = function () {
            var e = lista.filter(function (x) { return x.id === b.getAttribute('data-res'); })[0];
            DB.rpc('ibnm_enquete_resultado', { p_enquete: e.id }).then(function (r) {
              var total = 0, cont = {}; (r || []).forEach(function (x) { cont[x.opcao] = Number(x.votos); total += Number(x.votos); });
              UI.abrirFolha({ titulo: e.pergunta, sub: total + ' votos', html: e.opcoes.map(function (o, i) { var n = cont[i] || 0, pct = total ? Math.round(n * 100 / total) : 0; return '<div class="enq-res"><div class="enq-barra" style="width:' + pct + '%"></div><span>' + UI.esc(o) + '</span><b>' + n + ' (' + pct + '%)</b></div>'; }).join('') });
            });
          };
        });
      }
    });
  }

  /* ============================================================
     MINISTÉRIOS: grupos, escalas, louvor, repertórios
     ============================================================ */
  var membrosCache = null;
  function membros() { return membrosCache ? Promise.resolve(membrosCache) : DB.rpc('ibnm_membros_resumo', {}).then(function (r) { membrosCache = r || []; return membrosCache; }).catch(function () { return []; }); }
  function seletorMembro(id, rotulo, valor, lista) {
    return '<div class="campo"><label>' + rotulo + '</label><select id="' + id + '"><option value="">—</option>' + lista.map(function (m) { return '<option value="' + m.id + '" ' + (m.id === valor ? 'selected' : '') + '>' + UI.esc(m.nome) + '</option>'; }).join('') + '</select></div>';
  }

  function abaGrupos(corpo) {
    membros().then(function (ms) {
      crud(corpo, {
        tabela: 'ibnm_grupos', ordem: 'ordem.asc,nome.asc', novo: 'Criar grupo ou ministério', vazio: ['🤝', 'Nenhum grupo', 'Cadastre os ministérios e pequenos grupos.'], busca: true,
        linha: function (g) { return { t: (g.icone || '🤝') + ' ' + UI.esc(g.nome), s: (g.tipo === 'grupo' ? 'Pequeno grupo' : 'Ministério') + (g.lider_nome ? ' • ' + UI.esc(g.lider_nome) : '') + ' • ' + (g.ativo ? '<span class="badge-on">ativo</span>' : '<span class="badge-off">inativo</span>'), extras: '<button class="mini" data-memb="' + g.id + '">Participantes</button>' }; },
        form: function (g) {
          return campo('gpNome', 'Nome', g.nome) + selecao('gpTipo', 'Tipo', g.tipo || 'ministerio', [['ministerio', 'Ministério'], ['grupo', 'Pequeno grupo / célula']]) + campo('gpIcone', 'Emoji (ícone)', g.icone || '', 'text', 'maxlength="4" placeholder="🎵"') +
            area('gpDesc', 'Descrição', g.descricao, '', 80) + seletorMembro('gpLiderId', 'Líder (conta no app)', g.lider_id, ms) + campo('gpLider', 'Nome do líder (como aparece)', g.lider_nome) + campo('gpWpp', 'WhatsApp do grupo (só números)', g.whatsapp, 'tel') +
            '<div class="linha">' + selecao('gpDia', 'Dia dos encontros', g.dia_semana === null || g.dia_semana === undefined ? '' : g.dia_semana, [['', '—']].concat(UI.DIAS.map(function (d, i) { return [i, UI.capitalizar(d)]; }))) + campo('gpHora', 'Hora', String(g.hora || '').slice(0, 5), 'time') + '</div>' +
            campo('gpLocal', 'Local', g.local) + campoImagem('gpImg', 'Imagem (opcional)', g.imagem, 'igreja-publico', 'grupos') + campo('gpOrdem', 'Ordem', g.ordem || 0, 'number') + ligaSwitch('gpAtivo', 'Ativo (aparece no app)', '', g.ativo !== false);
        },
        ler: function () {
          var lid = val('gpLiderId'), m = ms.filter(function (x) { return x.id === lid; })[0];
          var d = { nome: val('gpNome').trim(), tipo: val('gpTipo'), icone: val('gpIcone').trim(), descricao: val('gpDesc').trim(), lider_id: lid || null, lider_nome: val('gpLider').trim() || (m ? m.nome : ''), whatsapp: val('gpWpp').replace(/\D/g, ''), dia_semana: val('gpDia') === '' ? null : Number(val('gpDia')), hora: val('gpHora') || null, local: val('gpLocal').trim(), imagem: val('gpImg').trim(), ordem: Number(val('gpOrdem')) || 0, ativo: val('gpAtivo') };
          exigir(d, 'nome', 'Dê um nome ao grupo.'); return d;
        },
        montarLista: function (raiz, lista) { UI.$$('[data-memb]', raiz).forEach(function (b) { b.onclick = function () { participantes(lista.filter(function (x) { return x.id === b.getAttribute('data-memb'); })[0], ms); }; }); }
      });
    });
  }
  function participantes(g, ms) {
    DB.Tabela.listar('ibnm_grupo_membros', { filtros: { grupo_id: 'eq.' + g.id }, limite: 500 }).then(function (lista) {
      var ids = {}; lista.forEach(function (m) { ids[m.user_id] = true; });
      UI.abrirFolha({
        titulo: g.nome, sub: lista.length + ' participante' + (lista.length === 1 ? '' : 's'),
        html: '<div class="linha" style="gap:8px">' + seletorMembro('pmNovo', 'Adicionar pessoa', '', ms.filter(function (m) { return !ids[m.id]; })) + '<button class="btn btn-primario" id="pmAdd" style="align-self:flex-end;margin-bottom:12px">Adicionar</button></div>' +
          '<div class="adm-lista">' + lista.map(function (m) { return '<div class="adm-item"><div class="tx"><b>' + UI.esc(m.nome) + '</b><small>' + m.papel + '</small></div><div class="acoes-mini"><button class="mini" data-papel="' + m.user_id + '">' + (m.papel === 'lider' ? 'Tornar membro' : m.papel === 'auxiliar' ? 'Tornar líder' : 'Tornar auxiliar') + '</button><button class="mini perigo" data-rem="' + m.user_id + '">Remover</button></div></div>'; }).join('') + '</div>',
        montar: function (raiz) {
          document.getElementById('pmAdd').onclick = function () { var id = val('pmNovo'); if (!id) return; var m = ms.filter(function (x) { return x.id === id; })[0]; DB.Tabela.inserir('ibnm_grupo_membros', { grupo_id: g.id, user_id: id, nome: m.nome }).then(function () { participantes(g, ms); }).catch(function (e) { UI.toast(e.message); }); };
          UI.$$('[data-papel]', raiz).forEach(function (b) { b.onclick = function () { var m = lista.filter(function (x) { return x.user_id === b.getAttribute('data-papel'); })[0]; var novo = m.papel === 'lider' ? 'membro' : m.papel === 'auxiliar' ? 'lider' : 'auxiliar'; DB.Tabela.atualizar('ibnm_grupo_membros', { grupo_id: 'eq.' + g.id, user_id: 'eq.' + m.user_id }, { papel: novo }).then(function () { participantes(g, ms); }); }; });
          UI.$$('[data-rem]', raiz).forEach(function (b) { b.onclick = function () { DB.Tabela.apagar('ibnm_grupo_membros', { grupo_id: 'eq.' + g.id, user_id: 'eq.' + b.getAttribute('data-rem') }).then(function () { participantes(g, ms); }); }; });
        }
      });
    });
  }

  function abaEscalas(corpo) {
    Promise.all([membros(), DB.Tabela.listar('ibnm_grupos', { ordem: 'nome.asc', limite: 200 })]).then(function (r) {
      var ms = r[0], grupos = r[1], gm = {}; grupos.forEach(function (g) { gm[g.id] = g; });
      crud(corpo, {
        tabela: 'ibnm_escalas', ordem: 'data.desc', novo: 'Criar escala', vazio: ['📋', 'Nenhuma escala', 'Monte a escala de um culto e adicione as pessoas.'],
        aviso: 'Crie a escala e toque em <b>Pessoas</b> para escalar. Cada pessoa confirma pelo app.',
        linha: function (e) { var g = gm[e.grupo_id] || {}; return { t: UI.esc(e.titulo) + ' <small>' + UI.dataBR(e.data) + (e.hora ? ' ' + UI.hora(e.hora) : '') + '</small>', s: (g.icone || '🤝') + ' ' + UI.esc(g.nome || '') + ' • ' + (e.publicado ? '<span class="badge-on">publicada</span>' : '<span class="badge-off">rascunho</span>'), extras: '<button class="mini" data-pes="' + e.id + '">Pessoas</button>' }; },
        form: function (e) { return campo('esTitulo', 'Título', e.titulo || '', 'text', 'placeholder="Culto de domingo — manhã"') + selecao('esGrupo', 'Ministério', e.grupo_id || '', [['', '—']].concat(grupos.map(function (g) { return [g.id, g.nome]; }))) + '<div class="linha">' + campo('esData', 'Data', dataInput(e.data) || UI.hojeISO(), 'date') + campo('esHora', 'Hora', String(e.hora || '').slice(0, 5), 'time') + '</div>' + area('esObs', 'Observações', e.observacao, '', 70) + ligaSwitch('esPub', 'Publicada (as pessoas veem)', '', e.publicado !== false); },
        ler: function () { var d = { titulo: val('esTitulo').trim(), grupo_id: val('esGrupo') || null, data: val('esData'), hora: val('esHora') || null, observacao: val('esObs').trim(), publicado: val('esPub') }; exigir(d, 'titulo', 'Dê um título.'); exigir(d, 'grupo_id', 'Escolha o ministério.'); return d; },
        montarLista: function (raiz, lista) { UI.$$('[data-pes]', raiz).forEach(function (b) { b.onclick = function () { pessoasEscala(lista.filter(function (x) { return x.id === b.getAttribute('data-pes'); })[0], ms); }; }); }
      });
    });
  }
  function pessoasEscala(e, ms) {
    DB.Tabela.listar('ibnm_escala_pessoas', { filtros: { escala_id: 'eq.' + e.id }, ordem: 'criado_em.asc', limite: 200 }).then(function (lista) {
      UI.abrirFolha({
        titulo: e.titulo, sub: UI.dataLonga(e.data),
        html: '<div class="linha" style="gap:8px;align-items:flex-end">' + seletorMembro('epPessoa', 'Pessoa', '', ms) + campo('epFuncao', 'Função', '', 'text', 'placeholder="Vocal, teclado, recepção…"') + '</div><button class="btn btn-primario btn-bloco" id="epAdd">Escalar</button>' +
          '<div class="adm-lista mt14">' + (lista.length ? lista.map(function (p) { return '<div class="adm-item"><div class="tx"><b>' + (p.confirmado ? '✅ ' : p.pediu_troca ? '🔄 ' : '⏳ ') + UI.esc(p.nome) + '</b><small>' + UI.esc(p.funcao || '') + (p.pediu_troca ? ' • <b style="color:var(--aviso)">pediu troca</b>' : p.confirmado ? ' • confirmou' : ' • aguardando') + '</small></div><div class="acoes-mini"><button class="mini perigo" data-rem="' + p.id + '">Remover</button></div></div>'; }).join('') : '<div class="small">Ninguém escalado ainda.</div>') + '</div>' +
          '<button class="btn btn-sec btn-bloco mt14" id="epAvisar">💬 Avisar no WhatsApp</button>',
        montar: function (raiz) {
          document.getElementById('epAdd').onclick = function () { var id = val('epPessoa'); if (!id) { UI.toast('Escolha a pessoa.'); return; } var m = ms.filter(function (x) { return x.id === id; })[0]; DB.Tabela.inserir('ibnm_escala_pessoas', { escala_id: e.id, user_id: id, nome: m.nome, funcao: val('epFuncao').trim() }).then(function () { pessoasEscala(e, ms); }).catch(function (er) { UI.toast(er.message); }); };
          UI.$$('[data-rem]', raiz).forEach(function (b) { b.onclick = function () { DB.Tabela.apagar('ibnm_escala_pessoas', { id: 'eq.' + b.getAttribute('data-rem') }).then(function () { pessoasEscala(e, ms); }); }; });
          document.getElementById('epAvisar').onclick = function () {
            var txt = '📋 *Escala: ' + e.titulo + '*\n' + UI.dataLonga(e.data) + (e.hora ? ' às ' + UI.hora(e.hora) : '') + '\n\n' + lista.map(function (p) { return '• ' + p.nome + (p.funcao ? ' — ' + p.funcao : ''); }).join('\n') + '\n\nConfirme no app: ' + CFG.URL_APP + '#/escalas';
            window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
          };
        }
      });
    });
  }

  function abaLouvor(corpo) {
    crud(corpo, {
      tabela: 'ibnm_louvor', ordem: 'titulo.asc', limite: 500, novo: 'Cadastrar música', vazio: ['🎵', 'Repertório vazio', 'Cadastre as músicas com letra e cifra.'], busca: true,
      linha: function (m) { return { t: UI.esc(m.titulo), s: UI.esc([m.artista, m.tom ? 'Tom ' + m.tom : '', m.categoria].filter(Boolean).join(' • ')) + (m.ativo ? '' : ' • <span class="badge-off">inativa</span>'), busca: m.titulo + ' ' + m.artista }; },
      form: function (m) { return campo('lvTitulo', 'Título', m.titulo) + '<div class="linha">' + campo('lvArtista', 'Artista / ministério', m.artista) + campo('lvTom', 'Tom', m.tom, 'text', 'maxlength="4" placeholder="G"') + '</div>' + campo('lvCat', 'Categoria', m.categoria, 'text', 'placeholder="Adoração, celebração, hino…"') + campo('lvYt', 'Link do YouTube', m.youtube, 'url') + area('lvLetra', 'Letra', m.letra, '', 160) + area('lvCifra', 'Cifra (opcional)', m.cifra, 'Cole a cifra com os acordes acima das linhas.', 160) + ligaSwitch('lvAtivo', 'Ativa', '', m.ativo !== false); },
      ler: function () { var d = { titulo: val('lvTitulo').trim(), artista: val('lvArtista').trim(), tom: val('lvTom').trim(), categoria: val('lvCat').trim(), youtube: val('lvYt').trim(), letra: val('lvLetra'), cifra: val('lvCifra'), ativo: val('lvAtivo') }; exigir(d, 'titulo', 'Informe o título.'); return d; }
    });
  }
  function abaSetlists(corpo) {
    DB.Tabela.listar('ibnm_louvor', { filtros: { ativo: 'eq.true' }, ordem: 'titulo.asc', limite: 500 }).then(function (musicas) {
      crud(corpo, {
        tabela: 'ibnm_setlists', ordem: 'data.desc', novo: 'Montar repertório do culto', vazio: ['🎼', 'Nenhum repertório', 'Monte a lista de músicas de cada culto.'],
        linha: function (s) { return { t: UI.esc(s.titulo || 'Culto') + ' <small>' + UI.dataBR(s.data) + '</small>', s: (Array.isArray(s.itens) ? s.itens.map(function (i) { return i.titulo; }).join(', ') : '') }; },
        form: function (s) {
          var itens = Array.isArray(s.itens) ? s.itens : [];
          return campo('slTitulo', 'Título', s.titulo || 'Culto de domingo') + campo('slData', 'Data', dataInput(s.data) || UI.hojeISO(), 'date') +
            '<div class="campo"><label>Músicas (na ordem)</label><div id="slItens">' + itens.map(function (i) { return '<div class="sl-item" data-id="' + i.id + '" data-titulo="' + UI.esc(i.titulo) + '" data-tom="' + UI.esc(i.tom || '') + '"><span>' + UI.esc(i.titulo) + (i.tom ? ' (' + UI.esc(i.tom) + ')' : '') + '</span><button class="mini perigo" type="button">✕</button></div>'; }).join('') + '</div>' +
            '<div class="linha" style="gap:8px"><select id="slAdd" style="flex:1"><option value="">Adicionar música…</option>' + musicas.map(function (m) { return '<option value="' + m.id + '">' + UI.esc(m.titulo) + (m.tom ? ' (' + m.tom + ')' : '') + '</option>'; }).join('') + '</select></div></div>';
        },
        montarForm: function () {
          var box = document.getElementById('slItens');
          var ligar = function () { UI.$$('.sl-item button', box).forEach(function (b) { b.onclick = function () { b.parentNode.remove(); }; }); };
          ligar();
          document.getElementById('slAdd').onchange = function () {
            var m = musicas.filter(function (x) { return x.id === this.value; }.bind(this))[0]; if (!m) return;
            var d = document.createElement('div'); d.className = 'sl-item'; d.setAttribute('data-id', m.id); d.setAttribute('data-titulo', m.titulo); d.setAttribute('data-tom', m.tom || '');
            d.innerHTML = '<span>' + UI.esc(m.titulo) + (m.tom ? ' (' + UI.esc(m.tom) + ')' : '') + '</span><button class="mini perigo" type="button">✕</button>'; box.appendChild(d); ligar(); this.value = '';
          };
        },
        ler: function () { var itens = UI.$$('.sl-item', document.getElementById('slItens')).map(function (el) { return { id: el.getAttribute('data-id'), titulo: el.getAttribute('data-titulo'), tom: el.getAttribute('data-tom') }; }); if (!itens.length) throw new Error('Adicione pelo menos uma música.'); return { titulo: val('slTitulo').trim(), data: val('slData'), itens: itens }; }
      });
    });
  }

  /* ============================================================
     SECRETARIA: pessoas, inscrições, presença, documentos
     ============================================================ */
  var ETAPAS = [['visita', 'Visita recebida'], ['contato', 'Contato feito'], ['estudo', 'Estudo bíblico'], ['classe', 'Classe de novos membros'], ['batismo', 'Batismo'], ['membro', 'Recebido como membro']];
  function abaPessoas(corpo) {
    crud(corpo, {
      tabela: 'ibnm_pessoas', ordem: 'criado_em.desc', limite: 500, novo: 'Cadastrar pessoa / visitante', vazio: ['🗂️', 'Nenhuma pessoa cadastrada', 'Visitantes que preenchem o formulário do app aparecem aqui.'], busca: true,
      topo: '<div class="adm-aviso mb14">Link do formulário de visitante para compartilhar: <b>' + UI.esc(CFG.URL_APP + '#/visitante') + '</b> <button class="mini" id="psCopiar">copiar</button></div>',
      linha: function (p) { var et = p.etapas || {}, feitas = ETAPAS.filter(function (e) { return et[e[0]]; }).length; return { t: UI.esc(p.nome) + ' <span class="selo" style="padding:1px 6px">' + UI.esc(p.situacao) + '</span>', s: UI.esc([p.telefone, p.primeira_visita ? '1ª visita ' + UI.dataBR(p.primeira_visita) : '', p.como_conheceu].filter(Boolean).join(' • ')) + ' • discipulado ' + feitas + '/' + ETAPAS.length, busca: p.nome + ' ' + p.telefone + ' ' + p.situacao, extras: (p.telefone ? '<a class="mini" href="https://wa.me/55' + String(p.telefone).replace(/\D/g, '').replace(/^55/, '') + '" target="_blank" rel="noopener">💬</a>' : '') }; },
      form: function (p) { var et = p.etapas || {}; return campo('psNome', 'Nome', p.nome) + '<div class="linha">' + campo('psTel', 'Telefone', p.telefone, 'tel') + campo('psEmail', 'E-mail', p.email, 'email') + '</div><div class="linha">' + campo('psNasc', 'Nascimento', dataInput(p.nascimento), 'date') + campo('psVisita', '1ª visita', dataInput(p.primeira_visita) || UI.hojeISO(), 'date') + '</div>' + selecao('psSit', 'Situação', p.situacao || 'visitante', [['visitante', 'Visitante'], ['novo_convertido', 'Novo convertido'], ['congregado', 'Congregado'], ['membro', 'Membro'], ['afastado', 'Afastado']]) + campo('psComo', 'Como conheceu a igreja', p.como_conheceu) + campo('psEnd', 'Endereço', p.endereco) + campo('psResp', 'Responsável pelo acompanhamento', p.responsavel) + '<div class="campo"><label>Discipulado</label>' + ETAPAS.map(function (e) { return '<label class="checkline"><input type="checkbox" data-etapa="' + e[0] + '" ' + (et[e[0]] ? 'checked' : '') + '> ' + e[1] + '</label>'; }).join('') + '</div>' + area('psObs', 'Observações', p.observacao, '', 70); },
      ler: function () { var et = {}; UI.$$('[data-etapa]').forEach(function (c) { et[c.getAttribute('data-etapa')] = c.checked; }); var d = { nome: val('psNome').trim(), telefone: val('psTel').trim(), email: val('psEmail').trim(), nascimento: val('psNasc') || null, primeira_visita: val('psVisita') || null, situacao: val('psSit'), como_conheceu: val('psComo').trim(), endereco: val('psEnd').trim(), responsavel: val('psResp').trim(), observacao: val('psObs').trim(), etapas: et }; exigir(d, 'nome', 'Informe o nome.'); return d; },
      montarLista: function () { var b = document.getElementById('psCopiar'); if (b) b.onclick = function () { UI.copiar(CFG.URL_APP + '#/visitante', 'Link copiado!'); }; }
    });
  }

  function abaInscricoes(corpo) {
    var evs = (estado().eventos || []).filter(function (e) { return e.inscricao; });
    if (!evs.length) { corpo.innerHTML = vazio('📝', 'Nenhum evento com inscrição', 'Na aba Agenda, edite um evento e ligue "Aceita inscrições".'); return; }
    corpo.innerHTML = selecao('inEv', 'Evento', evs[0].id, evs.map(function (e) { return [e.id, e.titulo + (e.data ? ' — ' + UI.dataBR(e.data) : '')]; })) + '<div id="inLista">' + UI.esqueleto(3, 60) + '</div>';
    var desenhar = function () {
      var id = val('inEv'), ev = evs.filter(function (e) { return e.id === id; })[0];
      DB.Tabela.listar('ibnm_inscricoes', { filtros: { evento_id: 'eq.' + id }, ordem: 'criado_em.asc', limite: 1000 }).then(function (l) {
        var ativas = l.filter(function (i) { return i.status !== 'cancelado'; }), total = ativas.reduce(function (s, i) { return s + (i.qtd || 1); }, 0);
        document.getElementById('inLista').innerHTML = '<div class="grid2 mb14"><div class="card kpi"><small>Inscritos</small><b>' + total + (ev.vagas ? ' / ' + ev.vagas : '') + '</b></div><div class="card kpi"><small>Pagos</small><b>' + ativas.filter(function (i) { return i.status === 'pago'; }).length + '</b></div></div>' +
          '<button class="btn btn-sec btn-bloco mb14" id="inExp">📄 Lista para impressão</button>' +
          '<div class="adm-lista">' + (l.length ? l.map(function (i) { return '<div class="adm-item"><div class="tx"><b>' + UI.esc(i.nome) + (i.qtd > 1 ? ' (+' + (i.qtd - 1) + ')' : '') + '</b><small>' + UI.esc(i.telefone || '') + ' • ' + i.status + ' • ' + UI.dataBR(i.criado_em) + '</small></div><div class="acoes-mini">' + (i.status !== 'pago' && i.status !== 'cancelado' ? '<button class="mini ok" data-st="pago" data-id="' + i.id + '">Marcar pago</button>' : '') + (i.status !== 'cancelado' ? '<button class="mini" data-st="cancelado" data-id="' + i.id + '">Cancelar</button>' : '<button class="mini" data-st="confirmado" data-id="' + i.id + '">Reativar</button>') + '</div></div>'; }).join('') : '<div class="small">Ninguém inscrito ainda.</div>') + '</div>';
        UI.$$('[data-st]', corpo).forEach(function (b) { b.onclick = function () { DB.Tabela.atualizar('ibnm_inscricoes', { id: 'eq.' + b.getAttribute('data-id') }, { status: b.getAttribute('data-st') }).then(desenhar); }; });
        document.getElementById('inExp').onclick = function () { window.IBNM.Financeiro.imprimir('Inscritos', '<h2>' + UI.esc(ev.titulo) + '</h2><p>' + (ev.data ? UI.dataLonga(ev.data) : '') + ' — ' + total + ' inscritos</p><table><tr><th>#</th><th>Nome</th><th>Telefone</th><th>Pessoas</th><th>Situação</th><th>Presente</th></tr>' + ativas.map(function (i, k) { return '<tr><td>' + (k + 1) + '</td><td>' + UI.esc(i.nome) + '</td><td>' + UI.esc(i.telefone || '') + '</td><td>' + (i.qtd || 1) + '</td><td>' + i.status + '</td><td style="width:60px"></td></tr>'; }).join('') + '</table>'); };
      });
    };
    document.getElementById('inEv').onchange = desenhar;
    desenhar();
  }

  function abaPresenca(corpo) {
    Promise.all([DB.Tabela.listar('ibnm_checkin_codigos', { ordem: 'data.desc', limite: 60 }), DB.Tabela.listar('ibnm_presencas', { ordem: 'criado_em.desc', limite: 2000, select: 'codigo,nome,criado_em' })]).then(function (r) {
      var cods = r[0], pres = r[1], cont = {}; pres.forEach(function (p) { cont[p.codigo] = (cont[p.codigo] || 0) + 1; });
      corpo.innerHTML = '<div class="card"><b>Novo código de presença</b><p class="small">Mostre o código (ou o QR) no telão. As pessoas digitam em <b>Mais › Marcar presença</b>.</p><div class="linha" style="gap:8px">' + campo('ckTit', 'Título', 'Culto ' + UI.dataBR(UI.hojeISO())) + campo('ckCod', 'Código', gerarCodigo(), 'text', 'maxlength="8" style="text-transform:uppercase"') + '</div><button class="btn btn-primario btn-bloco" id="ckCriar">Criar código</button></div>' +
        '<div class="adm-lista mt14">' + (cods.length ? cods.map(function (c) { return '<div class="adm-item"><div class="tx"><b>' + UI.esc(c.codigo) + ' — ' + UI.esc(c.titulo) + '</b><small>' + UI.dataBR(c.data) + ' • <b>' + (cont[c.codigo] || 0) + '</b> presentes</small></div><div class="acoes-mini"><button class="mini" data-qr="' + c.codigo + '">QR</button><button class="mini" data-lista="' + c.codigo + '">Lista</button><button class="mini perigo" data-del="' + c.codigo + '">✕</button></div></div>'; }).join('') : vazio('✅', 'Nenhum código ainda', 'Crie o primeiro código de presença.')) + '</div>';
      document.getElementById('ckCriar').onclick = function () { var cod = val('ckCod').trim().toUpperCase(); if (cod.length < 3) { UI.toast('Código muito curto.'); return; } DB.Tabela.inserir('ibnm_checkin_codigos', { codigo: cod, titulo: val('ckTit').trim(), data: UI.hojeISO() }).then(function () { UI.toast('Código criado!'); recarregarAba(); }).catch(function (e) { UI.toast(e.message); }); };
      UI.$$('[data-qr]', corpo).forEach(function (b) { b.onclick = function () { var cod = b.getAttribute('data-qr'), url = CFG.URL_APP + '#/checkin/' + cod; UI.abrirFolha({ caixa: true, titulo: 'Presença: ' + cod, html: '<div class="txt-c"><div class="pix-qr" style="margin:0 auto">' + (window.IBNM.PIX.qrSvg(url, { tamanho: 240 })) + '</div><div style="font-size:2rem;font-weight:900;letter-spacing:.2em;margin:10px 0">' + cod + '</div><p class="small">Aponte a câmera ou digite o código no app.</p><button class="btn btn-sec" id="ckImp">🖨️ Imprimir</button></div>', montar: function () { document.getElementById('ckImp').onclick = function () { window.IBNM.Financeiro.imprimir('Presença ' + cod, '<div style="text-align:center"><h2>' + UI.esc(cfg().nome || CFG.NOME) + '</h2><h3>Marque sua presença</h3>' + window.IBNM.PIX.qrSvg(url, { tamanho: 320 }) + '<p style="font-size:3rem;font-weight:900;letter-spacing:.2em">' + cod + '</p><p>Abra o app › Mais › Marcar presença</p></div>'); }; } }); }; });
      UI.$$('[data-lista]', corpo).forEach(function (b) { b.onclick = function () { var cod = b.getAttribute('data-lista'), l = pres.filter(function (p) { return p.codigo === cod; }); UI.abrirFolha({ titulo: 'Presentes — ' + cod, sub: l.length + ' pessoas', html: '<div class="adm-lista">' + l.map(function (p) { return '<div class="adm-item"><div class="tx"><b>' + UI.esc(p.nome || 'Membro') + '</b><small>' + new Date(p.criado_em).toLocaleTimeString('pt-BR').slice(0, 5) + '</small></div></div>'; }).join('') + '</div>' }); }; });
      UI.$$('[data-del]', corpo).forEach(function (b) { b.onclick = function () { UI.confirmar('Excluir código?', 'As presenças registradas também são apagadas.', 'Excluir', true).then(function (ok) { if (ok) DB.Tabela.apagar('ibnm_checkin_codigos', { codigo: 'eq.' + b.getAttribute('data-del') }).then(recarregarAba); }); }; });
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }
  function gerarCodigo() { var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = ''; for (var i = 0; i < 4; i++) c += s[Math.floor(Math.random() * s.length)]; return c; }

  function abaDocumentos(corpo) {
    var TIPOS = [['certificado_batismo', 'Certificado de batismo'], ['certificado_apresentacao', 'Certificado de apresentação de criança'], ['declaracao', 'Declaração de membro']];
    crud(corpo, {
      tabela: 'ibnm_documentos', novo: 'Emitir documento', vazio: ['📜', 'Nenhum documento emitido', 'Certificados e declarações ficam registrados aqui.'], busca: true,
      linha: function (d) { var t = TIPOS.filter(function (x) { return x[0] === d.tipo; })[0]; return { t: UI.esc(d.nome), s: (t ? t[1] : d.tipo) + ' • ' + UI.dataBR(d.criado_em), extras: '<button class="mini" data-imp="' + d.id + '">🖨️</button>' }; },
      form: function (d) { var x = d.dados || {}; return selecao('dcTipo', 'Tipo', d.tipo || 'certificado_batismo', TIPOS) + campo('dcNome', 'Nome da pessoa', d.nome) + '<div class="linha">' + campo('dcData', 'Data do ato', dataInput(x.data) || UI.hojeISO(), 'date') + campo('dcLocal', 'Local', x.local || (cfg().cidade || '')) + '</div>' + campo('dcPais', 'Pais (para apresentação)', x.pais) + campo('dcOficiante', 'Pastor oficiante', x.oficiante || cfg().pastor) + area('dcTexto', 'Texto adicional (opcional)', d.texto, '', 70); },
      ler: function () { var d = { tipo: val('dcTipo'), nome: val('dcNome').trim(), texto: val('dcTexto').trim(), dados: { data: val('dcData'), local: val('dcLocal').trim(), pais: val('dcPais').trim(), oficiante: val('dcOficiante').trim() } }; exigir(d, 'nome', 'Informe o nome.'); return d; },
      aposSalvar: function (salvo, dados) { imprimirDocumento(Object.assign({}, salvo || {}, dados)); },
      montarLista: function (raiz, lista) { UI.$$('[data-imp]', raiz).forEach(function (b) { b.onclick = function () { imprimirDocumento(lista.filter(function (x) { return x.id === b.getAttribute('data-imp'); })[0]); }; }); }
    });
  }
  function imprimirDocumento(d) {
    var c = cfg(), x = d.dados || {}, corpo = '';
    var cab = '<div style="text-align:center"><h2>' + UI.esc(c.nome || CFG.NOME) + '</h2>' + (c.cnpj ? '<p>CNPJ ' + UI.esc(c.cnpj) + '</p>' : '') + '</div>';
    if (d.tipo === 'certificado_batismo') corpo = '<h3 style="text-align:center;font-size:1.6rem">Certificado de Batismo</h3><p style="font-size:1.1rem;text-align:center">Certificamos que <b>' + UI.esc(d.nome) + '</b> foi batizado(a) em nome do Pai, do Filho e do Espírito Santo, mediante confissão pública de fé em Jesus Cristo, no dia <b>' + UI.dataLonga(x.data) + '</b>' + (x.local ? ', em ' + UI.esc(x.local) : '') + '.</p><p style="text-align:center;font-style:italic">"Portanto, ide, fazei discípulos de todas as nações, batizando-os em nome do Pai, e do Filho, e do Espírito Santo." — Mateus 28:19</p>';
    else if (d.tipo === 'certificado_apresentacao') corpo = '<h3 style="text-align:center;font-size:1.6rem">Certificado de Apresentação</h3><p style="font-size:1.1rem;text-align:center">Certificamos que a criança <b>' + UI.esc(d.nome) + '</b>' + (x.pais ? ', filho(a) de <b>' + UI.esc(x.pais) + '</b>,' : '') + ' foi apresentada ao Senhor nesta igreja no dia <b>' + UI.dataLonga(x.data) + '</b>.</p><p style="text-align:center;font-style:italic">"Deixai vir a mim os pequeninos, porque dos tais é o Reino de Deus." — Marcos 10:14</p>';
    else corpo = '<h3 style="text-align:center">Declaração</h3><p style="font-size:1.05rem">Declaramos, para os devidos fins, que <b>' + UI.esc(d.nome) + '</b> é membro desta igreja, em plena comunhão, participando regularmente das atividades.</p>';
    if (d.texto) corpo += '<p>' + UI.esc(d.texto) + '</p>';
    corpo += '<p style="text-align:right;margin-top:30px">' + UI.esc(x.local || c.cidade || '') + ', ' + UI.dataLonga(UI.hojeISO()) + '</p><div class="assin"><div>' + UI.esc(x.oficiante || c.pastor || 'Pastor') + '<br>Pastor</div><div>Secretaria</div></div>';
    window.IBNM.Financeiro.imprimir(d.nome, cab + corpo);
  }

  /* ============================================================
     FINANCEIRO: campanhas e transparência
     ============================================================ */
  function abaCampanhas(corpo) {
    crud(corpo, {
      tabela: 'ibnm_campanhas', ordem: 'ativa.desc,criado_em.desc', novo: 'Criar campanha', vazio: ['🎯', 'Nenhuma campanha', 'Ex.: Missões, reforma do templo, cesta básica.'],
      aviso: 'O valor <b>arrecadado</b> você atualiza aqui conforme confirma as ofertas (na aba Ofertas, as com "Campanha:" na observação).',
      linha: function (c) { return { t: UI.esc(c.titulo), s: UI.money(c.arrecadado || 0) + (c.meta ? ' de ' + UI.money(c.meta) : '') + ' • ' + (c.ativa ? '<span class="badge-on">ativa</span>' : '<span class="badge-off">encerrada</span>') }; },
      form: function (c) { return campo('cpTitulo', 'Título', c.titulo) + area('cpDesc', 'Descrição', c.descricao, '', 90) + '<div class="linha">' + campo('cpMeta', 'Meta (R$)', c.meta || '', 'number', 'step="0.01"') + campo('cpArr', 'Arrecadado (R$)', c.arrecadado || 0, 'number', 'step="0.01"') + '</div><div class="linha">' + campo('cpIni', 'Início', dataInput(c.inicio) || UI.hojeISO(), 'date') + campo('cpFim', 'Fim', dataInput(c.fim), 'date') + '</div>' + campoImagem('cpImg', 'Imagem', c.imagem, 'igreja-publico', 'campanhas') + ligaSwitch('cpAtiva', 'Ativa (aparece no app)', '', c.ativa !== false); },
      ler: function () { var d = { titulo: val('cpTitulo').trim(), descricao: val('cpDesc').trim(), meta: Number(val('cpMeta')) || 0, arrecadado: Number(val('cpArr')) || 0, inicio: val('cpIni') || null, fim: val('cpFim') || null, imagem: val('cpImg').trim(), ativa: val('cpAtiva') }; exigir(d, 'titulo', 'Dê um título.'); return d; }
    });
  }
  function abaTransparencia(corpo) {
    crud(corpo, {
      tabela: 'ibnm_transparencia', ordem: 'mes.desc', novo: 'Publicar mês', vazio: ['📊', 'Nenhum mês publicado', 'Publique o resumo de entradas e saídas.'],
      linha: function (t) { var d = UI.deISO(t.mes); return { t: UI.capitalizar(UI.MESES[d.getMonth()]) + '/' + d.getFullYear(), s: 'Entradas ' + UI.money(t.entradas) + ' • Saídas ' + UI.money(t.saidas) + ' • ' + (t.publicado ? '<span class="badge-on">publicado</span>' : '<span class="badge-off">oculto</span>') }; },
      form: function (t) { var m = t.mes ? String(t.mes).slice(0, 7) : new Date().toISOString().slice(0, 7); return campo('trMes', 'Mês', m, 'month') + '<div class="linha">' + campo('trEnt', 'Entradas (R$)', t.entradas || '', 'number', 'step="0.01"') + campo('trSai', 'Saídas (R$)', t.saidas || '', 'number', 'step="0.01"') + '</div>' + area('trDesc', 'Resumo (pode usar - listas e **negrito**)', t.descricao, '', 110) + campoImagem('trArq', 'Relatório completo (PDF/imagem)', t.arquivo, 'igreja-publico', 'transparencia') + ligaSwitch('trPub', 'Publicado', '', t.publicado !== false); },
      ler: function () { var m = val('trMes'); if (!m) throw new Error('Informe o mês.'); return { mes: m + '-01', entradas: Number(val('trEnt')) || 0, saidas: Number(val('trSai')) || 0, descricao: val('trDesc').trim(), arquivo: val('trArq').trim(), publicado: val('trPub') }; }
    });
  }

  /* ============================================================
     NOTIFICAÇÕES (push)
     ============================================================ */
  function abaPush(corpo) {
    Promise.all([DB.Tabela.listar('ibnm_notificacoes', { ordem: 'criado_em.desc', limite: 30 }), DB.Tabela.listar('ibnm_push_assinaturas', { select: 'endpoint,user_id,prefs', limite: 5000 }).catch(function () { return []; })]).then(function (r) {
      var hist = r[0], subs = r[1];
      var TELAS = [['#/inicio', 'Tela inicial'], ['#/devocional', 'Devocional'], ['#/agenda', 'Agenda'], ['#/aovivo', 'Ao vivo'], ['#/oracao', 'Oração'], ['#/oferta', 'Ofertar'], ['#/campanhas', 'Campanhas'], ['#/testemunhos', 'Testemunhos'], ['#/enquetes', 'Enquetes'], ['#/escalas', 'Escalas'], ['#/radio', 'Rádio'], ['#/novidades', 'Novidades']];
      corpo.innerHTML = '<div class="grid2 mb14"><div class="card kpi"><small>Celulares com notificação</small><b>' + subs.length + '</b></div><div class="card kpi"><small>Com conta no app</small><b>' + subs.filter(function (s) { return s.user_id; }).length + '</b></div></div>' +
        '<div class="card"><b>Enviar notificação</b>' + campo('pnTitulo', 'Título', '', 'text', 'maxlength="60" placeholder="Ex.: Culto hoje às 19h"') + area('pnCorpo', 'Mensagem', '', '', 70) + selecao('pnLink', 'Ao tocar, abrir', '#/inicio', TELAS) +
        selecao('pnTema', 'Assunto (respeita a escolha de cada pessoa)', 'avisos', [['avisos', '📌 Avisos'], ['devocional', '📖 Devocional'], ['eventos', '🗓️ Eventos'], ['oracao', '🙏 Oração/testemunhos'], ['radio', '📻 Rádio']]) +
        selecao('pnPub', 'Para quem', 'todos', [['todos', 'Todos os aparelhos'], ['membros', 'Só quem tem conta']]) +
        '<button class="btn btn-primario btn-bloco" id="pnEnviar">🔔 Enviar agora</button><div id="pnMsg"></div></div>' +
        '<h3 class="sec-titulo mb10 mt14">Enviadas</h3><div class="adm-lista">' + (hist.length ? hist.map(function (n) { return '<div class="adm-item"><div class="tx"><b>' + UI.esc(n.titulo) + '</b><small>' + UI.esc(n.corpo) + ' • ' + UI.tempoRelativo(n.criado_em) + ' • ' + (n.enviados || 0) + ' entregues</small></div></div>'; }).join('') : '<div class="small">Nenhuma notificação enviada ainda.</div>') + '</div>';
      document.getElementById('pnEnviar').onclick = function () {
        var b = this, msg = document.getElementById('pnMsg'), t = val('pnTitulo').trim(), c = val('pnCorpo').trim();
        if (!t || !c) { msg.innerHTML = '<div class="msg-erro">Preencha título e mensagem.</div>'; return; }
        UI.confirmar('Enviar para ' + subs.length + ' aparelho(s)?', '"' + t + '"', 'Enviar').then(function (ok) {
          if (!ok) return;
          b.disabled = true; b.textContent = 'Enviando…';
          DB.funcao('ibnm-push', { titulo: t, corpo: c, link: val('pnLink'), tema: val('pnTema'), publico: val('pnPub') }).then(function (r) {
            msg.innerHTML = '<div class="msg-ok">Enviada para ' + ((r && r.enviados) || 0) + ' aparelho(s)' + (r && r.falhas ? ' (' + r.falhas + ' falharam)' : '') + '.</div>';
            b.disabled = false; b.textContent = '🔔 Enviar agora'; setTimeout(recarregarAba, 1200);
          }).catch(function (e) { msg.innerHTML = '<div class="msg-erro">' + UI.esc(e.message || 'Falha ao enviar. A função ibnm-push está publicada?') + '</div>'; b.disabled = false; b.textContent = '🔔 Enviar agora'; });
        });
      };
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }

  /* ============================================================
     PERMISSÕES POR ÁREA (só ADM)
     ============================================================ */
  function abaPermissoes(corpo) {
    Promise.all([DB.Tabela.listar('ibnm_secoes', { ordem: 'ordem.asc' }), DB.Tabela.listar('ibnm_secao_adms', { limite: 2000 }), DB.Tabela.listar('ibnm_perfis', { ordem: 'nome.asc', limite: 1000, select: 'id,nome,email,is_adm' })]).then(function (r) {
      var secoes = r[0], adms = r[1], perfis = r[2], porSecao = {}; adms.forEach(function (a) { (porSecao[a.secao_id] = porSecao[a.secao_id] || []).push(a.user_id); });
      var nome = function (id) { var p = perfis.filter(function (x) { return x.id === id; })[0]; return p ? p.nome : id.slice(0, 8); };
      corpo.innerHTML = '<div class="adm-aviso">Dê a cada líder acesso só à sua área. Quem é <b>ADM</b> (aba Membros) tem acesso a tudo.</div>' +
        secoes.filter(function (s) { return s.tipo === 'painel' || s.chave === 'ebd'; }).map(function (s) {
          var ids = porSecao[s.id] || [];
          return '<div class="card mt14"><b>' + s.icone + ' ' + UI.esc(s.nome) + '</b><div class="small">' + UI.esc(s.descricao) + '</div><div class="escala-pessoas mt6">' + ids.map(function (id) { return '<span class="pessoa ok">' + UI.esc(nome(id)) + ' <button class="mini perigo" data-rem="' + s.id + '|' + id + '" style="padding:0 5px">✕</button></span>'; }).join('') + (ids.length ? '' : '<span class="small">ninguém ainda</span>') + '</div>' +
            '<div class="linha mt10" style="gap:8px"><select data-sel="' + s.id + '" style="flex:1"><option value="">Adicionar pessoa…</option>' + perfis.filter(function (p) { return !p.is_adm && ids.indexOf(p.id) < 0; }).map(function (p) { return '<option value="' + p.id + '">' + UI.esc(p.nome || p.email) + '</option>'; }).join('') + '</select></div></div>';
        }).join('');
      UI.$$('[data-sel]', corpo).forEach(function (sel) { sel.onchange = function () { if (!sel.value) return; DB.Tabela.inserir('ibnm_secao_adms', { secao_id: sel.getAttribute('data-sel'), user_id: sel.value, concedido_por: Auth.usuario().id }).then(function () { UI.toast('Acesso concedido.'); recarregarAba(); }).catch(function (e) { UI.toast(e.message); }); }; });
      UI.$$('[data-rem]', corpo).forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-rem').split('|'); DB.Tabela.apagar('ibnm_secao_adms', { secao_id: 'eq.' + p[0], user_id: 'eq.' + p[1] }).then(function () { UI.toast('Acesso removido.'); recarregarAba(); }); }; });
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }

  /* ============================================================
     ERROS DO APP (só ADM)
     ============================================================ */
  function abaErros(corpo) {
    DB.Tabela.listar('ibnm_erros', { ordem: 'criado_em.desc', limite: 100 }).then(function (l) {
      corpo.innerHTML = '<div class="adm-aviso">Erros que aconteceram nos celulares dos membros. Ajudam a consertar o app. <button class="mini" id="erLimpar">Limpar tudo</button></div><div class="adm-lista mt14">' +
        (l.length ? l.map(function (e) { return '<div class="adm-item" style="flex-direction:column;align-items:stretch"><div class="tx"><b>' + UI.esc(e.mensagem) + '</b><small>' + UI.esc(e.tela || '') + ' • v' + UI.esc(e.versao || '') + ' • ' + UI.tempoRelativo(e.criado_em) + '</small></div><details><summary class="small">detalhes</summary><pre class="small" style="white-space:pre-wrap">' + UI.esc((e.pilha || '') + '\n' + (e.aparelho || '')) + '</pre></details></div>'; }).join('') : vazio('🎉', 'Nenhum erro registrado', 'Tudo funcionando bem.')) + '</div>';
      document.getElementById('erLimpar').onclick = function () { UI.confirmar('Apagar todos os registros?', '', 'Apagar', true).then(function (ok) { if (ok) DB.Tabela.apagar('ibnm_erros', { id: 'gt.0' }).then(recarregarAba); }); };
    }).catch(function (e) { corpo.innerHTML = '<div class="msg-erro">' + UI.esc(e.message) + '</div>'; });
  }

  /* ============================================================
     REGISTRO DAS ABAS — [id, rótulo, área necessária, função]
     ============================================================ */
  window.IBNM.AdminAbas = [
    ['painel', '📊 Visão geral', ['secretaria', 'financeiro'], abaPainel],
    ['aovivo', '🔴 Ao vivo e pastor', ['igreja'], abaAoVivo],
    ['testemunhos', '🌟 Testemunhos', ['comunidade'], abaTestemunhos],
    ['galeria', '📷 Galeria', ['comunidade'], abaGaleria],
    ['enquetes', '📊 Enquetes', ['comunidade'], abaEnquetes],
    ['grupos', '🤝 Grupos', ['ministerios'], abaGrupos],
    ['escalas', '📋 Escalas', ['ministerios'], abaEscalas],
    ['louvor', '🎵 Louvor', ['ministerios'], abaLouvor],
    ['setlists', '🎼 Repertórios', ['ministerios'], abaSetlists],
    ['pessoas', '🗂️ Pessoas e visitantes', ['secretaria'], abaPessoas],
    ['inscricoes', '📝 Inscrições', ['secretaria'], abaInscricoes],
    ['presenca', '✅ Presença', ['secretaria'], abaPresenca],
    ['documentos', '📜 Documentos', ['secretaria'], abaDocumentos],
    ['campanhas', '🎯 Campanhas', ['financeiro'], abaCampanhas],
    ['transparencia', '📈 Transparência', ['financeiro'], abaTransparencia],
    ['push', '🔔 Notificações', ['push'], abaPush],
    ['permissoes', '🧩 Permissões', ['adm'], abaPermissoes],
    ['erros', '🐞 Erros do app', ['adm'], abaErros]
  ];
})();

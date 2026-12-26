/* Teste automatizado do app (sem navegador).
   Uso:  node testes/testar.js       (precisa do jsdom instalado) */
const fs = require('fs');
const path = require('path');
function carregarJsdom() {
  const tentativas = [process.env.JSDOM, 'jsdom', '/tmp/jsdomtest/node_modules/jsdom'].filter(Boolean);
  for (const caminho of tentativas) {
    try { return require(caminho); } catch (e) {}
  }
  console.log('Instale o jsdom para rodar os testes:  npm install jsdom');
  process.exit(1);
}
const { JSDOM } = carregarJsdom();

const RAIZ = path.join(__dirname, '..');
const pasta = (f) => path.join(RAIZ, f);
let falhas = 0;
let RADIO_ON = false;

function ok(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else { falhas++; console.log('  ✗ ' + msg); }
}

const CONFIG = {
  nome: 'Igreja Batista em Nova Metrópole', sigla: 'IBNM', pastor: 'Pastor Teste',
  endereco: 'Rua das Flores', numero: '100', bairro: 'Nova Metrópole', cidade: 'Caucaia', uf: 'CE', cep: '61600-000',
  telefone: '(85) 3333-4444', whatsapp: '85999998888', email: 'contato@ibnm.com',
  boas_vindas: 'Que bom ter você aqui!',
  horarios: [{ dia: 'Domingo', hora: '18:00', titulo: 'Culto de Celebração' }],
  links: { instagram: 'https://instagram.com/ibnm', youtube: 'https://youtube.com/@ibnm', facebook: '', site: '', maps: '' },
  pix: { chave: '85999998888', tipo: 'telefone', nome: 'IGREJA BATISTA EM NOVA METROPOLE', cidade: 'CAUCAIA', mensagem: 'Oferte com alegria' },
  oferta: { ativa: true, tipos: ['Dízimo', 'Oferta'], texto: 'Escolha o valor' },
  radio: { ativa: false, modo: 'automatica', ao_vivo: false, nome: 'Rádio IBNM', slogan: 'Louvor 24h', url: '', capa: '', mensagem: 'Ouça', fuso: 'America/Fortaleza', playlist_padrao: '' }
};

// ---- dados de rádio para os testes ----
const MUSICAS = [
  { id: 'm1', titulo: 'Música A', artista: 'Cantor 1', categoria: 'louvor', duracao_seg: 100, url: 'https://x/a.mp3', ativo: true },
  { id: 'm2', titulo: 'Música B', artista: 'Cantor 2', categoria: 'hino', duracao_seg: 200, url: 'https://x/b.mp3', ativo: true },
  { id: 'm3', titulo: 'Música C', artista: 'Cantor 3', categoria: 'louvor', duracao_seg: 300, url: 'https://x/c.mp3', ativo: true },
  { id: 'm4', titulo: 'Oculta', artista: '', categoria: 'louvor', duracao_seg: 50, url: 'https://x/d.mp3', ativo: false }
];
const PLAYLISTS = [
  { id: 'p1', nome: 'Manhã', embaralhar: false, ativa: true },
  { id: 'p2', nome: 'Noite', embaralhar: true, ativa: true }
];
const ITENS = [
  { id: 'i1', playlist_id: 'p1', musica_id: 'm1', ordem: 1, criado_em: '2026-01-01' },
  { id: 'i2', playlist_id: 'p1', musica_id: 'm2', ordem: 2, criado_em: '2026-01-01' },
  { id: 'i3', playlist_id: 'p1', musica_id: 'm3', ordem: 3, criado_em: '2026-01-01' },
  { id: 'i4', playlist_id: 'p2', musica_id: 'm3', ordem: 1, criado_em: '2026-01-01' },
  { id: 'i5', playlist_id: 'p2', musica_id: 'm1', ordem: 2, criado_em: '2026-01-01' },
  { id: 'i6', playlist_id: 'p2', musica_id: 'm2', ordem: 3, criado_em: '2026-01-01' }
];
const GRADE = [
  { id: 'g1', titulo: 'Louvores da manhã', locutor: 'Irmã Ana', dia_semana: null, hora_ini: '06:00:00', hora_fim: '12:00:00', playlist_id: 'p1', ativo: true },
  { id: 'g2', titulo: 'Culto de domingo', locutor: '', dia_semana: 0, hora_ini: '08:00:00', hora_fim: '10:00:00', playlist_id: 'p2', ativo: true },
  { id: 'g3', titulo: 'Madrugada', locutor: '', dia_semana: null, hora_ini: '22:00:00', hora_fim: '02:00:00', playlist_id: 'p2', ativo: true }
];

const hoje = new Date();
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const perfil = {
  id: '11111111-1111-1111-1111-111111111111', nome: 'Maria da Silva', email: 'maria@teste.com',
  telefone: '85988887777', nascimento: '1990-05-04', casamento: null, endereco: '', numero: '', bairro: '', cidade: '',
  cep: '', foto_url: '', is_adm: true, origem: 'email'
};

function resposta(dados, status) {
  return Promise.resolve({
    ok: (status || 200) < 400,
    status: status || 200,
    text: () => Promise.resolve(JSON.stringify(dados)),
    json: () => Promise.resolve(dados)
  });
}

function mockFetch(url, opcoes) {
  const u = String(url);
  if (u.includes('/auth/v1/user')) return resposta({ id: perfil.id, email: perfil.email, user_metadata: { nome: perfil.nome } });
  if (u.includes('/auth/v1/token')) return resposta({ access_token: 'fake', refresh_token: 'r', expires_in: 3600, user: { id: perfil.id, email: perfil.email } });
  if (u.includes('/rest/v1/rpc/ibnm_aniversariantes')) return resposta([{ id: perfil.id, nome: perfil.nome, dia: 4, foto: '' }]);
  if (u.includes('/rest/v1/rpc/ibnm_radio_batida')) return resposta(4);
  if (u.includes('/rest/v1/rpc/ibnm_radio_contagem')) return resposta(3);
  if (u.includes('/rest/v1/rpc/ibnm_radio_tocou')) return resposta(null);
  if (u.includes('/rest/v1/rpc/ibnm_radio_stats')) return resposta({ ouvintes_agora: 3, reproducoes_hoje: 12, reproducoes_7d: 80, pedidos_pendentes: 1, musicas: 4, playlists: 2, top: [{ titulo: 'Música A', artista: 'Cantor 1', total: 9 }] });
  if (u.includes('/rest/v1/ibnm_radio_musicas')) return resposta(MUSICAS);
  if (u.includes('/rest/v1/ibnm_radio_playlists')) return resposta(PLAYLISTS);
  if (u.includes('/rest/v1/ibnm_radio_playlist_itens')) return resposta(ITENS);
  if (u.includes('/rest/v1/ibnm_radio_grade')) return resposta(GRADE);
  if (u.includes('/rest/v1/ibnm_radio_pedidos')) return resposta([{ id: 'r1', nome: 'Maria', musica: 'Grande é o Senhor', mensagem: 'Para minha mãe', status: 'pendente', criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_config')) return resposta([{ chave: 'igreja', valor: RADIO_ON ? Object.assign({}, CONFIG, { radio: Object.assign({}, CONFIG.radio, { ativa: true }) }) : CONFIG }]);
  if (u.includes('/rest/v1/ibnm_devocionais')) return resposta([{
    id: 'd1', data: iso(hoje), titulo: 'A esperança que não decepciona',
    versiculo: 'Os que esperam no Senhor renovarão as suas forças.', referencia: 'Isaías 40:31',
    texto: 'Texto do devocional de hoje.', autor: 'Pastor Teste', publicado: true
  }]);
  if (u.includes('/rest/v1/ibnm_eventos')) return resposta([
    { id: 'e1', titulo: 'Culto de Celebração', descricao: 'Venha adorar', categoria: 'culto', recorrente: true, dia_semana: 0, hora: '18:00', local: 'Templo', publicado: true },
    { id: 'e2', titulo: 'Culto de Ensino', descricao: 'Estudo bíblico', categoria: 'culto', recorrente: true, dia_semana: 3, hora: '19:30', local: 'Templo', publicado: true },
    { id: 'e3', titulo: 'Congresso de Missões', descricao: 'Especial', categoria: 'especial', recorrente: false, data: iso(new Date(hoje.getTime() + 5 * 864e5)), hora: '20:00', local: 'Templo', publicado: true }
  ]);
  if (u.includes('/rest/v1/ibnm_palavras')) return resposta([{ id: 'p1', titulo: 'Uma igreja que cuida', autor: 'Pastor Teste', resumo: 'Resumo', texto: 'Texto', data: iso(hoje), publicado: true }]);
  if (u.includes('/rest/v1/ibnm_avisos')) return resposta([{ id: 'a1', titulo: 'Aviso de teste', texto: 'Conteúdo do aviso', urgencia: 'importante' }]);
  if (u.includes('/rest/v1/rpc/ibnm_minhas_secoes')) return resposta(['conteudo', 'comunidade', 'ministerios', 'secretaria', 'financeiro', 'push', 'ebd']);
  if (u.includes('/rest/v1/rpc/ibnm_dashboard')) return resposta({ membros: 4, novos_mes: 1, aniversariantes_mes: 2, oracoes_abertas: 1, ofertas_mes: 150, ofertas_pendentes: 1, presencas_semana: 10, push: 3, testemunhos_pendentes: 1, inscricoes_abertas: 2 });
  if (u.includes('/rest/v1/rpc/ibnm_enquete_resultado')) return resposta([{ opcao: 0, votos: 3 }, { opcao: 1, votos: 1 }]);
  if (u.includes('/rest/v1/rpc/ibnm_inscritos')) return resposta(2);
  if (u.includes('/rest/v1/rpc/ibnm_fazer_checkin')) return resposta({ ok: true, titulo: 'Culto de teste' });
  if (u.includes('/rest/v1/rpc/ibnm_membros_resumo')) return resposta([{ id: perfil.id, nome: perfil.nome, foto: '', ministerio: '' }]);
  if (u.includes('/rest/v1/ibnm_secoes')) return resposta([{ id: 's1', chave: 'conteudo', nome: 'Conteúdo', icone: '📝', descricao: '', tipo: 'painel', ordem: 10 }]);
  if (u.includes('/rest/v1/ibnm_secao_adms')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_testemunhos')) return resposta([{ id: 't1', user_id: 'x', nome: 'João', titulo: 'Cura', texto: 'Deus me curou', imagem: '', anonimo: false, status: 'aprovado', criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_albuns')) return resposta([{ id: 'al1', titulo: 'Batismo 2026', descricao: '', data: iso(hoje), capa: '', publicado: true }]);
  if (u.includes('/rest/v1/ibnm_fotos')) return resposta([{ id: 'f1', album_id: 'al1', url: 'https://x/f1.jpg', legenda: 'Foto 1', ordem: 0 }]);
  if (u.includes('/rest/v1/ibnm_enquetes')) return resposta([{ id: 'en1', pergunta: 'Melhor horário do culto?', opcoes: ['18h', '19h'], ativa: true, encerra_em: null, criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_enquete_votos')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_grupos')) return resposta([{ id: 'g1', nome: 'Louvor', tipo: 'ministerio', descricao: 'Equipe de louvor', lider_nome: 'Ana', lider_id: null, whatsapp: '', dia_semana: 4, hora: '19:30', local: 'Templo', imagem: '', icone: '🎵', ativo: true, ordem: 1 }]);
  if (u.includes('/rest/v1/ibnm_grupo_membros')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_escalas')) return resposta([{ id: 'es1', grupo_id: 'g1', titulo: 'Culto de domingo', data: iso(new Date(hoje.getTime() + 2 * 864e5)), hora: '18:00', observacao: '', publicado: true }]);
  if (u.includes('/rest/v1/ibnm_escala_pessoas')) return resposta([{ id: 'ep1', escala_id: 'es1', user_id: perfil.id, nome: perfil.nome, funcao: 'Vocal', confirmado: false, pediu_troca: false }]);
  if (u.includes('/rest/v1/ibnm_louvor')) return resposta([{ id: 'm1', titulo: 'Grande é o Senhor', artista: 'Adhemar', tom: 'G', categoria: 'adoração', letra: 'Grande é o Senhor', cifra: 'G  D\nGrande', youtube: '', ativo: true }]);
  if (u.includes('/rest/v1/ibnm_setlists')) return resposta([{ id: 'sl1', data: iso(hoje), titulo: 'Culto', itens: [{ id: 'm1', titulo: 'Grande é o Senhor', tom: 'G' }] }]);
  if (u.includes('/rest/v1/ibnm_inscricoes')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_presencas')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_checkin_codigos')) return resposta([{ codigo: 'ABCD', titulo: 'Culto', data: iso(hoje) }]);
  if (u.includes('/rest/v1/ibnm_pessoas')) return resposta([{ id: 'ps1', nome: 'Visitante Teste', telefone: '', situacao: 'visitante', como_conheceu: '', etapas: {}, criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_documentos')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_campanhas')) return resposta([{ id: 'cp1', titulo: 'Missões 2026', descricao: 'Vamos juntos', meta: 1000, arrecadado: 250, imagem: '', inicio: iso(hoje), fim: null, ativa: true, criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_transparencia')) return resposta([{ id: 'tr1', mes: iso(hoje).slice(0, 7) + '-01', entradas: 5000, saidas: 4200, descricao: '', arquivo: '', publicado: true }]);
  if (u.includes('/rest/v1/ibnm_notificacoes')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_push_assinaturas')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_favoritos') || u.includes('/rest/v1/ibnm_anotacoes') || u.includes('/rest/v1/ibnm_leitura') || u.includes('/rest/v1/ibnm_erros') || u.includes('/rest/v1/ibnm_oracao_apoios')) return resposta([]);
  if (u.includes('/biblia/livros.json')) return resposta(JSON.parse(fs.readFileSync(pasta('biblia/livros.json'), 'utf8')));
  if (u.match(/\/biblia\/[\w]+\.json/)) { const ab = u.match(/\/biblia\/([\w]+)\.json/)[1]; return resposta(JSON.parse(fs.readFileSync(pasta('biblia/' + ab + '.json'), 'utf8'))); }
  if (u.includes('/rest/v1/ibnm_oracoes')) return resposta([{ id: 'o1', user_id: perfil.id, nome: perfil.nome, pedido: 'Pela minha família', privado: false, anonimo: false, apoios: 2, status: 'orando', resposta: '', testemunho: '', criado_em: new Date().toISOString() }]);
  if (u.includes('/rest/v1/ibnm_ofertas')) return resposta([]);
  if (u.includes('/rest/v1/ibnm_perfis')) return resposta(opcoes && opcoes.method === 'GET' ? [perfil] : [perfil]);
  return resposta([]);
}

function criarApp(logado, radioLigada) {
  let html = fs.readFileSync(pasta('index.html'), 'utf8');
  html = html.replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, {
    url: 'http://localhost:8080/app-igreja/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.fetch = mockFetch;
  w.HTMLMediaElement.prototype.play = function () { this._tocando = true; return Promise.resolve(); };
  w.HTMLMediaElement.prototype.pause = function () { this._tocando = false; };
  w.HTMLMediaElement.prototype.load = function () {};
  w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  w.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  if (radioLigada) {
    w.localStorage.setItem('ibnm.cache.config', JSON.stringify({ em: Date.now(), dados: Object.assign({}, CONFIG, { radio: Object.assign({}, CONFIG.radio, { ativa: true }) }) }));
  }
  if (logado) {
    w.localStorage.setItem('ibnm.sessao.v1', JSON.stringify({ access_token: 'fake', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: perfil.id, email: perfil.email } }));
    w.localStorage.setItem('ibnm.perfil.v1', JSON.stringify(perfil));
  }
  w.localStorage.setItem('ibnm.boasvindas', '1');
  w.localStorage.setItem('ibnm.novidades.visto', String(Date.now()));
  ['vendor/qrcode.js', 'js/config.js', 'js/db.js', 'js/pix.js', 'js/ui.js', 'js/views.js', 'js/radio.js', 'js/admin.js', 'js/admin-radio.js', 'js/admin-extra.js', 'js/biblia.js', 'js/comunidade.js', 'js/ministerios.js', 'js/financeiro.js', 'js/extras.js', 'js/app.js']
    .forEach((f) => w.eval(fs.readFileSync(pasta(f), 'utf8')));
  return w;
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms || 60));

(async () => {
  console.log('\n== 1. PIX (código copia e cola) ==');
  {
    const w = criarApp(false);
    const PIX = w.IBNM.PIX;
    ok(PIX.crc16('123456789') === '29B1', 'CRC16 confere com o padrão (29B1)');
    const p = PIX.montarPayload({ chave: '85999998888', tipo: 'telefone', nome: 'Igreja Batista', cidade: 'Caucaia' });
    ok(p.startsWith('00020126'), 'payload começa com o indicador PIX');
    ok(p.includes('br.gov.bcb.pix'), 'contém o GUI do PIX');
    ok(p.includes('+5585999998888'), 'telefone normalizado com +55');
    ok(p.slice(-4) === PIX.crc16(p.slice(0, -4)), 'CRC do payload está correto');
    ok(p.includes('5303986'), 'moeda BRL (986)');
    ok(p.includes('5802BR'), 'país BR');
    const qr = PIX.qrSvg(p);
    ok(qr.indexOf('<svg') === 0 && qr.length > 500, 'QR Code gerado em SVG');
    ok(PIX.validar('', 'telefone') !== '', 'validação avisa chave vazia');
    ok(PIX.validar('85999998888', 'telefone') === '', 'validação aceita telefone');
    ok(PIX.validar('1234', 'cpf') !== '', 'validação recusa CPF curto');
    await espera(80);
    ok(w.document.querySelector('#tela').textContent.indexOf('Devocional do dia') >= 0, 'tela inicial mostra devocional');
  }

  console.log('\n== 2. Visitante (sem login) ==');
  {
    const w = criarApp(false);
    await espera(150);
    const doc = w.document;
    ok(!!doc.querySelector('#saudacao').textContent.match(/Bom dia|Boa tarde|Boa noite/), 'saudação pelo horário');
    ok(doc.querySelectorAll('#menu button').length === 5, 'menu inferior tem 5 itens');
    ok(doc.querySelector('#topoIgreja').textContent.includes('Nova Metrópole'), 'nome da igreja no topo');
    ok(!!doc.querySelector('#btnOfertar'), 'botão de oferta na barra superior');
    ok(doc.querySelector('#tela').textContent.includes('Próximos encontros'), 'seção de próximos encontros');
    ok(doc.querySelector('#tela').textContent.includes('Bem-vindos') === false, 'avisos ocultos não aparecem');
    ok(doc.querySelector('#radioBar').hidden === true, 'rádio começa desligada');

    w.App.ir('#/devocional'); await espera(60);
    ok(doc.querySelector('#tela').textContent.includes('Isaías 40:31'), 'devocional mostra o versículo');

    w.App.ir('#/agenda'); await espera(60);
    ok(doc.querySelectorAll('.semana-dia').length === 7, 'agenda semanal mostra 7 dias');
    const btnMes = doc.querySelector('[data-aba="mes"]');
    btnMes.click(); await espera(80);
    ok(doc.querySelectorAll('.cal-dia').length >= 28, 'agenda mensal mostra o calendário');

    w.App.ir('#/igreja'); await espera(60);
    ok(doc.querySelector('#tela').textContent.includes('Rua das Flores'), 'página da igreja mostra o endereço');
    ok(doc.querySelector('#tela').innerHTML.includes('instagram.com/ibnm'), 'link do Instagram');

    w.App.ir('#/entrar'); await espera(60);
    ok(!!doc.querySelector('#lGoogle'), 'botão Entrar com Google');
    ok(!!doc.querySelector('#cCriar') === false, 'aba de cadastro inicia fechada');
    doc.querySelector('[data-aba="criar"]').click(); await espera(80);
    ok(!!doc.querySelector('#cNasc'), 'cadastro pede data de nascimento');
    ok(!!doc.querySelector('#cEnd'), 'cadastro pede endereço');

    w.App.ir('#/mais'); await espera(60);
    ok(doc.querySelector('#tela').textContent.includes('Como usar o app'), 'menu Mais tem ajuda');
    ok(doc.querySelector('#tela').textContent.includes('Tamanho da letra'), 'menu Mais tem tamanho da letra');
    ok(!doc.querySelector('[data-acao="sair"]'), 'visitante não vê o botão Sair da conta');
    ok(doc.querySelector('#tela').textContent.includes('Entrar ou criar conta'), 'visitante vê o convite para entrar');

    /* tela inicial: palavra pastoral fica reservada para quem entrou */
    w.App.ir('#/inicio'); await espera(80);
    ok(doc.querySelector('#tela').textContent.includes('Entre na sua conta para ler'), 'palavra pastoral vira convite para visitante');
    ok(!doc.querySelector('#tela [data-palavra]'), 'conteúdo da palavra pastoral não aparece para visitante');
  }

  console.log('\n== 2b. Gate de login (opção parcial) ==');
  {
    const w = criarApp(false);
    await espera(120);
    const doc = w.document;

    /* só o que é público fica aberto */
    ok(w.IBNM.Views.precisaLogin('devocional') === false, 'devocional é público');
    ok(w.IBNM.Views.precisaLogin('agenda') === false, 'agenda é pública');
    ok(w.IBNM.Views.precisaLogin('radio') === false, 'rádio é pública');
    ok(w.IBNM.Views.precisaLogin('igreja') === false, 'nossa igreja é pública');
    ok(w.IBNM.Views.precisaLogin('ajuda') === false, 'ajuda é pública');
    ok(w.IBNM.Views.precisaLogin('oferta') === true, 'oferta pede login');
    ok(w.IBNM.Views.precisaLogin('oracao') === true, 'oração pede login');
    ok(w.IBNM.Views.precisaLogin('palavra') === true, 'palavra pastoral pede login');
    ok(w.IBNM.Views.precisaLogin('programacoes') === true, 'programações pedem login');
    ok(w.IBNM.Views.precisaLogin('perfil') === true, 'perfil pede login');
    ok(w.IBNM.Views.precisaLogin('admin') === true, 'painel pede login');

    w.App.ir('#/oferta'); await espera(120);
    ok(w.location.hash === '#/entrar', 'visitante que abre Ofertar vai para a tela de entrar');
    ok(doc.querySelector('#tela').textContent.includes('Entre para acessar: Ofertas'), 'aviso diz qual tela pede login');
    ok(!!doc.querySelector('#lEmail') && !doc.querySelector('#pixQr'), 'tela de login aparece no lugar da oferta');

    w.App.ir('#/perfil'); await espera(100);
    ok(w.location.hash === '#/entrar', 'visitante que abre Meu perfil vai para a tela de entrar');
    w.App.ir('#/admin'); await espera(100);
    ok(w.location.hash === '#/entrar', 'visitante que abre o painel vai para a tela de entrar');
    w.App.ir('#/oracao'); await espera(100);
    ok(w.location.hash === '#/entrar' && doc.querySelector('#tela').textContent.includes('Entre para acessar: Pedido de oração'), 'pedido de oração barra o visitante');

    /* visitante que segue navegando sem entrar não fica preso na tela de entrar */
    w.App.ir('#/inicio'); await espera(100);
    ok(w.location.hash === '#/inicio' && !!doc.querySelector('#heroEntrar'), 'visitante pode voltar ao início sem entrar');

    /* entra e volta direto para a tela que queria */
    w.App.ir('#/oracao'); await espera(100);
    ok(w.location.hash === '#/entrar', 'ao voltar para a área do membro, pede login de novo');
    doc.querySelector('#lEmail').value = 'maria@teste.com';
    doc.querySelector('#lSenha').value = '123456';
    doc.querySelector('#lEntrar').click(); await espera(500);
    ok(w.IBNM.DB.Auth.logado() === true, 'login pela tela de entrar funciona');
    ok(w.location.hash === '#/oracao', 'depois de entrar volta para a tela que a pessoa queria');
    ok(!!doc.querySelector('#orTexto'), 'a tela pedida (oração) abre para o membro');

    /* visitante que desiste e segue navegando não fica com destino guardado */
    const w2 = criarApp(false);
    await espera(100);
    w2.App.ir('#/oitava'); await espera(50);
    w2.App.ir('#/oferta'); await espera(100);
    w2.App.ir('#/inicio'); await espera(100);
    ok(w2.location.hash === '#/inicio', 'visitante continua navegando livremente');
    ok(w2.document.querySelector('#tela').textContent.includes('Entrar no app da igreja'), 'início mostra o botão Entrar para o visitante');
  }

  console.log('\n== 3. Membro logado (administrador) ==');
  {
    const w = criarApp(true);
    await espera(200);
    const doc = w.document;
    ok(doc.querySelector('#saudacao').textContent.includes('Maria'), 'saudação com o nome do membro');
    ok(doc.querySelector('#tela').textContent.includes('Aniversariantes'), 'aniversariantes do mês aparecem');

    w.App.ir('#/admin'); await espera(200);
    ok(doc.querySelector('#tela').textContent.includes('Painel do administrador'), 'painel do administrador abre');
    const abas = Array.from(doc.querySelectorAll('[data-adm]')).map((b) => b.getAttribute('data-adm'));
    ok(abas.length >= 26, 'painel tem todas as abas da 2.0 (' + abas.length + ')');
    ok(abas.includes('pix') && abas.includes('radio') && abas.includes('eventos'), 'abas de PIX, rádio e agenda');

    for (const aba of abas) {
      doc.querySelector('[data-adm="' + aba + '"]').click();
      await espera(120);
      ok(doc.querySelector('#admCorpo').childElementCount > 0, 'aba "' + aba + '" carrega conteúdo');
    }

    // campos editáveis da aba Igreja
    doc.querySelector('[data-adm="igreja"]').click(); await espera(120);
    ok(!!doc.querySelector('#igNome') && doc.querySelector('#igNome').value.includes('Metrópole'), 'campo nome da igreja preenchido');
    ok(!!doc.querySelector('#igEnd'), 'campo endereço da igreja existe');

    // PIX
    doc.querySelector('[data-adm="pix"]').click(); await espera(120);
    ok(!!doc.querySelector('#pxChave') && doc.querySelector('#pxChave').value === '85999998888', 'campo da chave PIX preenchido');

    // Rádio desligada, mas pronta
    doc.querySelector('[data-adm="radio"]').click(); await espera(120);
    ok(!!doc.querySelector('#rdAtiva') && doc.querySelector('#rdAtiva').checked === false, 'rádio está desligada');
    ok(!!doc.querySelector('#rdUrl'), 'campo de link da rádio existe (pronto para ativar)');

    w.App.ir('#/perfil'); await espera(120);
    ok(doc.querySelector('#tela').textContent.includes('Meus dados'), 'perfil com dados editáveis');
    ok(!!doc.querySelector('#pNasc'), 'perfil tem data de nascimento');

    w.App.ir('#/oferta'); await espera(120);
    ok(doc.querySelector('#tela').textContent.includes('Minhas ofertas'), 'histórico de ofertas do membro');

    w.App.ir('#/oracao'); await espera(120);
    ok(!!doc.querySelector('#orTexto'), 'formulário de pedido de oração');

    /* Sair da conta: botão no Perfil e no menu Mais */
    w.App.ir('#/mais'); await espera(120);
    const sairMais = doc.querySelector('[data-acao="sair"]');
    ok(!!sairMais && sairMais.textContent.includes('Sair da conta'), 'menu Mais tem Sair da conta para quem está logado');
    ok(!doc.querySelector('#tela').textContent.includes('Entrar ou criar conta'), 'membro logado não vê Entrar ou criar conta');

    w.App.ir('#/perfil'); await espera(120);
    ok(!!doc.querySelector('#pSair'), 'botão Sair no topo do perfil');
    doc.querySelector('#pSair').click(); await espera(80);
    ok(!!doc.querySelector('#cfSim'), 'pede confirmação antes de sair');
    doc.querySelector('#cfSim').click(); await espera(300);
    ok(w.IBNM.DB.Auth.logado() === false, 'sessão encerrada ao confirmar');
    ok(w.location.hash === '#/inicio', 'volta para o início público');
    ok(!!doc.querySelector('#heroEntrar'), 'visitante volta a ver o botão Entrar no início');
    ok(!doc.querySelector('#saudacao').textContent.includes('Maria'), 'o nome some do topo depois de sair');
  }

  console.log('\n== 4. Tamanho da letra ==');
  {
    const w = criarApp(false);
    await espera(80);
    w.document.querySelector('#btnFonte').click();
    await espera(60);
    const opcoes = w.document.querySelectorAll('#modal [data-fonte]');
    ok(opcoes.length === 4, 'quatro tamanhos de letra disponíveis');
    opcoes[3].click();
    await espera(60);
    ok(w.document.documentElement.getAttribute('data-fonte') === '4', 'tamanho escolhido é aplicado');
    ok(w.localStorage.getItem('ibnm.fonte') === '4', 'tamanho fica salvo no aparelho');
  }


  console.log('\n== 5. Motor da rádio (programação sincronizada) ==');
  {
    const w = criarApp(false);
    const M = w.IBNM.Radio.Motor;
    const dados = M.indexar({ musicas: MUSICAS, playlists: PLAYLISTS, itens: ITENS, grade: GRADE });
    const cfg = { fuso: 'America/Fortaleza', playlist_padrao: '' };
    // Fortaleza = UTC-3. 2026-12-14 é segunda-feira.
    const em = (iso) => Date.parse(iso + '-03:00');

    let a = M.noAr(dados, em('2026-12-14T06:00:00'), cfg);
    ok(!a.vazio && a.faixa.id === 'm1' && Math.abs(a.offset) < 0.01, '06:00 começa a primeira música da playlist da manhã');
    ok(a.programa && a.programa.id === 'g1', 'programa "Louvores da manhã" está no ar');

    a = M.noAr(dados, em('2026-12-14T06:02:30'), cfg);
    ok(a.faixa.id === 'm2' && Math.abs(a.offset - 50) < 0.01, '2min30 depois está na 2ª música, no segundo 50');

    a = M.noAr(dados, em('2026-12-14T06:10:00'), cfg);
    ok(a.faixa.id === 'm1' && Math.abs(a.offset) < 0.01, 'a playlist (600s) recomeça sozinha em ciclo');

    const a1 = M.noAr(dados, em('2026-12-14T07:33:21'), cfg);
    const a2 = M.noAr(dados, em('2026-12-14T07:33:21'), cfg);
    ok(a1.faixa.id === a2.faixa.id && a1.offset === a2.offset, 'mesmo instante dá a mesma resposta (todos ouvem igual)');

    a = M.noAr(dados, em('2026-12-14T06:03:00'), cfg);
    const seg = M.seguinte(dados, em('2026-12-14T06:03:00'), cfg, a);
    ok(a.faixa.id === 'm2' && seg && seg.faixa.id === 'm3', 'a seguir mostra a próxima música');
    const fimCiclo = M.noAr(dados, em('2026-12-14T06:09:00'), cfg);
    const segFim = M.seguinte(dados, em('2026-12-14T06:09:00'), cfg, fimCiclo);
    ok(fimCiclo.faixa.id === 'm3' && segFim && segFim.faixa.id === 'm1', 'depois da última música, a playlist volta para a primeira');
    const ant = M.anteriores(dados, em('2026-12-14T06:05:00'), cfg, 3);
    ok(ant.length === 3 && ant[0].faixa.id === 'm2' && ant[1].faixa.id === 'm1', 'histórico mostra as músicas anteriores na ordem');

    a = M.noAr(dados, em('2026-12-13T08:30:00'), cfg);
    ok(a.programa && a.programa.id === 'g2', 'domingo, programa específico vence o de "todos os dias"');

    const orden = (ts) => { const out = []; let t = ts; for (let i = 0; i < 3; i++) { const x = M.noAr(dados, t, cfg); out.push(x.faixa.id); t += (x.restante + 1) * 1000; } return out.join(','); };
    ok(orden(em('2026-12-13T08:00:00')) === orden(em('2026-12-13T08:00:00')), 'playlist embaralhada tem a mesma ordem para todos');

    a = M.noAr(dados, em('2026-12-14T23:30:00'), cfg);
    ok(a.programa && a.programa.id === 'g3', 'programa que passa da meia-noite: 23:30 está no ar');
    a = M.noAr(dados, em('2026-12-15T01:30:00'), cfg);
    ok(a.programa && a.programa.id === 'g3', 'programa que passa da meia-noite: 01:30 do dia seguinte ainda está no ar');
    a = M.noAr(dados, em('2026-12-15T03:00:00'), cfg);
    ok(!a.vazio && a.padrao === true && a.programa === null, 'sem programa na grade, toca a seleção de reserva');

    const vazio = M.noAr(M.indexar({ musicas: [], playlists: [], itens: [], grade: [] }), Date.now(), cfg);
    ok(vazio.vazio === true, 'sem nenhuma música, o motor avisa que está vazio');

    const prox = M.proximoPrograma(dados, em('2026-12-14T13:00:00'), cfg);
    ok(prox && prox.g.id === 'g3' && prox.dias === 0, 'próximo programa do dia é encontrado');

    const dia = M.gradeDoDia(dados, 0).map((g) => g.id).join(',');
    ok(dia === 'g1,g2,g3', 'grade do domingo lista os programas em ordem de horário');
  }

  console.log('\n== 6. Rádio no app (ouvinte) ==');
  {
    RADIO_ON = true;
    const w = criarApp(false, true);
    await espera(300);
    const doc = w.document;
    ok(doc.querySelector('#btnRadio').hidden === false, 'botão da rádio aparece no topo quando ligada');
    ok(!!doc.querySelector('.radio-cartao'), 'cartão da rádio aparece na tela inicial');
    ok(doc.querySelector('#radioBar').hidden === false, 'mini player aparece');

    w.App.ir('#/radio'); await espera(300);
    ok(!!doc.querySelector('#rpPlay'), 'tela da rádio tem o botão de play');
    ok(doc.querySelector('#rpTitulo').textContent.length > 1 && doc.querySelector('#rpTitulo').textContent !== '…', 'mostra o nome da música tocando');
    ok(doc.querySelector('#rpPrograma').textContent.length > 3, 'mostra o programa no ar');
    ok(doc.querySelector('#rpGrade').children.length > 0, 'mostra a grade do dia');
    ok(!!doc.querySelector('#rpDias button.on'), 'seletor de dias da semana');
    ok(!!doc.querySelector('#rpSeguinte').textContent.trim(), 'mostra "a seguir"');
    ok(doc.querySelector('#radioBar').hidden === true, 'mini player some dentro da tela da rádio');

    doc.querySelector('#rpPlay').click(); await espera(200);
    const audio = doc.querySelector('#radioAudio');
    ok(w.IBNM.Radio.Estado.tocando === true, 'play liga a rádio');
    ok(/^https:\/\/x\/[abc]\.mp3$/.test(audio.getAttribute('src') || ''), 'o áudio recebe a música que está no ar');
    ok(doc.querySelector('#rpOuv').textContent.includes('ouvindo'), 'mostra quantos ouvintes online');
    doc.querySelector('#rpPlay').click(); await espera(100);
    ok(w.IBNM.Radio.Estado.tocando === false && !audio.getAttribute('src'), 'pause para a rádio');

    ok(doc.querySelector('#rpPedido').textContent.includes('Entrar'), 'visitante é convidado a entrar para pedir música');
    RADIO_ON = false;
  }

  console.log('\n== 7. Painel da rádio (administrador) ==');
  {
    RADIO_ON = false;
    const w = criarApp(true);
    await espera(250);
    const doc = w.document;
    w.App.ir('#/admin'); await espera(200);
    doc.querySelector('[data-adm="radio"]').click(); await espera(300);
    const subs = Array.from(doc.querySelectorAll('[data-rsub]')).map((b) => b.getAttribute('data-rsub'));
    ok(subs.join(',') === 'painel,musicas,playlists,grade,pedidos,stats', 'painel da rádio tem as 6 áreas');
    ok(!!doc.querySelector('#rdModo') && !!doc.querySelector('#rdFuso') && !!doc.querySelector('#rdSalvar'), 'área Painel: modo, fuso e salvar');
    ok(doc.querySelector('#rdNoAr').textContent.includes('No ar agora'), 'mostra "No ar agora" para o administrador');
    for (const sub of subs) {
      doc.querySelector('[data-rsub="' + sub + '"]').click();
      await espera(250);
      ok(doc.querySelector('#rdCorpo').childElementCount > 0 && !doc.querySelector('#rdCorpo .msg-erro'), 'área "' + sub + '" carrega sem erro');
    }
    doc.querySelector('[data-rsub="musicas"]').click(); await espera(250);
    ok(doc.querySelectorAll('#rmLista .adm-item').length === 4, 'lista de músicas mostra as 4 cadastradas');
    ok(!!doc.querySelector('#rmArq'), 'botão de enviar músicas');
    doc.querySelector('#rmBusca').value = 'Música B';
    doc.querySelector('#rmBusca').dispatchEvent(new w.Event('input'));
    ok(doc.querySelectorAll('#rmLista .adm-item').length === 1, 'busca filtra a lista de músicas');
    doc.querySelector('[data-rsub="grade"]').click(); await espera(250);
    ok(doc.querySelectorAll('#rdCorpo .adm-item').length === 3, 'grade lista os 3 programas');
    doc.querySelector('[data-rsub="pedidos"]').click(); await espera(250);
    ok(doc.querySelector('#rdCorpo').textContent.includes('Grande é o Senhor'), 'pedidos mostram a música pedida');
    doc.querySelector('[data-rsub="stats"]').click(); await espera(250);
    ok(doc.querySelector('#rdCorpo').textContent.includes('Mais ouvidas'), 'números mostram as mais ouvidas');
  }

  console.log('\n== 8. Versão 2.0 — Bíblia, comunidade, ministérios, financeiro, extras ==');
  {
    const w = criarApp(false);
    await espera(250);
    const doc = w.document;
    const tela = () => doc.querySelector('#tela');
    ok(!!w.IBNM.Biblia && !!w.IBNM.Comunidade && !!w.IBNM.Ministerios && !!w.IBNM.Financeiro && !!w.IBNM.Extras, 'todos os módulos da 2.0 carregam');
    ok(doc.documentElement.getAttribute('data-tema') === 'claro', 'tema aplicado (claro por padrão)');
    ok(!!doc.querySelector('#vdia'), 'início mostra o cartão do versículo do dia');
    await espera(200);
    ok(doc.querySelector('#vdia').textContent.length > 40 && !doc.querySelector('#vdia .esqueleto'), 'versículo do dia preenchido a partir da Bíblia local');
    ok(tela().textContent.includes('Comunidade') && !!tela().querySelector('[data-ir="#/biblia"]'), 'início tem atalhos da Bíblia e comunidade');
    ok(!!doc.querySelector('#enqInicio .enquete'), 'enquete ativa aparece no início');
    ok(!!doc.querySelector('#cpInicio .campanha'), 'campanha ativa aparece no início');

    /* Bíblia */
    w.App.ir('#/biblia'); await espera(250);
    ok(doc.querySelectorAll('.livro').length === 66, 'Bíblia lista os 66 livros');
    w.App.ir('#/biblia/sl'); await espera(250);
    ok(doc.querySelectorAll('.cap').length === 150, 'Salmos tem 150 capítulos');
    w.App.ir('#/biblia/sl/23'); await espera(300);
    ok(tela().textContent.includes('O Senhor é o meu pastor') || tela().textContent.toLowerCase().includes('pastor'), 'Salmo 23 abre o texto');
    ok(doc.querySelectorAll('.vs').length === 6, 'Salmo 23 tem 6 versículos');
    doc.querySelector('.vs[data-v="1"]').click(); await espera(100);
    ok(!!doc.querySelector('#modal .folha'), 'tocar no versículo abre as ações');
    w.IBNM.UI.fecharFolha();
    w.App.ir('#/biblia/jb/1'); await espera(300);
    ok(doc.querySelectorAll('.vs').length === 22, 'Jó 1 abre com a abreviação nova (jb)');
    ok(w.IBNM.Biblia.PLANOS && Object.keys(w.IBNM.Biblia.PLANOS).length >= 5, 'há pelo menos 5 planos de leitura');
    ok(w.IBNM.Biblia.diasDoPlano('salmos30').length === 30, 'plano Salmos em 30 dias tem 30 dias');

    /* públicas da comunidade */
    w.App.ir('#/grupos'); await espera(250);
    ok(tela().textContent.includes('Louvor') && tela().textContent.includes('Ana'), 'grupos listam o ministério e o líder');
    w.App.ir('#/enquetes'); await espera(250);
    ok(doc.querySelectorAll('.enq-op').length === 2, 'enquete mostra as 2 opções para votar');
    w.App.ir('#/galeria'); await espera(250);
    ok(doc.querySelectorAll('.album').length === 1, 'galeria lista o álbum');
    w.App.ir('#/galeria/al1'); await espera(250);
    ok(doc.querySelectorAll('.foto').length === 1, 'álbum mostra as fotos');
    w.App.ir('#/campanhas'); await espera(250);
    ok(tela().textContent.includes('Missões 2026') && tela().textContent.includes('25%'), 'campanha mostra a meta e o percentual');
    w.App.ir('#/aovivo'); await espera(150);
    ok(tela().textContent.includes('YouTube'), 'tela ao vivo com link do YouTube');
    w.App.ir('#/visitante'); await espera(150);
    ok(!!doc.querySelector('#vsNome'), 'formulário de visitante é público');
    w.App.ir('#/instalar'); await espera(150);
    ok(tela().textContent.includes('Instalar o app'), 'tela de instalação');
    w.App.ir('#/buscar'); await espera(150);
    doc.querySelector('#bq').value = 'esperan';
    doc.querySelector('#bq').dispatchEvent(new w.Event('input')); await espera(50);
    ok(doc.querySelector('#bres').textContent.includes('A esperança que não decepciona'), 'busca encontra o devocional');
    w.App.ir('#/privacidade'); await espera(150);
    ok(tela().textContent.includes('LGPD'), 'tela de privacidade');
    w.App.ir('#/notificacoes'); await espera(200);
    ok(tela().textContent.includes('Notificações no celular'), 'tela de notificações');
    w.IBNM.Extras.Tema.aplicar('escuro');
    ok(doc.documentElement.getAttribute('data-tema') === 'escuro' && w.localStorage.getItem('ibnm.tema') === 'escuro', 'modo escuro liga e fica salvo');
    w.IBNM.Extras.Tema.aplicar('claro');

    /* gate: novas telas de membro */
    ok(w.IBNM.Views.precisaLogin('escalas') && w.IBNM.Views.precisaLogin('minhasofertas') && w.IBNM.Views.precisaLogin('carteirinha') && w.IBNM.Views.precisaLogin('checkin'), 'escalas, minhas ofertas, carteirinha e presença pedem login');
    ok(!w.IBNM.Views.precisaLogin('biblia') && !w.IBNM.Views.precisaLogin('galeria') && !w.IBNM.Views.precisaLogin('campanhas'), 'Bíblia, galeria e campanhas são públicas');
    w.App.ir('#/escalas'); await espera(150);
    ok(w.location.hash === '#/entrar', 'visitante é levado ao login nas escalas');

    /* marcação rica */
    ok(w.IBNM.UI.rico('**forte** e _leve_\n- item') .includes('<b>forte</b>') && w.IBNM.UI.rico('- a\n- b').includes('<li>'), 'texto com negrito e listas vira HTML');
    ok(!w.IBNM.UI.rico('<script>x</script>').includes('<script>'), 'marcação rica escapa HTML perigoso');
  }

  console.log('\n== 9. Versão 2.0 — membro logado ==');
  {
    const w = criarApp(true);
    await espera(300);
    const doc = w.document;
    const tela = () => doc.querySelector('#tela');
    w.App.ir('#/oracao'); await espera(250);
    ok(!!doc.querySelector('#orTexto') && !!doc.querySelector('#orAnon'), 'oração tem opção de anônimo');
    doc.querySelector('[data-aba="mural"]').click(); await espera(250);
    ok(tela().textContent.includes('Pela minha família') && !!doc.querySelector('[data-apoio]'), 'mural da igreja com botão Estou orando');
    doc.querySelector('[data-aba="meus"]').click(); await espera(250);
    ok(!!doc.querySelector('[data-test]'), 'meus pedidos têm "Deus respondeu?"');
    w.App.ir('#/escalas'); await espera(300);
    ok(tela().textContent.includes('Culto de domingo') && !!doc.querySelector('[data-conf]'), 'minhas escalas com botão de confirmar');
    w.App.ir('#/louvor'); await espera(300);
    ok(tela().textContent.includes('Grande é o Senhor'), 'repertório lista a música');
    doc.querySelector('[data-mus]').click(); await espera(100);
    ok(!!doc.querySelector('#lvTexto') && !!doc.querySelector('[data-m="cifra"]'), 'música abre com letra e aba de cifra');
    w.IBNM.UI.fecharFolha();
    w.App.ir('#/testemunhos'); await espera(300);
    ok(tela().textContent.includes('Deus me curou') && !!doc.querySelector('#tNovo'), 'testemunhos aprovados aparecem e dá para enviar');
    w.App.ir('#/minhasofertas'); await espera(250);
    ok(tela().textContent.includes('Nenhuma oferta registrada') || tela().textContent.includes('Total em'), 'histórico de ofertas abre');
    w.App.ir('#/carteirinha'); await espera(200);
    ok(!!doc.querySelector('.cartao-membro') && tela().textContent.includes('Maria da Silva'), 'carteirinha digital com o nome');
    w.App.ir('#/checkin'); await espera(200);
    doc.querySelector('#ckCod').value = 'ABCD';
    doc.querySelector('#ckOk').click(); await espera(200);
    ok(doc.querySelector('#ckMsg').textContent.includes('Presença confirmada'), 'check-in confirma presença');
    w.App.ir('#/inscricoes'); await espera(200);
    ok(tela().textContent.includes('Minhas inscrições'), 'tela de inscrições do membro');
    w.App.ir('#/pastor'); await espera(200);
    ok(!!doc.querySelector('#fpOk'), 'fale com o pastor permite mensagem em sigilo');
    w.App.ir('#/transparencia'); await espera(250);
    ok(tela().textContent.includes('Entradas'), 'transparência mostra entradas e saídas');
    w.App.ir('#/perfil'); await espera(200);
    ok(!!doc.querySelector('#pEC') && !!doc.querySelector('#pDesde') && !!doc.querySelector('#pFoto'), 'perfil com estado civil, membro desde e foto');
    w.App.ir('#/mais'); await espera(200);
    ok(doc.querySelectorAll('.menu-grupo').length >= 6 && tela().textContent.includes('Bíblia') && tela().textContent.includes('Escalas'), 'menu Mais agrupado com as novas entradas');

    /* agenda: evento com inscrição */
    w.IBNM.Views.Estado.eventos.push({ id: 'e9', titulo: 'Retiro de Carnaval', descricao: 'Inscreva-se', categoria: 'especial', recorrente: false, data: iso(new Date(hoje.getTime() + 2 * 864e5)), hora: '08:00', local: 'Sítio', publicado: true, inscricao: true, vagas: 50, valor: 120 });
    w.App.ir('#/agenda'); await espera(200);
    const ev = Array.from(doc.querySelectorAll('[data-evento]')).filter((e) => e.getAttribute('data-evento') === 'e9')[0];
    ok(!!ev, 'evento com inscrição aparece na agenda');
    if (ev) { ev.click(); await espera(250); }
    ok(!!doc.querySelector('#inscBox') && doc.querySelector('#inscVagas').textContent.includes('48'), 'detalhe do evento mostra inscrição e vagas restantes');
    w.IBNM.UI.fecharFolha();

    /* painel: abas novas */
    w.App.ir('#/admin'); await espera(300);
    const abasNovas = ['painel', 'aovivo', 'testemunhos', 'galeria', 'enquetes', 'grupos', 'escalas', 'louvor', 'setlists', 'pessoas', 'inscricoes', 'presenca', 'documentos', 'campanhas', 'transparencia', 'push', 'permissoes', 'erros'];
    for (const aba of abasNovas) {
      const b = doc.querySelector('[data-adm="' + aba + '"]');
      ok(!!b, 'painel tem a aba "' + aba + '"');
      if (!b) continue;
      b.click(); await espera(250);
      ok(doc.querySelector('#admCorpo').childElementCount > 0 && !doc.querySelector('#admCorpo .msg-erro'), 'aba "' + aba + '" carrega sem erro');
    }
    doc.querySelector('[data-adm="eventos"]').click(); await espera(250);
    doc.querySelector('[data-edit-ev]') && doc.querySelector('[data-edit-ev]').click(); await espera(150);
    ok(!!doc.querySelector('#evInsc') && !!doc.querySelector('#evLink'), 'editor de evento tem inscrição e link');
    w.IBNM.UI.fecharFolha();
    doc.querySelector('[data-adm="avisos"]').click(); await espera(250);
    doc.querySelector('#avNovo').click(); await espera(150);
    ok(!!doc.querySelector('#avFix') && !!doc.querySelector('#avImagem'), 'editor de aviso tem fixar e imagem');
    w.IBNM.UI.fecharFolha();
  }

  console.log('\n' + (falhas ? '❌ ' + falhas + ' verificação(ões) falharam' : '✅ TODOS OS TESTES PASSARAM'));
  process.exit(falhas ? 1 : 0);
})();

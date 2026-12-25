/* Bíblia (ARA) — arquivos JSON em /biblia, lidos no aparelho (funciona offline) */
export type Livro = { a: string; n: string; c: number; t: 'at' | 'nt' };
export type Capitulos = string[][];

const cache: { livros?: Livro[]; cap: Record<string, Capitulos> } = { cap: {} };

async function pegar<T>(caminho: string): Promise<T> {
  const r = await fetch(`/biblia/${caminho}`, { cache: 'force-cache' });
  if (!r.ok) throw new Error('Não consegui abrir a Bíblia.');
  return r.json();
}

export async function livros(): Promise<Livro[]> {
  if (!cache.livros) cache.livros = await pegar<Livro[]>('livros.json');
  return cache.livros;
}

export async function livro(ab: string): Promise<Capitulos> {
  if (!cache.cap[ab]) cache.cap[ab] = await pegar<Capitulos>(`${ab}.json`);
  return cache.cap[ab];
}

export async function nomeLivro(ab: string) {
  return (await livros()).find((l) => l.a === ab)?.n || ab;
}

export const refTexto = (nome: string, cap: number, v?: number | [number, number]) =>
  v === undefined ? `${nome} ${cap}` : Array.isArray(v) ? `${nome} ${cap}:${v[0]}-${v[1]}` : `${nome} ${cap}:${v}`;

/* ---------- versículo do dia (mesmo para todos, muda à meia-noite) ---------- */
const VERSICULOS_DIA = [
  'jo 3 16', 'sl 23 1', 'fp 4 13', 'jr 29 11', 'rm 8 28', 'pv 3 5', 'is 41 10', 'sl 46 1', 'mt 11 28', 'js 1 9',
  'sl 119 105', 'rm 12 2', 'gl 5 22', '2tm 1 7', 'hb 11 1', 'sl 37 5', 'is 40 31', 'mt 6 33', '1co 13 4', 'sl 27 1',
  'rm 5 8', 'ef 2 8', 'jo 14 6', 'sl 91 1', 'fp 4 6', '1pe 5 7', 'pv 18 10', 'sl 34 8', 'is 53 5', 'mt 5 16',
  'jo 8 32', 'rm 15 13', 'sl 121 1', 'lm 3 22', 'tg 1 5', 'cl 3 23', 'sl 103 2', 'jo 10 10', '2co 5 17', 'sl 1 1',
  'pv 16 3', 'mt 28 20', 'rm 10 9', 'dt 31 6', 'sl 139 14', 'is 26 3', '1jo 4 19', 'sl 100 4', 'jo 15 5', 'hb 13 8',
  'sl 19 14', 'mq 6 8', 'ef 6 10', 'sl 73 26', 'mt 7 7', 'rm 8 38', 'pv 22 6', 'sl 55 22', 'is 43 2', '1ts 5 16',
  'jo 16 33', 'sl 32 8', 'gl 2 20', 'sl 118 24', '2co 12 9', 'jo 1 12', 'sl 51 10', 'rm 6 23', 'ne 8 10', 'hb 4 16',
  'sl 16 11', 'mt 22 37', 'ef 3 20', 'sl 62 1', 'is 55 8', 'jo 13 34', 'sl 86 5', 'rm 8 1', 'pv 4 23', '1co 10 13',
  'sl 145 18', 'mt 19 26', 'cl 3 2', 'sl 40 1', 'is 9 6', 'lc 1 37', 'sl 42 11', 'rm 12 12', 'ap 21 4', 'sl 90 12',
  'jo 11 25', 'ef 4 32', 'sl 143 8', 'tg 4 8', '1jo 1 9', 'sl 63 1', 'hb 12 1', 'sl 18 2', 'jo 6 35', 'mt 5 9',
];

export type VersiculoDia = { ab: string; cap: number; v: number; texto: string; ref: string };

export async function versiculoDoDia(d = new Date()): Promise<VersiculoDia> {
  const inicio = new Date(d.getFullYear(), 0, 0);
  const dia = Math.floor((+d - +inicio) / 86400000);
  const [ab, c, v] = VERSICULOS_DIA[dia % VERSICULOS_DIA.length].split(' ');
  const cap = Number(c), vers = Number(v);
  const [caps, nome] = await Promise.all([livro(ab), nomeLivro(ab)]);
  return { ab, cap, v: vers, texto: caps[cap - 1]?.[vers - 1] || '', ref: refTexto(nome, cap, vers) };
}

/* ---------- planos de leitura ---------- */
export const PLANOS: Record<string, { nome: string; sub: string; dias: number; ic: string }> = {
  biblia365: { nome: 'Bíblia em 1 ano', sub: 'Toda a Bíblia em 365 dias (3 a 4 capítulos por dia)', dias: 365, ic: '📚' },
  nt90: { nome: 'Novo Testamento em 90 dias', sub: 'Dos Evangelhos ao Apocalipse', dias: 90, ic: '✝️' },
  evangelhos40: { nome: 'Evangelhos em 40 dias', sub: 'A vida de Jesus em Mateus, Marcos, Lucas e João', dias: 40, ic: '🕊️' },
  salmos30: { nome: 'Salmos em 30 dias', sub: '5 salmos por dia para orar e louvar', dias: 30, ic: '🎶' },
  pv31: { nome: 'Provérbios em 31 dias', sub: 'Um capítulo de sabedoria por dia', dias: 31, ic: '💡' },
};

export async function diasDoPlano(id: string): Promise<{ ab: string; cap: number }[][]> {
  const ls = await livros();
  const filtro: Record<string, (l: Livro) => boolean> = {
    biblia365: () => true, nt90: (l) => l.t === 'nt', evangelhos40: (l) => ['mt', 'mc', 'lc', 'jo'].includes(l.a),
    salmos30: (l) => l.a === 'sl', pv31: (l) => l.a === 'pv',
  };
  const caps: { ab: string; cap: number }[] = [];
  ls.filter(filtro[id] || (() => false)).forEach((l) => { for (let c = 1; c <= l.c; c++) caps.push({ ab: l.a, cap: c }); });
  const n = PLANOS[id]?.dias || 1, por = caps.length / n, dias: { ab: string; cap: number }[][] = [];
  let acc = 0;
  for (let d = 0; d < n; d++) { const fim = Math.round((d + 1) * por); dias.push(caps.slice(acc, fim)); acc = fim; }
  return dias;
}

/* ---------- preferências locais (favoritos, destaques, leitura) ---------- */
type Local<T> = { ler: () => T; gravar: (v: T) => void };
function local<T>(chave: string, padrao: T): Local<T> {
  return {
    ler: () => { try { return JSON.parse(localStorage.getItem(chave) || 'null') ?? padrao; } catch { return padrao; } },
    gravar: (v) => { try { localStorage.setItem(chave, JSON.stringify(v)); } catch { /* cheio */ } },
  };
}
export const Favoritos = local<string[]>('ibnm3.biblia.favoritos', []);           // "sl 23 1"
export const Destaques = local<Record<string, string>>('ibnm3.biblia.destaques', {}); // "sl 23 1" -> cor
export const UltimaLeitura = local<{ ab: string; cap: number } | null>('ibnm3.biblia.ultima', null);
export const PlanoEstado = (id: string) => local<{ inicio: string; feitos: number[] }>(`ibnm3.plano.${id}`, { inicio: '', feitos: [] });
export const PlanoAtivo = local<string>('ibnm3.plano.ativo', '');
export const Sequencia = local<{ dias: string[] }>('ibnm3.biblia.sequencia', { dias: [] });

export function registrarLeitura(hoje: string) {
  const s = Sequencia.ler();
  if (!s.dias.includes(hoje)) { s.dias = [...s.dias.slice(-60), hoje]; Sequencia.gravar(s); }
}
export function diasSeguidos(hoje: string) {
  const set = new Set(Sequencia.ler().dias);
  let n = 0; const d = new Date(hoje + 'T12:00:00');
  for (;;) {
    const k = d.toISOString().slice(0, 10);
    if (!set.has(k)) break;
    n++; d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Baixa todos os livros para o cache do navegador (ler sem internet). */
export async function baixarTudo(aoProgredir?: (i: number, n: number) => void) {
  const ls = await livros();
  for (let i = 0; i < ls.length; i++) { await livro(ls[i].a); aoProgredir?.(i + 1, ls.length); }
  try { localStorage.setItem('ibnm3.biblia.baixada', '1'); } catch { /* ok */ }
}

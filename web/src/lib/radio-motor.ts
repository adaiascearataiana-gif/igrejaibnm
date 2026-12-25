/* Motor da Rádio IBNM — programação sincronizada: todo mundo ouve a mesma
   música no mesmo instante, calculada a partir do relógio (sem servidor). */
import { CFG } from './config';

export type Musica = { id: string; titulo: string; artista?: string; album?: string; categoria?: string; url: string; capa?: string; duracao_seg: number; ativo?: boolean };
export type Playlist = { id: string; nome: string; embaralhar?: boolean; ativa?: boolean };
export type Item = { id: string; playlist_id: string; musica_id: string; ordem: number; criado_em: string };
export type Programa = { id: string; titulo: string; locutor?: string; dia_semana?: number | null; hora_ini: string; hora_fim: string; playlist_id: string; ativo?: boolean };
export type Faixa = { id: string; titulo: string; artista: string; album: string; categoria: string; url: string; capa: string; duracao: number };

export type Dados = {
  musicas: Musica[]; playlists: Playlist[]; itens: Item[]; grade: Programa[];
  _m: Record<string, Musica>; _pl: Record<string, Playlist>; _it: Record<string, Item[]>;
};
export type CfgRadio = { fuso?: string; playlist_padrao?: string };
export type NoAr =
  | { vazio: true; programa: null }
  | { vazio: false; programa: Programa | null; padrao: boolean; faixa: Faixa; offset: number; restante: number; indice: number; total: number; chave: string };

const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const fmtCache: Record<string, Intl.DateTimeFormat | null> = {};

function formatador(fuso: string) {
  if (fmtCache[fuso] !== undefined) return fmtCache[fuso];
  try {
    fmtCache[fuso] = new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch { fmtCache[fuso] = null; }
  return fmtCache[fuso];
}

export function partes(ts: number, fuso = CFG.FUSO) {
  const f = formatador(fuso) || formatador(CFG.FUSO);
  if (f) {
    const o: Record<string, string> = {};
    f.formatToParts(new Date(ts)).forEach((x) => { o[x.type] = x.value; });
    const h = Number(o.hour) % 24;
    return { ano: Number(o.year), mes: Number(o.month), dia: Number(o.day), dow: DOW[o.weekday], seg: h * 3600 + Number(o.minute) * 60 + Number(o.second) };
  }
  const d = new Date(ts);
  return { ano: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate(), dow: d.getDay(), seg: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() };
}

const pad = (n: number) => String(n).padStart(2, '0');
const dataChave = (ts: number, fuso: string) => { const p = partes(ts, fuso); return `${p.ano}-${pad(p.mes)}-${pad(p.dia)}`; };
export const paraSeg = (hora?: string) => { const p = String(hora || '0:0:0').split(':'); return Number(p[0] || 0) * 3600 + Number(p[1] || 0) * 60 + Number(p[2] || 0); };

function semente(txt: string) {
  let h = 1779033703 ^ txt.length;
  for (let i = 0; i < txt.length; i++) { h = Math.imul(h ^ txt.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return h >>> 0;
}
function aleatorio(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function embaralhar<T>(lista: T[], chave: string) {
  const r = aleatorio(semente(chave)), a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function indexar(d: Partial<Dados>): Dados {
  const out: Dados = { musicas: d.musicas || [], playlists: d.playlists || [], itens: d.itens || [], grade: d.grade || [], _m: {}, _pl: {}, _it: {} };
  out.musicas.forEach((m) => { out._m[m.id] = m; });
  out.playlists.forEach((p) => { out._pl[p.id] = p; });
  out.itens.slice().sort((a, b) => a.ordem - b.ordem || (a.criado_em < b.criado_em ? -1 : 1)).forEach((i) => { (out._it[i.playlist_id] ||= []).push(i); });
  return out;
}

const valida = (m?: Musica) => !!m && m.ativo !== false && Number(m.duracao_seg) > 0 && !!m.url;
const paraFaixa = (m: Musica): Faixa => ({ id: m.id, titulo: m.titulo || 'Sem título', artista: m.artista || '', album: m.album || '', categoria: m.categoria || '', url: m.url, capa: m.capa || '', duracao: Number(m.duracao_seg) });

function faixasDaPlaylist(d: Dados, plId: string, chave: string) {
  const pl = d._pl[plId];
  if (!pl || pl.ativa === false) return [];
  let lista = (d._it[plId] || []).map((i) => d._m[i.musica_id]).filter(valida).map(paraFaixa);
  if (pl.embaralhar) lista = embaralhar(lista, chave + '|' + plId);
  return lista;
}
const todasAtivas = (d: Dados) => d.musicas.filter(valida).map(paraFaixa).sort((a, b) => a.titulo.localeCompare(b.titulo) || (a.id < b.id ? -1 : 1));

function acharBloco(grade: Programa[], dow: number, seg: number) {
  const cands: { g: Programa; ini: number; fim: number; desloc: number; especifico: boolean; absIni: number }[] = [];
  [0, 1].forEach((desloc) => {
    const dowAlvo = desloc ? (dow + 6) % 7 : dow, agora = seg + desloc * 86400;
    grade.forEach((g) => {
      if (g.ativo === false) return;
      const especifico = g.dia_semana !== null && g.dia_semana !== undefined;
      if (especifico && Number(g.dia_semana) !== dowAlvo) return;
      const ini = paraSeg(g.hora_ini); let fim = paraSeg(g.hora_fim);
      if (fim <= ini) fim += 86400;
      if (desloc === 1 && fim <= 86400) return;
      if (agora >= ini && agora < fim) cands.push({ g, ini, fim, desloc, especifico, absIni: ini - desloc * 86400 });
    });
  });
  if (!cands.length) return null;
  cands.sort((a, b) => (a.especifico !== b.especifico ? (a.especifico ? -1 : 1) : b.absIni - a.absIni));
  return cands[0];
}

export function noAr(d: Dados, ts: number, cfg: CfgRadio = {}): NoAr {
  const fuso = cfg.fuso || CFG.FUSO;
  const p = partes(ts, fuso);
  const agoraSeg = p.seg + (((ts % 1000) + 1000) % 1000) / 1000;
  const bloco = acharBloco(d.grade, p.dow, p.seg);
  let faixas: Faixa[] = [], secNo = 0, chave = '', programa: Programa | null = null;
  if (bloco) {
    secNo = agoraSeg - (bloco.ini - bloco.desloc * 86400);
    chave = bloco.g.id + '|' + dataChave(ts - secNo * 1000, fuso);
    faixas = faixasDaPlaylist(d, bloco.g.playlist_id, chave);
    if (faixas.length) programa = bloco.g;
  }
  let padrao = false;
  if (!faixas.length) {
    padrao = true; secNo = agoraSeg; chave = 'padrao|' + dataChave(ts, fuso);
    if (cfg.playlist_padrao) faixas = faixasDaPlaylist(d, cfg.playlist_padrao, chave);
    if (!faixas.length) faixas = embaralhar(todasAtivas(d), chave);
  }
  if (!faixas.length) return { vazio: true, programa: null };
  const total = faixas.reduce((s, f) => s + f.duracao, 0);
  const pos = ((secNo % total) + total) % total;
  let acum = 0, idx = 0;
  for (let i = 0; i < faixas.length; i++) { if (pos < acum + faixas[i].duracao) { idx = i; break; } acum += faixas[i].duracao; idx = i; }
  const f = faixas[idx], offset = Math.max(0, pos - acum);
  return { vazio: false, programa, padrao, faixa: f, offset, restante: Math.max(0, f.duracao - offset), indice: idx, total: faixas.length, chave };
}

export function seguinte(d: Dados, ts: number, cfg: CfgRadio, atual?: NoAr) {
  const a = atual || noAr(d, ts, cfg);
  if (a.vazio) return null;
  const t = ts + a.restante * 1000 + 700, n = noAr(d, t, cfg);
  return n.vazio ? null : { faixa: n.faixa, inicio: t, programa: n.programa };
}

export function anteriores(d: Dados, ts: number, cfg: CfgRadio, quantas = 5) {
  const out: { faixa: Faixa; inicio: number }[] = [];
  const atual = noAr(d, ts, cfg);
  if (atual.vazio) return out;
  let t = ts - atual.offset * 1000 - 700;
  for (let i = 0; i < quantas; i++) {
    const a = noAr(d, t, cfg); if (a.vazio) break;
    const ini = t - a.offset * 1000; out.push({ faixa: a.faixa, inicio: ini }); t = ini - 700;
  }
  return out;
}

export function gradeDoDia(d: Dados, dow: number) {
  return d.grade.filter((g) => g.ativo !== false && (g.dia_semana === null || g.dia_semana === undefined || Number(g.dia_semana) === dow))
    .sort((a, b) => paraSeg(a.hora_ini) - paraSeg(b.hora_ini));
}

export function proximoPrograma(d: Dados, ts: number, cfg: CfgRadio = {}) {
  const p = partes(ts, cfg.fuso || CFG.FUSO);
  for (let dia = 0; dia < 8; dia++) {
    const dow = (p.dow + dia) % 7;
    for (const g of gradeDoDia(d, dow)) {
      const ini = paraSeg(g.hora_ini);
      if (dia === 0 && ini <= p.seg) continue;
      return { g, dias: dia, ini };
    }
  }
  return null;
}

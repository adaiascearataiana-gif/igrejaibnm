/* Jornada espiritual: sequência de dias, atividades e conquistas.
   Funciona offline (localStorage) e sincroniza com ibnm_atividade / ibnm_conquistas quando logado. */
import { supabase } from './supabase';
import { hojeISO } from './datas';

export type TipoAtividade = 'biblia' | 'devocional' | 'oracao' | 'culto' | 'curso' | 'notas';
export type Atividade = { dia: string; tipo: string; qtd: number };
export type Conquista = { chave: string; nome: string; desc: string; icone: string; meta: number; de: 'seq' | 'biblia' | 'devocional' | 'curso' | 'notas' | 'oracao' | 'dias' };

export const CONQUISTAS: Conquista[] = [
  { chave: 'seq3', nome: 'Primeiros passos', desc: '3 dias seguidos', icone: '🌱', meta: 3, de: 'seq' },
  { chave: 'seq7', nome: 'Uma semana firme', desc: '7 dias seguidos', icone: '🔥', meta: 7, de: 'seq' },
  { chave: 'seq30', nome: 'Hábito formado', desc: '30 dias seguidos', icone: '⭐', meta: 30, de: 'seq' },
  { chave: 'seq100', nome: 'Perseverante', desc: '100 dias seguidos', icone: '🏆', meta: 100, de: 'seq' },
  { chave: 'seq365', nome: 'Um ano com a Palavra', desc: '365 dias seguidos', icone: '👑', meta: 365, de: 'seq' },
  { chave: 'bib10', nome: 'Leitor', desc: '10 capítulos lidos', icone: '📖', meta: 10, de: 'biblia' },
  { chave: 'bib100', nome: 'Estudioso', desc: '100 capítulos lidos', icone: '📚', meta: 100, de: 'biblia' },
  { chave: 'bib500', nome: 'Escriba', desc: '500 capítulos lidos', icone: '📜', meta: 500, de: 'biblia' },
  { chave: 'dev10', nome: 'Bom dia, Senhor', desc: '10 devocionais', icone: '🌅', meta: 10, de: 'devocional' },
  { chave: 'dev50', nome: 'Manhãs com Deus', desc: '50 devocionais', icone: '☀️', meta: 50, de: 'devocional' },
  { chave: 'ora10', nome: 'Intercessor', desc: 'Orou por 10 pedidos', icone: '🙏', meta: 10, de: 'oracao' },
  { chave: 'ora100', nome: 'Guerreiro de oração', desc: 'Orou por 100 pedidos', icone: '🛡️', meta: 100, de: 'oracao' },
  { chave: 'not5', nome: 'Atento à Palavra', desc: '5 notas de culto', icone: '📝', meta: 5, de: 'notas' },
  { chave: 'cur1', nome: 'Discípulo', desc: 'Concluiu 1 curso', icone: '🎓', meta: 1, de: 'curso' },
  { chave: 'cur3', nome: 'Mestre em formação', desc: 'Concluiu 3 cursos', icone: '🏅', meta: 3, de: 'curso' },
  { chave: 'dias30', nome: 'Presente', desc: '30 dias ativos no total', icone: '📅', meta: 30, de: 'dias' },
];

const CHAVE = 'ibnm3.jornada';
type Local = { atividades: Atividade[]; conquistas: string[]; pendentes: { dia: string; tipo: string }[] };
function lerLocal(): Local { try { return { atividades: [], conquistas: [], pendentes: [], ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return { atividades: [], conquistas: [], pendentes: [] }; } }
function gravarLocal(l: Local) { try { localStorage.setItem(CHAVE, JSON.stringify({ ...l, atividades: l.atividades.slice(-2000) })); } catch { /* cheio */ } }

function somar(lista: Atividade[], dia: string, tipo: string) {
  const i = lista.findIndex((a) => a.dia === dia && a.tipo === tipo);
  if (i >= 0) lista[i] = { ...lista[i], qtd: lista[i].qtd + 1 }; else lista.push({ dia, tipo, qtd: 1 });
  return lista;
}

/** Registra uma atividade de hoje (1x por chamada). Offline guarda e envia depois. */
export async function registrar(tipo: TipoAtividade, logado: boolean) {
  const dia = hojeISO(); const l = lerLocal();
  somar(l.atividades, dia, tipo);
  if (logado) {
    const { error } = await supabase().rpc('ibnm_registrar_atividade', { p_tipo: tipo });
    if (error) l.pendentes.push({ dia, tipo });
    // envia o que ficou pendente
    if (!error && l.pendentes.length) { const p = l.pendentes; l.pendentes = []; for (const x of p) await supabase().rpc('ibnm_registrar_atividade', { p_tipo: x.tipo }).then(() => {}, () => {}); }
  }
  gravarLocal(l);
  return l;
}

/** Carrega o histórico (servidor quando logado; senão só o local). */
export async function carregar(logado: boolean): Promise<{ atividades: Atividade[]; conquistas: string[] }> {
  const l = lerLocal();
  if (!logado) return { atividades: l.atividades, conquistas: l.conquistas };
  const [{ data: a }, { data: c }] = await Promise.all([
    supabase().from('ibnm_atividade').select('dia,tipo,qtd').order('dia', { ascending: false }).limit(3000),
    supabase().from('ibnm_conquistas').select('chave'),
  ]);
  const atividades = (a as Atividade[] | null) || l.atividades;
  const conquistas = Array.from(new Set([...(c || []).map((x) => x.chave as string), ...l.conquistas]));
  gravarLocal({ ...l, atividades, conquistas });
  return { atividades, conquistas };
}

/** Dias seguidos até hoje (ou até ontem, se hoje ainda não teve atividade). */
export function sequencia(atividades: Atividade[], hoje = hojeISO()) {
  const dias = new Set(atividades.map((a) => a.dia));
  const d = new Date(hoje + 'T12:00:00');
  if (!dias.has(hoje)) d.setDate(d.getDate() - 1);
  let n = 0;
  for (;;) { const k = d.toISOString().slice(0, 10); if (!dias.has(k)) break; n++; d.setDate(d.getDate() - 1); }
  return { dias: n, hojeFeito: dias.has(hoje) };
}

export function totais(atividades: Atividade[]) {
  const t: Record<string, number> = {}; const dias = new Set<string>();
  for (const a of atividades) { t[a.tipo] = (t[a.tipo] || 0) + a.qtd; dias.add(a.dia); }
  return { ...t, dias: dias.size } as Record<string, number>;
}

/** Últimos N dias (para o gráfico semanal). */
export function ultimosDias(atividades: Atividade[], n = 7, hoje = hojeISO()) {
  const porDia: Record<string, number> = {};
  for (const a of atividades) porDia[a.dia] = (porDia[a.dia] || 0) + a.qtd;
  const out: { dia: string; qtd: number }[] = [];
  const d = new Date(hoje + 'T12:00:00'); d.setDate(d.getDate() - (n - 1));
  for (let i = 0; i < n; i++) { const k = d.toISOString().slice(0, 10); out.push({ dia: k, qtd: porDia[k] || 0 }); d.setDate(d.getDate() + 1); }
  return out;
}

/** Confere conquistas novas, grava e devolve as recém-ganhas. */
export async function conferirConquistas(atividades: Atividade[], jaTem: string[], logado: boolean, extras: { cursos?: number; notas?: number } = {}) {
  const seq = sequencia(atividades).dias; const t = totais(atividades);
  const valor = (c: Conquista) => c.de === 'seq' ? seq : c.de === 'dias' ? t.dias || 0 : c.de === 'curso' ? extras.cursos || 0 : c.de === 'notas' ? Math.max(extras.notas || 0, t.notas || 0) : t[c.de] || 0;
  const novas = CONQUISTAS.filter((c) => !jaTem.includes(c.chave) && valor(c) >= c.meta);
  if (!novas.length) return [];
  const l = lerLocal(); l.conquistas = Array.from(new Set([...l.conquistas, ...novas.map((c) => c.chave)])); gravarLocal(l);
  if (logado) await supabase().from('ibnm_conquistas').upsert(novas.map((c) => ({ chave: c.chave })), { onConflict: 'user_id,chave', ignoreDuplicates: true }).then(() => {}, () => {});
  return novas;
}

export function progressoConquista(c: Conquista, atividades: Atividade[], extras: { cursos?: number; notas?: number } = {}) {
  const seq = sequencia(atividades).dias; const t = totais(atividades);
  const v = c.de === 'seq' ? seq : c.de === 'dias' ? t.dias || 0 : c.de === 'curso' ? extras.cursos || 0 : c.de === 'notas' ? Math.max(extras.notas || 0, t.notas || 0) : t[c.de] || 0;
  return Math.min(1, v / c.meta);
}

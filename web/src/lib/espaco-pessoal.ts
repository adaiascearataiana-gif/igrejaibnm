'use client';

import { useSyncExternalStore } from 'react';
import { hojeISO } from '@/lib/datas';

const CHAVE = 'ibnm4.espaco-pessoal';
const ATIVO = 'ibnm4.espaco.ativo';
const EVENTO = 'ibnm4-espaco-atualizado';
export const ATALHOS_PADRAO = ['biblia', 'devocional', 'agenda', 'oracao', 'midia', 'radio'];
export type Espaco = { atalhos: string[]; eventos: string[]; tarefas: Record<string, boolean> };
const INICIAL: Espaco = { atalhos: ATALHOS_PADRAO, eventos: [], tarefas: {} };
const VAZIO = JSON.stringify(INICIAL);

function chaveAtual() {
  try { const id = localStorage.getItem(ATIVO); return id ? CHAVE + '.' + id : CHAVE; } catch { return CHAVE; }
}
function lerTexto() {
  try { return localStorage.getItem(chaveAtual()) || VAZIO; } catch { return VAZIO; }
}
function assinar(callback: () => void) {
  const externo = (e: StorageEvent) => { if (e.key?.startsWith(CHAVE) || e.key === ATIVO || e.key === null) callback(); };
  window.addEventListener('storage', externo);
  window.addEventListener(EVENTO, callback);
  return () => { window.removeEventListener('storage', externo); window.removeEventListener(EVENTO, callback); };
}
function decodificar(texto: string): Espaco {
  try {
    const v = JSON.parse(texto);
    return { atalhos: Array.isArray(v.atalhos) ? v.atalhos.filter((x: unknown) => typeof x === 'string').slice(0, 6) : ATALHOS_PADRAO,
      eventos: Array.isArray(v.eventos) ? v.eventos.filter((x: unknown) => typeof x === 'string') : [],
      tarefas: v.tarefas && typeof v.tarefas === 'object' ? v.tarefas : {} };
  } catch { return INICIAL; }
}
export function useEspacoPessoal() {
  const texto = useSyncExternalStore(assinar, lerTexto, () => VAZIO);
  return decodificar(texto);
}
export function atualizarEspaco(alterar: (atual: Espaco) => Espaco) {
  const novo = alterar(decodificar(lerTexto()));
  try { localStorage.setItem(chaveAtual(), JSON.stringify(novo)); window.dispatchEvent(new Event(EVENTO)); return true; }
  catch { return false; }
}
export function alternarEvento(id: string) {
  return atualizarEspaco((e) => ({ ...e, eventos: e.eventos.includes(id) ? e.eventos.filter((x) => x !== id) : [...e.eventos, id] }));
}
export function inicioSemana(hoje = new Date()) {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return hojeISO(d);
}

export const lerEspaco = () => decodificar(lerTexto());
export function selecionarEspaco(id: string | null) {
  try { if (id) localStorage.setItem(ATIVO, id); else localStorage.removeItem(ATIVO); window.dispatchEvent(new Event(EVENTO)); } catch { /* armazenamento indisponível */ }
}
export function substituirEspaco(dados: Espaco) {
  return atualizarEspaco(() => decodificar(JSON.stringify(dados)));
}
export const eventoEspaco = EVENTO;

export function apagarEspacoLocal(id: string) {
  try { localStorage.removeItem(CHAVE + '.' + id); } catch { /* armazenamento indisponível */ }
}

export function contaEspacoAtiva() {
  try { return localStorage.getItem(ATIVO); } catch { return null; }
}

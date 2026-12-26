/* Leitura em voz alta (Bíblia, devocional) com a síntese de voz do próprio aparelho — funciona offline. */
'use client';

type Ouvinte = (estado: Estado) => void;
export type Estado = { tocando: boolean; pausado: boolean; indice: number; total: number; suportado: boolean };

const estado: Estado = { tocando: false, pausado: false, indice: -1, total: 0, suportado: false };
const ouvintes = new Set<Ouvinte>();
let trechos: string[] = []; let velocidade = 1; let vozEscolhida: SpeechSynthesisVoice | null = null; let cancelando = false;

const avisar = () => ouvintes.forEach((o) => o({ ...estado }));
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

export function suportado() { return !!synth(); }

export function vozesPt(): SpeechSynthesisVoice[] {
  const s = synth(); if (!s) return [];
  const todas = s.getVoices();
  const pt = todas.filter((v) => /^pt([-_]BR)?$/i.test(v.lang) || v.lang.toLowerCase().startsWith('pt-br'));
  // prefere vozes "naturais"/do Google/Microsoft em pt-BR
  return pt.sort((a, b) => Number(/natural|google|luciana|francisca|camila/i.test(b.name)) - Number(/natural|google|luciana|francisca|camila/i.test(a.name)));
}
export function definirVoz(nome: string | null) { vozEscolhida = vozesPt().find((v) => v.name === nome) || null; try { localStorage.setItem('ibnm3.voz', nome || ''); } catch { /* ok */ } }
export function definirVelocidade(v: number) { velocidade = v; try { localStorage.setItem('ibnm3.voz.vel', String(v)); } catch { /* ok */ } }
export function velocidadeAtual() { return velocidade; }

function falarIndice(i: number) {
  const s = synth(); if (!s) return;
  if (i >= trechos.length) { estado.tocando = false; estado.pausado = false; estado.indice = -1; avisar(); return; }
  estado.indice = i; avisar();
  const u = new SpeechSynthesisUtterance(trechos[i].replace(/\s+/g, ' ').trim() || ' ');
  u.lang = 'pt-BR'; u.rate = velocidade; u.pitch = 1;
  const v = vozEscolhida || vozesPt()[0]; if (v) u.voice = v;
  u.onend = () => { if (!cancelando) falarIndice(i + 1); };
  u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled' && !cancelando) falarIndice(i + 1); };
  s.speak(u);
}

/** Começa a ler uma lista de trechos (ex.: versículos) a partir do índice dado. */
export function ler(lista: string[], aPartirDe = 0) {
  const s = synth(); if (!s) return;
  try { velocidade = Number(localStorage.getItem('ibnm3.voz.vel')) || velocidade; const n = localStorage.getItem('ibnm3.voz'); if (n) vozEscolhida = vozesPt().find((v) => v.name === n) || null; } catch { /* ok */ }
  parar();
  cancelando = false; trechos = lista; estado.total = lista.length; estado.tocando = true; estado.pausado = false; estado.suportado = true;
  // alguns navegadores precisam de um tique após cancel()
  setTimeout(() => falarIndice(aPartirDe), 60);
}
export function pausar() { const s = synth(); if (!s || !estado.tocando) return; s.pause(); estado.pausado = true; avisar(); }
export function continuar() { const s = synth(); if (!s) return; s.resume(); estado.pausado = false; avisar(); }
export function parar() { const s = synth(); if (!s) return; cancelando = true; s.cancel(); estado.tocando = false; estado.pausado = false; estado.indice = -1; avisar(); }
export function pular(delta: number) { if (!estado.tocando) return; const i = Math.max(0, Math.min(trechos.length - 1, estado.indice + delta)); cancelando = true; synth()?.cancel(); setTimeout(() => { cancelando = false; falarIndice(i); }, 60); }
export function observar(o: Ouvinte) { ouvintes.add(o); o({ ...estado, suportado: suportado() }); return () => { ouvintes.delete(o); }; }

// iOS/Safari descarrega a fala se a página fica em segundo plano; paramos para não "pular" trechos.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden && estado.tocando && !estado.pausado) pausar(); });

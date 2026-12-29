'use client';
import { supabase } from '@/lib/supabase';
import { contaEspacoAtiva, apagarEspacoLocal, eventoEspaco, lerEspaco, selecionarEspaco, substituirEspaco, type Espaco } from '@/lib/espaco-pessoal';

type Nuvem = { dados: Espaco; versao: number; lembretes: boolean };
type Config = { versao: number; ultimo: string; lembretes: boolean; conflito?: boolean };
const sinal = 'ibnm4-sync-status';
const sinalErro = 'ibnm4-sync-erro';
const erros: Record<string, string> = {};
const prefixo = 'ibnm4.sync.';
const ler = (id: string): Config | null => { try { return JSON.parse(localStorage.getItem(prefixo + id) || 'null'); } catch { return null; } };
const gravar = (id: string, c: Config) => { localStorage.setItem(prefixo + id, JSON.stringify(c)); window.dispatchEvent(new Event(sinal)); };
const serial = () => JSON.stringify(lerEspaco());
async function remoto(id: string): Promise<Nuvem | null> {
  const { data, error } = await supabase().from('ibnm_espacos_pessoais').select('dados,versao,lembretes').eq('user_id', id).maybeSingle();
  if (error) throw error;
  return data as Nuvem | null;
}
let emCurso = false;
export function erroSync(id: string | null) { return id ? erros[id] || '' : ''; }
export const eventoErroSync = sinalErro;
export function estadoSync(id: string | null) { return id ? ler(id) : null; }
export async function ativarSync(id: string) {
  const dadosLocais = lerEspaco();
  const nuvem = await remoto(id);
  selecionarEspaco(id);
  if (nuvem) {
    substituirEspaco(nuvem.dados);
    gravar(id, { versao: nuvem.versao, ultimo: serial(), lembretes: nuvem.lembretes });
  } else {
    // Copia a seleção do aparelho para a conta nova.
    const dados = dadosLocais;
    substituirEspaco(dados);
    const { data, error } = await supabase().rpc('ibnm_espaco_conta_salvar', { p_user: id, p_dados: dados, p_versao: 0 });
    if (error) { selecionarEspaco(null); throw error; }
    gravar(id, { versao: Number(data), ultimo: JSON.stringify(dados), lembretes: false });
  }
}
export function desativarSync(id: string) {
  localStorage.removeItem(prefixo + id);
  selecionarEspaco(null);
  apagarEspacoLocal(id);
  window.dispatchEvent(new Event(sinal));
}
export async function definirLembretes(id: string, ativo: boolean) {
  const { error } = await supabase().rpc('ibnm_espaco_conta_lembretes', { p_user: id, p_ativo: ativo });
  if (error) throw error;
  const c = ler(id); if (c) gravar(id, { ...c, lembretes: ativo });
}
export async function sincronizar(id: string) {
  const c = ler(id);
  if (!c || emCurso || c.conflito) return;
  emCurso = true;
  try {
    const nuvem = await remoto(id);
    if (contaEspacoAtiva() !== id || !ler(id)) return;
    const atual = serial();
    if (!nuvem || nuvem.versao !== c.versao) {
      if (atual !== c.ultimo) { gravar(id, { ...c, conflito: true }); return; }
      if (!nuvem) { gravar(id, { ...c, conflito: true }); return; }
      substituirEspaco(nuvem.dados);
      gravar(id, { versao: nuvem.versao, ultimo: serial(), lembretes: nuvem.lembretes });
      if (erros[id]) { delete erros[id]; window.dispatchEvent(new Event(sinalErro)); }
      return;
    }
    if (atual !== c.ultimo) {
      const { data, error } = await supabase().rpc('ibnm_espaco_conta_salvar', { p_user: id, p_dados: JSON.parse(atual), p_versao: c.versao });
      if (error) { if (error.code === '40001') gravar(id, { ...c, conflito: true }); throw error; }
      if (contaEspacoAtiva() === id && ler(id)) gravar(id, { versao: Number(data), ultimo: atual, lembretes: nuvem.lembretes });
    }
    if (erros[id]) { delete erros[id]; window.dispatchEvent(new Event(sinalErro)); }
  } catch (e) {
    erros[id] = 'Não foi possível sincronizar. Suas alterações permanecem neste aparelho.';
    window.dispatchEvent(new Event(sinalErro));
    throw e;
  } finally { emCurso = false; }
}
export async function resolverSync(id: string, manterLocal: boolean) {
  const nuvem = await remoto(id);
  if (manterLocal) {
    const dados = lerEspaco();
    const { data, error } = await supabase().rpc('ibnm_espaco_conta_salvar', { p_user: id, p_dados: dados, p_versao: nuvem?.versao || 0 });
    if (error) throw error;
    gravar(id, { versao: Number(data), ultimo: JSON.stringify(dados), lembretes: nuvem?.lembretes || false });
  } else if (nuvem) {
    substituirEspaco(nuvem.dados);
    gravar(id, { versao: nuvem.versao, ultimo: serial(), lembretes: nuvem.lembretes });
  } else { desativarSync(id); }
}
export const eventoSync = sinal;
export function iniciarSync(id: string | null) {
  let timer: ReturnType<typeof setTimeout>;
  const executar = () => {
    clearTimeout(timer);
    if (id && ler(id)) timer = setTimeout(() => { sincronizar(id).catch(() => {}); }, 600);
  };
  const configurar = () => {
    selecionarEspaco(id && ler(id) ? id : null);
    executar();
  };
  const visivel = () => { if (document.visibilityState === 'visible') executar(); };
  window.addEventListener(eventoEspaco, executar);
  window.addEventListener(sinal, configurar);
  window.addEventListener('online', executar);
  document.addEventListener('visibilitychange', visivel);
  const intervalo = setInterval(visivel, 60000);
  configurar();
  return () => { clearTimeout(timer); clearInterval(intervalo); window.removeEventListener(eventoEspaco, executar); window.removeEventListener(sinal, configurar); window.removeEventListener('online', executar); document.removeEventListener('visibilitychange', visivel); };
}

export async function apagarSync(id: string) {
  const { error } = await supabase().rpc('ibnm_espaco_conta_apagar', { p_user: id });
  if (error) throw error;
  localStorage.removeItem(prefixo + id);
  selecionarEspaco(null);
  apagarEspacoLocal(id);
  window.dispatchEvent(new Event(sinal));
}

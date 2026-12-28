'use client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CFG } from './config';

let cliente: SupabaseClient | null = null;

/** Cliente único do Supabase no navegador (sessão guardada no localStorage). */
export function supabase(): SupabaseClient {
  if (!cliente) {
    cliente = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'ibnm3.sessao' },
    });
  }
  return cliente;
}

/* ---------- cache simples no aparelho (funciona sem internet) ---------- */
const PREFIXO = 'ibnm3.cache.';

export function cachePegar<T>(chave: string): { em: number; dados: T } | null {
  if (typeof window === 'undefined' || chave.startsWith('adm.')) return null;
  try {
    const c = JSON.parse(localStorage.getItem(PREFIXO + chave) || 'null');
    return c && c.dados !== undefined ? c : null;
  } catch { return null; }
}

export function cacheGuardar<T>(chave: string, dados: T) {
  if (typeof window === 'undefined' || chave.startsWith('adm.')) return;
  try { localStorage.setItem(PREFIXO + chave, JSON.stringify({ em: Date.now(), dados })); } catch { /* cheio */ }
}

export function mensagemErro(e: unknown): string {
  if (!e) return 'Algo deu errado.';
  if (typeof e === 'string') return e;
  const m = (e as { message?: string }).message || '';
  if (/fetch|network|Failed/i.test(m)) return 'Sem conexão com a internet.';
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar.';
  if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Tente entrar.';
  if (/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/row-level security|permission denied/i.test(m)) return 'Você não tem permissão para isso.';
  return m || 'Algo deu errado.';
}

/** Remove cópias administrativas antigas que versões anteriores guardaram no aparelho. */
export function limparCacheAdministrativo() {
  if (typeof window === 'undefined') return;
  try {
    for (const chave of Object.keys(localStorage)) {
      if (chave.startsWith(PREFIXO + 'adm.')) localStorage.removeItem(chave);
    }
  } catch { /* armazenamento indisponível */ }
}

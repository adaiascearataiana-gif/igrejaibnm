'use client';
/* Provedores globais: tema, configuração da igreja, usuário logado, avisos (toast) */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CONFIG_PADRAO, type ConfigIgreja } from '@/lib/config';
import { cacheGuardar, cachePegar, limparCacheAdministrativo, supabase } from '@/lib/supabase';
import type { Perfil } from '@/lib/tipos';
import { iniciarSync } from '@/lib/sincronizacao-espaco';

/* ---------------- TEMA ---------------- */
export type Tema = 'claro' | 'escuro' | 'auto';
type TemaCtx = { tema: Tema; escuro: boolean; definir: (t: Tema) => void; fonte: number; definirFonte: (n: number) => void };
const TemaContexto = createContext<TemaCtx>({ tema: 'auto', escuro: false, definir: () => {}, fonte: 1, definirFonte: () => {} });
export const useTema = () => useContext(TemaContexto);

function aplicarTema(t: Tema) {
  const escuro = t === 'escuro' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', escuro ? '#0b1620' : '#f6f3ee');
  return escuro;
}

/* ---------------- TOAST ---------------- */
type ToastCtx = { toast: (msg: string, tipo?: 'ok' | 'erro') => void };
const ToastContexto = createContext<ToastCtx>({ toast: () => {} });
export const useToast = () => useContext(ToastContexto);

/* ---------------- CONFIG ---------------- */
const ConfigContexto = createContext<{ cfg: ConfigIgreja; recarregar: () => Promise<void> }>({ cfg: CONFIG_PADRAO, recarregar: async () => {} });
export const useConfig = () => useContext(ConfigContexto).cfg;
export const useRecarregarConfig = () => useContext(ConfigContexto).recarregar;

/* ---------------- AUTH ---------------- */
type AuthCtx = {
  sessao: Session | null; perfil: Perfil | null; secoes: string[]; pronto: boolean;
  logado: boolean; ehAdm: boolean; ehPrincipal: boolean; pode: (chave: string) => boolean; ehGestor: boolean;
  sair: () => Promise<void>; recarregarPerfil: () => Promise<void>;
};
const AuthContexto = createContext<AuthCtx>({ sessao: null, perfil: null, secoes: [], pronto: false, logado: false, ehAdm: false, ehPrincipal: false, pode: () => false, ehGestor: false, sair: async () => {}, recarregarPerfil: async () => {} });
export const useAuth = () => useContext(AuthContexto);

export function Provedores({ children }: { children: ReactNode }) {
  /* tema */
  const [tema, setTema] = useState<Tema>('auto');
  const [escuro, setEscuro] = useState(false);
  const [fonte, setFonte] = useState(1);
  useEffect(() => {
    const t = (localStorage.getItem('ibnm3.tema') as Tema) || 'auto';
    setTema(t); setEscuro(aplicarTema(t));
    const f = Number(localStorage.getItem('ibnm3.fonte') || 1); setFonte(f);
    document.documentElement.style.setProperty('--escala', String(f));
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const ouvir = () => { const at = (localStorage.getItem('ibnm3.tema') as Tema) || 'auto'; if (at === 'auto') setEscuro(aplicarTema('auto')); };
    mq.addEventListener('change', ouvir);
    return () => mq.removeEventListener('change', ouvir);
  }, []);
  const definir = useCallback((t: Tema) => { localStorage.setItem('ibnm3.tema', t); setTema(t); setEscuro(aplicarTema(t)); }, []);
  const definirFonte = useCallback((n: number) => { localStorage.setItem('ibnm3.fonte', String(n)); setFonte(n); document.documentElement.style.setProperty('--escala', String(n)); }, []);

  /* toast */
  const [toasts, setToasts] = useState<{ id: number; msg: string; tipo: 'ok' | 'erro' }[]>([]);
  const toast = useCallback((msg: string, tipo: 'ok' | 'erro' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, tipo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  /* config */
  const [cfg, setCfg] = useState<ConfigIgreja>(CONFIG_PADRAO);
  const recarregarCfg = useCallback(async () => {
    const sb = supabase();
    const { data: publica, error: erroPublico } = await sb.rpc('ibnm_config_publica');
    if (erroPublico) throw erroPublico;
    const configPublica = { ...CONFIG_PADRAO, ...((publica || {}) as ConfigIgreja) };
    let v = configPublica;
    const { data: { user } } = await sb.auth.getUser();
    if (user) {
      const { data: ehPrincipal, error: erroPrincipal } = await sb.rpc('ibnm_e_principal');
      if (!erroPrincipal && ehPrincipal === true) {
        const { data: privada, error: erroPrivado } = await sb.rpc('ibnm_config_admin');
        if (!erroPrivado && privada) v = { ...CONFIG_PADRAO, ...(privada as ConfigIgreja) };
      }
    }
    setCfg((anterior) => JSON.stringify(anterior) === JSON.stringify(v) ? anterior : v);
    // Cache only the public projection; never persist the admin-only JSON locally.
    cacheGuardar('config', configPublica);
  }, []);
  useEffect(() => { const c = cachePegar<ConfigIgreja>('config'); if (c) setCfg({ ...CONFIG_PADRAO, ...c.dados }); recarregarCfg().catch(() => {}); }, [recarregarCfg]);

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === 'visible' && !location.pathname.startsWith('/admin')) recarregarCfg().catch(() => {});
    };
    const t = setInterval(atualizar, 60000);
    document.addEventListener('visibilitychange', atualizar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', atualizar); };
  }, [recarregarCfg]);

  /* auth */
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [secoes, setSecoes] = useState<string[]>([]);
  const [principal, setPrincipal] = useState(false);
  const [pronto, setPronto] = useState(false);

  const recarregarPerfil = useCallback(async () => {
    const sb = supabase();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { setPerfil(null); setSecoes([]); setPrincipal(false); cacheGuardar('perfil', null); return; }
    let { data: p } = await sb.from('ibnm_perfis').select('*').eq('id', user.id).maybeSingle();
    if (!p) {
      const meta = user.user_metadata || {};
      const novo = { id: user.id, nome: meta.nome || meta.full_name || meta.name || (user.email || '').split('@')[0], email: user.email || '', foto_url: meta.avatar_url || meta.picture || '', origem: user.app_metadata?.provider || 'email' };
      await sb.from('ibnm_perfis').upsert(novo, { onConflict: 'id' });
      p = (await sb.from('ibnm_perfis').select('*').eq('id', user.id).maybeSingle()).data;
    }
    setPerfil(p as Perfil); cacheGuardar('perfil', p);
    const [secoesRes, principalRes] = await Promise.all([
      sb.rpc('ibnm_minhas_secoes'), sb.rpc('ibnm_e_principal'),
    ]);
    setSecoes(Array.isArray(secoesRes.data) ? (secoesRes.data as string[]) : []);
    setPrincipal(principalRes.data === true);
  }, []);

  useEffect(() => {
    const sb = supabase();
    limparCacheAdministrativo();
    sb.auth.getSession().then(async ({ data }) => {
      setSessao(data.session);
      const pc = cachePegar<Perfil>('perfil')?.dados;
      if (data.session && pc?.id === data.session.user.id) setPerfil({ ...pc, is_adm: false });
      if (data.session) await recarregarPerfil().catch(() => {});
      else { setPerfil(null); cacheGuardar('perfil', null); }
      await recarregarCfg().catch(() => {});
      setPronto(true);
    }).catch(() => setPronto(true));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => {
      setSessao(s);
      if (s) recarregarPerfil().catch(() => {}); else { setPerfil(null); setSecoes([]); setPrincipal(false); cacheGuardar('perfil', null); }
      recarregarCfg().catch(() => {});
    });
    return () => sub.subscription.unsubscribe();
  }, [recarregarPerfil, recarregarCfg]);

  useEffect(() => {
    if (!pronto) return;
    return iniciarSync(sessao?.user.id || null);
  }, [pronto, sessao?.user.id]);

  const sair = useCallback(async () => { await supabase().auth.signOut(); setPerfil(null); setSecoes([]); setPrincipal(false); cacheGuardar('perfil', null); }, []);

  const auth = useMemo<AuthCtx>(() => {
    const ehAdm = !!perfil?.is_adm;
    return {
      sessao, perfil, secoes, pronto, logado: !!sessao, ehAdm, ehPrincipal: principal,
      pode: (chave) => ehAdm || secoes.includes(chave), ehGestor: ehAdm || secoes.length > 0,
      sair, recarregarPerfil,
    };
  }, [sessao, perfil, secoes, pronto, sair, recarregarPerfil, principal]);

  return (
    <TemaContexto.Provider value={{ tema, escuro, definir, fonte, definirFonte }}>
      <ToastContexto.Provider value={{ toast }}>
        <ConfigContexto.Provider value={{ cfg, recarregar: recarregarCfg }}>
          <AuthContexto.Provider value={auth}>
            {children}
            <div className="toasts" aria-live="polite">
              {toasts.map((t) => <div key={t.id} className={`toast ${t.tipo === 'erro' ? 'toast-erro' : ''}`}>{t.msg}</div>)}
            </div>
          </AuthContexto.Provider>
        </ConfigContexto.Provider>
      </ToastContexto.Provider>
    </TemaContexto.Provider>
  );
}

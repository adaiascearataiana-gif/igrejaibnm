'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cacheGuardar, cachePegar, mensagemErro } from '@/lib/supabase';

type Estado<T> = { dados: T | null; carregando: boolean; erro: string; doCache: boolean };

/**
 * Busca dados com "cache primeiro": mostra o que está salvo no aparelho na hora
 * e atualiza por trás quando a internet responde. `chave` identifica o cache.
 */
export function useDados<T>(chave: string | null, buscar: () => Promise<T>, deps: unknown[] = []) {
  // Começa vazio no servidor e no cliente (mesmo HTML); o cache do aparelho entra no primeiro efeito.
  const [st, setSt] = useState<Estado<T>>({ dados: null, carregando: true, erro: '', doCache: false });
  const buscarRef = useRef(buscar);
  buscarRef.current = buscar;
  const vivo = useRef(true);
  const requisicao = useRef(0);

  const recarregar = useCallback(async () => {
    if (!chave) return;
    const numero = ++requisicao.current;
    try {
      const d = await buscarRef.current();
      if (!vivo.current || numero !== requisicao.current) return;
      if (chave) cacheGuardar(chave, d);
      setSt({ dados: d, carregando: false, erro: '', doCache: false });
    } catch (e) {
      if (!vivo.current || numero !== requisicao.current) return;
      setSt((s) => ({ ...s, carregando: false, erro: s.dados ? '' : mensagemErro(e) }));
    }
  }, [chave]);

  useEffect(() => {
    vivo.current = true;
    if (!chave) {
      setSt({ dados: null, carregando: false, erro: '', doCache: false });
      return () => { vivo.current = false; requisicao.current++; };
    }
    const c = cachePegar<T>(chave);
    if (c) setSt({ dados: c.dados, carregando: false, erro: '', doCache: true });
    else setSt({ dados: null, carregando: true, erro: '', doCache: false });
    recarregar();
    return () => { vivo.current = false; requisicao.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, recarregar, ...deps]);

  return { ...st, recarregar };
}

/** Carrega uma vez quando o componente aparece (sem cache). */
export function useAoMontar(fn: () => void | Promise<void>, deps: unknown[] = []) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fn(); }, deps);
}

export function useRelogio(intervaloMs = 1000) {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), intervaloMs); return () => clearInterval(t); }, [intervaloMs]);
  return agora;
}

export function useLocal<T>(chave: string, padrao: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(padrao);
  useEffect(() => { try { const s = localStorage.getItem(chave); if (s !== null) setV(JSON.parse(s)); } catch { /* ignora */ } }, [chave]);
  const gravar = useCallback((nv: T) => { setV(nv); try { localStorage.setItem(chave, JSON.stringify(nv)); } catch { /* cheio */ } }, [chave]);
  return [v, gravar];
}

'use client';
import { useAuth } from '@/hooks/useApp';

export function usePodeSecao() {
  const { pode, ehAdm } = useAuth();
  return (s: string) => (s === 'radio' || s === 'admin' ? ehAdm : pode(s));
}

/** A permissão granular convive com os acessos antigos por setor. */
export function usePodeRecurso() {
  const { pode, ehAdm } = useAuth();
  return (chave: string, secao: string) => {
    if (ehAdm || pode('area:' + chave)) return true;
    if (secao === 'radio') return false;
    if (chave === 'grupos') return pode('ministerios');
    return pode(secao);
  };
}

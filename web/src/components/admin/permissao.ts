'use client';
import { useAuth } from '@/hooks/useApp';
/** Rádio e configurações gerais são só do administrador geral; as demais áreas seguem ibnm_secoes. */
export function usePodeSecao() {
  const { pode, ehAdm } = useAuth();
  return (s: string) => (s === 'radio' || s === 'admin' ? ehAdm : pode(s));
}

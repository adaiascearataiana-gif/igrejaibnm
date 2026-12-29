'use client';
import { useAuth } from '@/hooks/useApp';

export function usePodeSecao() {
  const { pode, ehAdm } = useAuth();
  return (s: string) => (s === 'radio' || s === 'admin' ? ehAdm : pode(s));
}

/** A permissão granular convive com os acessos antigos por setor. */
const AREA_POR_SECAO: Record<string, string> = {
  social: 'acao-social',
  patrimonio: 'patrimonio',
  infantil: 'infantil',
};

export function usePodeRecurso() {
  const { pode, ehAdm } = useAuth();
  return (chave: string, secao: string) => {
    const area = AREA_POR_SECAO[secao];
    if (ehAdm || pode('area:' + chave) || (!!area && pode('area:' + area))) return true;
    if (secao === 'radio') return false;
    if (chave === 'grupos') return pode('ministerios');
    return pode(secao);
  };
}

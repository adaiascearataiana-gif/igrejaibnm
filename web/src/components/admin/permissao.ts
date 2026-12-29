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
  recepcao: 'recepcao',
  visitacao: 'visitacao',
  diaconia: 'diaconia',
  fiscal: 'fiscal',
  homens: 'homens',
  mulheres: 'mulheres',
  missoes: 'missoes',
  familia: 'familia',
  evangelismo: 'evangelismo',
  comunicacao: 'comunicacao',
  intercessao: 'intercessao',
};

const AREA_POR_RECURSO: Record<string, string> = {
  assembleias: 'atas',
  atas: 'atas',
  'presencas-assembleia': 'atas',
  'deliberacoes-assembleia': 'atas',
  'documentos-oficiais': 'documentos-oficiais',
  protocolo: 'protocolo',
  'processos-eclesiasticos': 'processos-eclesiasticos',
  familias: 'familias',
  'familia-membros': 'familias',
  revistas: 'revistas',
  'revistas-movimentacoes': 'revistas',
};

export function usePodeRecurso() {
  const { pode, ehAdm } = useAuth();
  return (chave: string, secao: string) => {
    // O Ministério de Música é administrado exclusivamente no app/repositório MM IBNM.
    if (chave === 'louvor' || chave === 'setlists') return false;
    const area = AREA_POR_SECAO[secao] || AREA_POR_RECURSO[chave];
    if (ehAdm || pode('area:' + chave) || (!!area && pode('area:' + area))) return true;
    if (secao === 'radio') return false;
    if (chave === 'grupos') return pode('ministerios');
    return pode(secao);
  };
}

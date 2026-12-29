'use client';
import Link from 'next/link';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { usePodeRecurso } from '@/components/admin/permissao';
import { Cabecalho, Esqueleto, Vazio } from '@/components/ui';

type Acesso = { chave: string; secao: string };
type Indicador = { chave: string; titulo: string; descricao: string; href: string; recursos: Acesso[] };

const INDICADORES: Indicador[] = [
  { chave: 'social_projetos', titulo: 'Projetos sociais', descricao: 'Projetos cadastrados', href: '/admin/social-projetos', recursos: [{ chave: 'social-projetos', secao: 'social' }] },
  { chave: 'social_atendimentos_7d', titulo: 'Atendimentos sociais', descricao: 'Últimos 7 dias', href: '/admin/social-atendimentos', recursos: [{ chave: 'social-atendimentos', secao: 'social' }] },
  { chave: 'social_doacoes', titulo: 'Doações', descricao: 'Itens registrados', href: '/admin/social-doacoes', recursos: [{ chave: 'social-doacoes', secao: 'social' }] },
  { chave: 'patrimonio_bens', titulo: 'Bens patrimoniais', descricao: 'Itens ativos no inventário', href: '/admin/patrimonio-bens', recursos: [{ chave: 'patrimonio-bens', secao: 'patrimonio' }] },
  { chave: 'patrimonio_manutencao', titulo: 'Em manutenção', descricao: 'Bens que exigem manutenção', href: '/admin/patrimonio-bens', recursos: [{ chave: 'patrimonio-bens', secao: 'patrimonio' }] },
  { chave: 'infantil_turmas_ativas', titulo: 'Turmas infantis', descricao: 'Turmas ativas', href: '/admin/infantil-turmas', recursos: [{ chave: 'infantil-turmas', secao: 'infantil' }] },
  { chave: 'infantil_criancas_ativas', titulo: 'Crianças cadastradas', descricao: 'Cadastros ativos', href: '/admin/infantil-criancas', recursos: [{ chave: 'infantil-criancas', secao: 'infantil' }] },
  { chave: 'infantil_presencas_30d', titulo: 'Presenças infantis', descricao: 'Últimos 30 dias', href: '/admin/infantil-frequencia', recursos: [{ chave: 'infantil-frequencia', secao: 'infantil' }] },
  { chave: 'assembleias_proximas_30d', titulo: 'Assembleias próximas', descricao: 'Próximos 30 dias', href: '/admin/assembleias', recursos: [{ chave: 'assembleias', secao: 'secretaria' }] },
  { chave: 'atas_pendentes', titulo: 'Atas pendentes', descricao: 'Rascunhos e atas em revisão', href: '/admin/atas', recursos: [{ chave: 'atas', secao: 'secretaria' }] },
  { chave: 'documentos_emitidos', titulo: 'Documentos emitidos', descricao: 'Documentos ainda válidos', href: '/admin/documentos-oficiais', recursos: [{ chave: 'documentos-oficiais', secao: 'secretaria' }] },
  { chave: 'protocolos_pendentes', titulo: 'Protocolos pendentes', descricao: 'Aguardando encaminhamento ou conclusão', href: '/admin/protocolo', recursos: [{ chave: 'protocolo', secao: 'secretaria' }] },
  { chave: 'processos_pendentes', titulo: 'Processos eclesiásticos', descricao: 'Solicitações ainda não concluídas', href: '/admin/processos-eclesiasticos', recursos: [{ chave: 'processos-eclesiasticos', secao: 'secretaria' }] },
  { chave: 'familias_ativas', titulo: 'Famílias', descricao: 'Núcleos familiares ativos', href: '/admin/familias', recursos: [{ chave: 'familias', secao: 'secretaria' }] },
  { chave: 'revistas_estoque_baixo', titulo: 'Revistas com estoque baixo', descricao: 'No limite mínimo ou abaixo dele', href: '/admin/revistas', recursos: [{ chave: 'revistas', secao: 'revistas' }] },
  { chave: 'revistas_movimentacoes_30d', titulo: 'Movimentações de revistas', descricao: 'Últimos 30 dias', href: '/admin/revistas-movimentacoes', recursos: [{ chave: 'revistas-movimentacoes', secao: 'revistas' }] },
  { chave: 'ministerios_atividades_30d', titulo: 'Atividades ministeriais', descricao: 'Últimos 30 dias nas áreas liberadas', href: '/admin/missoes', recursos: [
    { chave: 'missoes', secao: 'missoes' }, { chave: 'jovens', secao: 'jovens' }, { chave: 'mulheres', secao: 'mulheres' },
    { chave: 'homens', secao: 'homens' }, { chave: 'familia', secao: 'familia' }, { chave: 'evangelismo', secao: 'evangelismo' },
    { chave: 'diaconia', secao: 'diaconia' }, { chave: 'recepcao', secao: 'recepcao' }, { chave: 'comunicacao', secao: 'comunicacao' },
    { chave: 'intercessao', secao: 'intercessao' },
  ] },
];

export default function RelatoriosPorArea() {
  const pode = usePodeRecurso();
  const visiveis = INDICADORES.filter((i) => i.recursos.some((r) => pode(r.chave, r.secao)));
  const { dados, carregando, erro, recarregar } = useDados<Record<string, number>>(visiveis.length ? 'adm.indicadores.secretaria' : null, async () => {
    const { data, error } = await supabase().rpc('ibnm_secretaria_indicadores');
    if (error) throw error;
    return (data || {}) as Record<string, number>;
  });

  const exportarCsv = () => {
    const linhas = [['Indicador', 'Valor'], ...visiveis.map((i) => [i.titulo, String(Number(dados?.[i.chave] || 0))])];
    const csv = '\uFEFF' + linhas.map((linha) => linha.map((v) => '"' + v.replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const arquivo = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url; link.download = 'relatorios-ibnm.csv'; link.click();
    URL.revokeObjectURL(url);
  };

  if (!visiveis.length) return <Vazio titulo="Relatórios sem acesso" texto="O administrador principal ainda não liberou uma área com relatórios para sua conta." />;
  return <div className="space-y-4">
    <Cabecalho titulo="Relatórios por área" sub="Indicadores agregados, limitados às permissões liberadas para sua conta." voltar={false} grande />
    <div className="nao-imprimir flex flex-wrap gap-2">
      <button className="btn btn-sec btn-sm" onClick={() => recarregar()}>Atualizar números</button>
      <button className="btn btn-sec btn-sm" onClick={() => window.print()}>Imprimir / Salvar PDF</button>
      <button className="btn btn-sec btn-sm" onClick={exportarCsv} disabled={carregando || !!erro}>Exportar CSV</button>
    </div>
    {carregando ? <Esqueleto n={4} /> : erro ? <div className="cartao p-4"><p>{erro}</p><button className="btn btn-sec btn-sm mt-2" onClick={() => recarregar()}>Tentar novamente</button></div> : (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {visiveis.map((i) => { const acesso = i.recursos.find((r) => pode(r.chave, r.secao)); const href = acesso ? `/admin/${acesso.chave}` : i.href; return <Link key={i.chave} href={href} className="cartao p-4">
          <b className="display text-3xl block">{Number(dados?.[i.chave] || 0).toLocaleString('pt-BR')}</b>
          <span className="font-semibold block mt-2">{i.titulo}</span>
          <small className="suave">{i.descricao}</small>
        </Link>; })}
      </div>
    )}
    <style jsx global>{`
      @media print {
        body { background: #fff !important; }
        .nao-imprimir { display: none !important; }
        .cartao { box-shadow: none !important; break-inside: avoid; }
      }
    `}</style>
  </div>;
}

'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, MessageCircle, Activity, History, GraduationCap, Bell, CalendarDays, Film, HeartHandshake, Users, Settings, Search, ShieldCheck, LayoutGrid, BookOpen, Radio, Wallet, HandHeart, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/hooks/useApp';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { RECURSOS, SECOES_INFO } from '@/lib/admin-recursos';
import { usePodeRecurso } from '@/components/admin/permissao';

const ICONES: Record<string, LucideIcon> = {
  conteudo: BookOpen, cuidado: HeartHandshake, comunidade: Users, ministerios: HandHeart,
  secretaria: CalendarDays, financeiro: Wallet, radio: Radio, push: Bell,
  social: HeartHandshake, patrimonio: ShieldCheck, infantil: GraduationCap,
  missoes: HandHeart, jovens: Users, mulheres: HeartHandshake, homens: Users,
  familia: Users, evangelismo: MessageCircle, diaconia: HandHeart, recepcao: Users,
  comunicacao: Film, intercessao: HeartHandshake, revistas: BookOpen, visitacao: HandHeart, fiscal: Wallet,
};
const NOMES_RECURSOS: Record<string, string> = {
  devocionais: 'Devocionais', albuns: 'Álbuns', eventos: 'Eventos', avisos: 'Avisos',
  escalas: 'Escalas', pessoas: 'Visitantes', membros: 'Membros', inscricoes: 'Inscrições',
  ofertas: 'Ofertas', campanhas: 'Campanhas', transparencia: 'Prestações de contas',
  oracoes: 'Pedidos de oração', enquetes: 'Enquetes', grupos: 'Grupos',
  'social-projetos': 'Projetos sociais', 'social-atendimentos': 'Atendimentos sociais', 'social-doacoes': 'Doações e distribuição',
  'patrimonio-bens': 'Bens e equipamentos', 'patrimonio-movimentacoes': 'Movimentações patrimoniais',
  'infantil-turmas': 'Turmas infantis', 'infantil-criancas': 'Cadastro infantil', 'infantil-frequencia': 'Frequência infantil', 'infantil-autorizacoes': 'Autorizações infantis',
  assembleias: 'Assembleias', atas: 'Livro de atas', 'presencas-assembleia': 'Presenças em assembleias', 'deliberacoes-assembleia': 'Deliberações',
  'documentos-oficiais': 'Documentos emitidos', protocolo: 'Protocolo de documentos', 'processos-eclesiasticos': 'Processos eclesiásticos',
  familias: 'Cadastro de famílias', 'familia-membros': 'Integrantes das famílias', revistas: 'Catálogo de revistas', 'revistas-movimentacoes': 'Movimentações de revistas',
  missoes: 'Missões', jovens: 'Ministério de Jovens', mulheres: 'Ministério de Mulheres', homens: 'Ministério de Homens',
  familia: 'Famílias', evangelismo: 'Evangelismo', diaconia: 'Diaconia', recepcao: 'Recepção e Acolhimento',
  comunicacao: 'Comunicação', intercessao: 'Intercessão',
  'recepcao-visitantes': 'Visitantes e integração', 'recepcao-escalas': 'Escalas de recepção', visitacoes: 'Agenda de visitação',
  'diaconia-escalas': 'Escalas diaconais', 'diaconia-atendimentos': 'Solicitações de apoio diaconal',
  'fiscal-prestacoes': 'Prestações para análise fiscal', 'fiscal-pareceres': 'Pareceres do conselho fiscal',
  'homens-diretoria': 'Diretoria e mandatos', 'homens-gestao': 'Planejamento e atividades',
  'mulheres-diretoria': 'Diretoria e mandatos', 'mulheres-gestao': 'Planejamento e atividades',
  'patrimonio-conferencias': 'Conferências do inventário',
  notificacoes: 'Notificações enviadas',
};
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PENDENCIAS = [
  { chave: 'ofertas', tabela: 'ibnm_ofertas', campo: 'status', valor: 'pendente', titulo: 'Ofertas para confirmar' },
  { chave: 'testemunhos', tabela: 'ibnm_testemunhos', campo: 'status', valor: 'pendente', titulo: 'Testemunhos para revisar' },
  { chave: 'radio-pedidos', tabela: 'ibnm_radio_pedidos', campo: 'status', valor: 'novo', titulo: 'Pedidos da rádio' },
  { chave: 'cuidado-respostas', tabela: 'ibnm_cuidado', campo: 'status', valor: 'novo', titulo: 'Respostas de cuidado' },
  { chave: 'agendamentos', tabela: 'ibnm_agendamentos', campo: 'status', valor: 'pendente', titulo: 'Conversas solicitadas' },
];

export default function PainelAdmin() {
  const { perfil, ehAdm, ehPrincipal, pode: tem } = useAuth();
  const pode = usePodeRecurso();
  const [busca, setBusca] = useState('');
  const permitidos = RECURSOS.filter((r) => pode(r.chave, r.secao));
  const temRelatorios = permitidos.some((r) => ['social','patrimonio','infantil','secretaria','revistas','missoes','jovens','mulheres','homens','familia','evangelismo','diaconia','recepcao','comunicacao','intercessao','visitacao','fiscal'].includes(r.secao));
  const chaves = permitidos.map((r) => r.chave).join(',');
  const { dados: pendencias } = useDados<{ chave: string; titulo: string; total: number }[]>(chaves ? 'adm.pendencias.' + chaves : null, async () => {
    const lista = PENDENCIAS.filter((p) => chaves.split(',').includes(p.chave));
    const resultados = await Promise.all(lista.map(async (p) => {
      const { count, error } = await supabase().from(p.tabela).select('id', { count: 'exact', head: true }).eq(p.campo, p.valor);
      return !error && count ? { chave: p.chave, titulo: p.titulo, total: count } : null;
    }));
    return resultados.filter((x) => x !== null);
  }, [chaves]);
  const grupos = useMemo(() => {
    const termo = normalizar(busca.trim());
    return Object.entries(SECOES_INFO).map(([id, info]) => ({
      id, info, itens: permitidos.filter((r) => r.secao === id && (!termo || normalizar([r.titulo, r.plural, r.descricao, info.nome, r.chave].join(' ')).includes(termo))),
    })).filter((g) => g.itens.length);
    // A lista é derivada das permissões atuais.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, chaves]);
  return <div className="admin-central">
    <div className="admin-boas-vindas">
      <span className="admin-icone-grande"><LayoutGrid size={26} /></span>
      <div><p className="rotulo">IBNM · Administração</p><h1 className="display">Central de gestão</h1>
        <p className="suave">{perfil?.nome ? `Olá, ${perfil.nome.split(' ')[0]}. ` : ''}Acesse os setores disponíveis para sua conta.</p></div>
    </div>
    <div className="admin-acoes">
      {ehPrincipal && <Link href="/admin/gestores" className="admin-acao destaque"><ShieldCheck size={21} /><span><b>Gerenciar acessos</b><small>Distribuir permissões</small></span><ArrowUpRight size={16} /></Link>}
      {(ehAdm || permitidos.some((r) => r.secao === 'radio') || tem('area:radio-config')) && <Link href="/admin/radio" className="admin-acao destaque"><Radio size={21} /><span><b>Central da Rádio</b><small>Programação e transmissão</small></span><ArrowUpRight size={16} /></Link>}
      {ehAdm && <Link href="/admin/indicadores" className="admin-acao"><Activity size={21} /><span><b>Indicadores</b><small>Visão geral da igreja</small></span><ArrowUpRight size={16} /></Link>}
      {temRelatorios && <Link href="/admin/relatorios" className="admin-acao"><Activity size={21} /><span><b>Relatórios por área</b><small>Indicadores dos setores liberados</small></span><ArrowUpRight size={16} /></Link>}
      {ehAdm && <Link href="/admin/auditoria" className="admin-acao"><History size={21} /><span><b>Auditoria</b><small>Histórico administrativo</small></span><ArrowUpRight size={16} /></Link>}
      {(tem('area:voluntarios') || tem('cuidado')) && <Link href="/admin/voluntariado" className="admin-acao"><HandHeart size={21} /><span><b>Oportunidades</b><small>Inscrições de voluntários</small></span><ArrowUpRight size={16} /></Link>}
      {tem('area:perguntas') && <Link href="/admin/perguntas" className="admin-acao"><MessageCircle size={21} /><span><b>Perguntas</b><small>Revisar questões de estudos</small></span><ArrowUpRight size={16} /></Link>}
      {tem('ebd') && <Link href="/admin/ebd" className="admin-acao"><GraduationCap size={21} /><span><b>Escola Bíblica</b><small>Salas e chamada</small></span><ArrowUpRight size={16} /></Link>}
      {ehAdm && <Link href="/admin/igreja" className="admin-acao"><Settings size={21} /><span><b>Dados da igreja</b><small>Configurações gerais</small></span><ArrowUpRight size={16} /></Link>}
      {(ehAdm || permitidos.some((r) => r.chave === 'notificacoes')) && <Link href="/admin/push" className="admin-acao"><Bell size={21} /><span><b>Notificações</b><small>Enviar comunicados</small></span><ArrowUpRight size={16} /></Link>}
      <Link href="/mais" className="admin-acao"><Film size={21} /><span><b>Explorar o app</b><small>Telas para membros</small></span><ArrowUpRight size={16} /></Link>
    </div>
    {!!pendencias?.length && <section>
      <h2 className="titulo text-xl mb-3">Pendências</h2>
      <div className="admin-pendencias">{pendencias.map((p) => <Link key={p.chave} href={`/admin/${p.chave}`}><span>{p.titulo}</span><b>{p.total}</b><ArrowUpRight size={16} /></Link>)}</div>
    </section>}
    <section>
      <div className="admin-titulo"><div><p className="rotulo">Diretório</p><h2 className="titulo text-2xl">Setores e recursos</h2></div><span className="chip">{permitidos.length} recursos</span></div>
      <label className="explorar-busca mt-3"><Search size={19} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar setor ou recurso" aria-label="Buscar setor ou recurso" /></label>
      {!grupos.length && <p className="suave py-5">Nenhum recurso encontrado.</p>}
      {grupos.map(({ id, info, itens }) => {
        const Icone = ICONES[id] || BookOpen;
        return <section key={id} className="admin-grupo">
          <h3 className="admin-grupo-titulo"><span style={{ color: info.cor }}><Icone size={19} /></span>{info.nome}</h3>
          <div className="admin-grade">{itens.map((r) => <Link key={r.chave} href={`/admin/${r.chave}`} className="admin-recurso">
            <span className="admin-recurso-icone" style={{ color: info.cor }}>{r.chave === 'sermoes' ? <Film size={20} /> : r.chave === 'eventos' ? <CalendarDays size={20} /> : r.secao === 'cuidado' ? <HandHeart size={20} /> : <Icone size={20} />}</span>
            <span className="flex-1 min-w-0"><b>{NOMES_RECURSOS[r.chave] || r.plural || r.titulo}</b>{r.descricao && <small>{r.descricao}</small>}</span><ArrowUpRight size={16} className="text-suave flex-none" />
          </Link>)}</div>
        </section>;
      })}
    </section>
  </div>;
}

'use client';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useDados } from '@/hooks/useDados';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useApp';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { Vazio, Esqueleto } from '@/components/ui';
import { usePodeRecurso, usePodeSecao } from '@/components/admin/permissao';

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { pronto, ehGestor, ehAdm, ehPrincipal, sessao, pode: tem } = useAuth();
  const caminho = usePathname();
  const pode = usePodeRecurso(); const secao = usePodeSecao();
  const especial: Record<string, [string, string]> = {
    curso: ['cursos', 'conteudo'], album: ['albuns', 'comunidade'],
    grupo: ['grupos', 'ministerios'], escala: ['escalas', 'ministerios'],
    playlist: ['radio-playlists', 'radio'], presencas: ['checkin', 'secretaria'],
  };
  const parte = caminho.split('/')[2] || '';
  const escalaId = parte === 'escala' ? caminho.split('/')[3] : '';
  const escalaAcesso = useDados<{id:string;permitido:boolean}>(escalaId && sessao ? 'adm.escala.acesso.'+escalaId+'.'+sessao.user.id : null, async () => {
    const {data,error}=await supabase().rpc('ibnm_gerir_escala',{p_escala:escalaId});
    if(error) throw error; return {id:escalaId,permitido:data===true};
  });
  const gestorEscala = !!escalaId && escalaAcesso.dados?.id === escalaId && escalaAcesso.dados.permitido;
  const permitido = parte === 'escala' ? gestorEscala : parte === 'radio' ? ['radio-config','radio-musicas','radio-playlists','radio-grade','radio-pedidos'].some((r) => tem('area:' + r))
    : parte === 'gestores' ? ehPrincipal
    : parte === 'relatorios' ? [
      ['social-projetos','social'], ['patrimonio-bens','patrimonio'], ['infantil-criancas','infantil'],
      ['assembleias','secretaria'], ['documentos-oficiais','secretaria'], ['protocolo','secretaria'],
      ['processos-eclesiasticos','secretaria'], ['familias','secretaria'], ['revistas','revistas'],
      ['missoes','missoes'], ['jovens','jovens'], ['mulheres','mulheres'], ['homens','homens'],
      ['familia','familia'], ['evangelismo','evangelismo'], ['diaconia','diaconia'], ['recepcao','recepcao'],
      ['comunicacao','comunicacao'], ['intercessao','intercessao'],
      ['visitacoes','visitacao'], ['fiscal-prestacoes','fiscal'],
    ].some(([chave, grupo]) => pode(chave, grupo))
    : parte === 'igreja' ? ehPrincipal
    : ['auditoria','indicadores'].includes(parte) ? ehAdm
    : parte === 'perguntas' ? tem('area:perguntas')
    : parte === 'ebd' ? tem('ebd')
    : parte === 'voluntariado' ? tem('area:voluntarios') || tem('cuidado')
    : parte === 'push' ? secao('push')
    : parte === 'cuidado' ? secao('cuidado')
    : especial[parte] ? pode(...especial[parte])
    : true;
  return <RequerLogin titulo="Painel">
    {!pronto || (escalaId && escalaAcesso.carregando) ? <Esqueleto n={3} /> : (!ehGestor && !gestorEscala) || !permitido
      ? <Vazio titulo="Área restrita" texto="Seu usuário não administra esta área." acao={<Link href="/" className="btn btn-sec btn-sm">Voltar</Link>} />
      : <div className="anim-entrar">
        {caminho !== '/admin' && <Link href={ehGestor ? '/admin' : '/grupos'} className="text-sm font-semibold text-acento inline-flex items-center gap-0.5 mb-2"><ChevronLeft size={16} />{ehGestor ? 'Central de gestão' : 'Grupos'}</Link>}
        {children}
      </div>}
  </RequerLogin>;
}

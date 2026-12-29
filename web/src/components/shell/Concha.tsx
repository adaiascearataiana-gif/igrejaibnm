'use client';
/* Concha do app: barra superior, conteúdo, mini-player da rádio e navegação inferior */
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, BookOpen, PlaySquare, CalendarDays, LayoutGrid, Bell, Search, Pause, Play, X, Radio, Users, UserRound, ShieldCheck } from 'lucide-react';
import { useAuth, useConfig } from '@/hooks/useApp';
import { useRadio } from '@/hooks/useRadio';
import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

const ABAS = [
  { href: '/', rotulo: 'Início', Icone: Home },
  { href: '/biblia', rotulo: 'Bíblia', Icone: BookOpen },
  { href: '/comunidade', rotulo: 'Comunidade', Icone: Users },
  { href: '/agenda', rotulo: 'Agenda', Icone: CalendarDays },
  { href: '/mais', rotulo: 'Mais', Icone: LayoutGrid },
];

const SEM_CONCHA = ['/entrar', '/carteirinha/imprimir'];

export function Concha({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const semConcha = SEM_CONCHA.some((p) => caminho.startsWith(p));
  const inicio = caminho === '/';
  const secao = caminho.split('/')[1] || 'inicio';
  const amplo = ['inicio','radio','agenda','biblia','mais','comunidade','midia','grupos','galeria','cursos','igreja','avisos','campanhas','transparencia','buscar','aovivo'].includes(secao) && caminho.split('/').filter(Boolean).length <= 1;
  const classeDesktop = caminho.startsWith('/admin') ? 'app-main-admin' : amplo ? 'app-main-amplo' : 'app-main-leitura';
  const radio = useRadio();

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  if (semConcha) return <main className="min-h-dvh">{children}</main>;

  return (
    <div className="min-h-dvh flex flex-col">
      <TopoApp />
      <main className={`flex-1 w-full max-w-[640px] mx-auto px-5 pt-4 ${inicio ? 'app-main-inicio' : ''} ${classeDesktop} app-rota-${secao}`} style={{ paddingBottom: radio.iniciada ? 150 : 96 }}>
        {children}
      </main>
      {radio.iniciada && <RadioMini />}
      <nav className="nav-inferior" aria-label="Navegação principal">
        <div className="max-w-[640px] mx-auto flex">
          {ABAS.map(({ href, rotulo, Icone }) => {
            const ativo = href === '/' ? caminho === '/' : caminho.startsWith(href);
            return (
              <Link key={href} href={href} className="nav-item" data-ativo={ativo} aria-current={ativo ? 'page' : undefined}>
                {ativo && <motion.span layoutId="nav-bolha" className="nav-bolha" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                <Icone size={22} strokeWidth={ativo ? 2.4 : 1.9} className="relative" />
                <span className="relative">{rotulo}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function TopoApp() {
  const { logado, ehGestor } = useAuth();
  const caminho = usePathname();
  const cfg = useConfig();
  const [naoVistas, setNaoVistas] = useState(0);
  useEffect(() => {
    const desde = localStorage.getItem('ibnm3.novidades.visto') || '1970-01-01';
    const sb = supabase();
    Promise.all([
      sb.from('ibnm_notificacoes').select('id', { count: 'exact', head: true }).gt('criado_em', desde).then(({ count }) => count || 0, () => 0),
      logado ? sb.rpc('ibnm_nao_lidas').then(({ data }) => Number(data) || 0, () => 0) : Promise.resolve(0),
    ]).then(([a, b]) => setNaoVistas(a + b));
  }, [logado]);
  return (
    <header className="topo safe-top">
      <div className="app-topo-inner">
        <Link href="/" className="app-topo-marca" aria-label="IBNM, início">
          <img src="/icons/logo-oficial.jpg" alt="" />
          <span><b>{cfg.sigla || 'IBNM'}</b><small>Igreja Batista em Nova Metrópole</small></span>
        </Link>
        <nav className="app-nav-desktop" aria-label="Navegação no computador">
          {[...ABAS.slice(0, 2), { href: '/midia', rotulo: 'Mensagens', Icone: PlaySquare }, ...ABAS.slice(2)].map(({ href, rotulo, Icone }) => {
            const ativo = href === '/' ? caminho === '/' : caminho.startsWith(href);
            return <Link key={href} href={href} aria-current={ativo ? 'page' : undefined}><Icone size={17} />{rotulo}</Link>;
          })}
        </nav>
        <div className="app-topo-espaco" />
        {ehGestor && <Link href="/admin" className="app-admin-atalho" aria-label="Central de gestão" aria-current={caminho.startsWith('/admin') ? 'page' : undefined}><ShieldCheck size={19} /><span>Gestão</span></Link>}
        <Link href="/buscar" className="btn btn-fantasma btn-icone" aria-label="Buscar"><Search size={22} /></Link>
        <Link href="/caixa" className="btn btn-fantasma btn-icone relative" aria-label="Notificações">
          <Bell size={22} />
          {naoVistas > 0 && <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-perigo text-white text-[10px] font-bold grid place-items-center ring-2 ring-fundo">{naoVistas > 9 ? '9+' : naoVistas}</span>}
        </Link>
        <Link href={logado ? '/perfil' : '/entrar'} className="btn btn-fantasma btn-icone" aria-label={logado ? 'Meu perfil' : 'Entrar'}><UserRound size={21} /></Link>
      </div>
    </header>
  );
}

function RadioMini() {
  const r = useRadio();
  const cfg = useConfig();
  const titulo = r.atual.stream ? (cfg.radio.nome || 'Rádio IBNM') : r.atual.faixa?.titulo || 'Rádio IBNM';
  const sub = r.atual.stream ? 'Ao vivo' : r.atual.faixa?.artista || r.atual.programa?.titulo || cfg.radio.slogan || '';
  return (
    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="radio-mini fixed left-0 right-0 z-40 px-4" style={{ bottom: 'calc(66px + env(safe-area-inset-bottom))' }}>
      <div className="max-w-[600px] mx-auto cartao flex items-center gap-3 p-2 pl-3 !rounded-2xl">
        <Link href="/radio" className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-xl grad flex items-center justify-center flex-none overflow-hidden">
            {r.atual.faixa?.capa ? <img src={r.atual.faixa.capa} alt="" className="w-full h-full object-cover" /> : <Radio size={20} />}
          </div>
          <div className="min-w-0">
            <b className="block text-sm font-semibold truncate">{titulo}</b>
            <small className="suave block text-xs truncate">{r.carregando ? 'Carregando…' : sub}</small>
          </div>
        </Link>
        <button className="btn btn-acento btn-icone" onClick={r.alternar} aria-label={r.tocando ? 'Pausar' : 'Tocar'}>{r.tocando ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}</button>
        <button className="btn btn-fantasma btn-icone" onClick={r.fechar} aria-label="Fechar rádio"><X size={18} /></button>
      </div>
    </motion.div>
  );
}

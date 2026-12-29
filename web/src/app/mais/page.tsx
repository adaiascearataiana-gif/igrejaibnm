'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Sun, Moon, Smartphone, LogOut, ChevronRight, Type, Search, Compass, BookOpen, Users, CalendarDays, Settings, HeartHandshake, Mic, GraduationCap, Bell, Shield, MapPin, Sparkles, type LucideIcon } from 'lucide-react';
import { useAuth, useConfig, useTema, useToast } from '@/hooks/useApp';
import { Avatar, ItemLista, Folha, Botao } from '@/components/ui';
import { CFG } from '@/lib/config';

const GRUPOS: { titulo: string; itens: [string, string, string, string?][] }[] = [
  { titulo: 'Palavra e crescimento', itens: [['/devocional', '🌅', 'Devocional', 'Uma palavra para cada dia'], ['/biblia', '📖', 'Bíblia', 'ARA · leitura offline · ouvir'], ['/biblia/planos', '📚', 'Planos de leitura'], ['/notas', '📝', 'Notas do culto', 'Acompanhe a mensagem'], ['/perguntas', '💬', 'Perguntas para estudos'], ['/ebd', '📘', 'Escola Bíblica', 'Salas e encontros'], ['/cursos', '🎓', 'Cursos e trilhas', 'Com certificado'], ['/jornada', '🔥', 'Minha jornada', 'Sequência e conquistas'], ['/palavra', '✍️', 'Palavra pastoral', 'Para membros'], ['/midia', '🎙️', 'Mensagens e mídia']] },
  { titulo: 'Comunidade e cuidado', itens: [['/oracao', '🙏', 'Oração', 'Mural e meus pedidos'], ['/pastor', '💬', 'Fale com o pastor', 'Mensagem sigilosa ou agendar conversa'], ['/cuidado', '💚', 'Como você está?', 'Cuidado pastoral'], ['/servir', '🙌', 'Quero servir', 'Voluntariado'], ['/diretorio', '📒', 'Diretório de membros'], ['/grupos', '👥', 'Grupos e ministérios', 'Com mural de recados'], ['/testemunhos', '✨', 'Testemunhos'], ['/galeria', '📸', 'Galeria de fotos'], ['/enquetes', '📊', 'Enquetes'], ['/aovivo', '🔴', 'Ao vivo']] },
  { titulo: 'Minha vida na igreja', itens: [['/escalas', '🗓️', 'Minhas escalas'], ['/louvor', '🎵', 'Repertório de louvor'], ['/inscricoes', '📝', 'Minhas inscrições'], ['/checkin', '✅', 'Registrar presença'], ['/carteirinha', '🪪', 'Carteirinha digital'], ['/minhasofertas', '💝', 'Minhas ofertas']] },
  { titulo: 'Igreja', itens: [['/agenda', '📅', 'Agenda'], ['/avisos', '📌', 'Avisos'], ['/campanhas', '🎯', 'Campanhas'], ['/transparencia', '📊', 'Transparência'], ['/igreja', '⛪', 'Nossa igreja', 'Horários, endereço e contato'], ['/visitante', '👋', 'Sou visitante']] },
  { titulo: 'App', itens: [['/caixa', '🔔', 'Notificações', 'Para mim e da igreja'], ['/notificacoes', '⚙️', 'Preferências de aviso'], ['/buscar', '🔎', 'Buscar'], ['/instalar', '📲', 'Instalar no celular'], ['/privacidade', '🔒', 'Privacidade'], ['/ajuda', '❓', 'Ajuda']] },
];

const ICONES: Record<string, LucideIcon> = {
  '/devocional': Sparkles, '/biblia': BookOpen, '/biblia/planos': BookOpen, '/notas': Type,
  '/ebd': BookOpen, '/cursos': GraduationCap, '/jornada': Sparkles, '/palavra': BookOpen, '/midia': Mic,
  '/oracao': HeartHandshake, '/pastor': HeartHandshake, '/cuidado': HeartHandshake, '/servir': HeartHandshake,
  '/diretorio': Users, '/grupos': Users, '/testemunhos': Sparkles, '/galeria': Compass, '/enquetes': Users,
  '/aovivo': Mic, '/escalas': CalendarDays, '/louvor': Mic, '/inscricoes': CalendarDays,
  '/checkin': CalendarDays, '/carteirinha': Shield, '/minhasofertas': HeartHandshake,
  '/agenda': CalendarDays, '/avisos': Bell, '/campanhas': HeartHandshake, '/transparencia': Shield,
  '/igreja': MapPin, '/visitante': Users, '/caixa': Bell, '/notificacoes': Settings,
  '/buscar': Search, '/instalar': Smartphone, '/privacidade': Shield, '/ajuda': Compass,
};
const normalizar = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function PaginaMais() {
  const { logado, perfil, sair, ehGestor } = useAuth();
  const cfg = useConfig(); const { tema, definir, fonte, definirFonte } = useTema(); const { toast } = useToast();
  const [confSair, setConfSair] = useState(false);
  const [busca, setBusca] = useState('');
  const [ajustes, setAjustes] = useState(false);
  const grupos = useMemo(() => {
    const termo = normalizar(busca.trim());
    return GRUPOS.map((g) => ({ ...g, itens: g.itens.filter(([h, , t, sub]) => !termo || normalizar([g.titulo, h, t, sub || ''].join(' ')).includes(termo)) })).filter((g) => g.itens.length);
  }, [busca]);
  return (
    <div className="anim-entrar">
      <h1 className="display text-[34px] font-semibold">Explorar</h1>
      <p className="suave text-sm mt-1 mb-4">Todos os recursos da IBNM em um só lugar.</p>
      <label className="explorar-busca"><Search size={19} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no menu" aria-label="Buscar no menu" /></label>
      <Link href={logado ? '/perfil' : '/entrar'} className="cartao flex items-center gap-4 p-4">
        <Avatar nome={perfil?.nome || 'Visitante'} foto={perfil?.foto_url} tamanho={56} />
        <div className="flex-1 min-w-0"><b className="titulo text-lg block truncate">{logado ? perfil?.nome : 'Entrar ou criar conta'}</b><small className="suave text-sm">{logado ? perfil?.email || 'Ver e editar meu perfil' : 'Acesse ofertas, escalas, oração e mais'}</small></div>
        <ChevronRight className="text-fraco" />
      </Link>
      {ehGestor && <Link href="/admin" className="grad rounded-[20px] p-4 mt-3 flex items-center gap-3"><span className="text-2xl">🛠️</span><div className="flex-1"><b className="font-semibold block">Painel do administrador</b><small className="text-white/80 text-xs">Gerenciar conteúdo, pessoas e ofertas</small></div><ChevronRight /></Link>}

      <button className="btn btn-sec btn-bloco mt-4" onClick={() => setAjustes(!ajustes)} aria-expanded={ajustes}><Settings size={18} />Aparência e acessibilidade</button>
      {ajustes && <div className="cartao-plano p-4 mt-2">
        <p className="rotulo mb-2">Aparência</p>
        <div className="grid grid-cols-3 gap-2">
          {([['claro', Sun, 'Claro'], ['escuro', Moon, 'Escuro'], ['auto', Smartphone, 'Automático']] as const).map(([t, Ic, r]) => <button key={t} onClick={() => definir(t)} className={`btn btn-sm flex-col !h-auto py-3 gap-1 ${tema === t ? 'btn-prim' : 'btn-sec'}`}><Ic size={18} /><span className="text-xs">{r}</span></button>)}
        </div>
        <div className="flex items-center gap-3 mt-4"><Type size={18} className="text-acento" /><span className="text-sm font-semibold flex-1">Tamanho da letra</span><div className="flex gap-1">{[0.9, 1, 1.15, 1.3].map((n) => <button key={n} onClick={() => definirFonte(n)} className={`btn btn-xs ${fonte === n ? 'btn-prim' : 'btn-sec'}`} style={{ fontSize: 11 + n * 3 }}>A</button>)}</div></div>
      </div>}

      {grupos.map((g) => (
        <section key={g.titulo} className="mt-6">
          <p className="rotulo mb-2 pl-1">{g.titulo}</p>
          <div className="explorar-grade">{g.itens.map(([h, , t, sub]) => {
            const Icone = ICONES[h] || Compass;
            return <Link key={h} href={h} className="explorar-item"><span className="explorar-icone"><Icone size={20} /></span><span className="min-w-0"><b className="block">{t}</b>{sub && <small className="suave block">{sub}</small>}</span><ChevronRight size={16} className="ml-auto text-suave flex-none" /></Link>;
          })}</div>
        </section>
      ))}

      {!grupos.length && <p className="suave text-center py-6">Nenhum recurso encontrado.</p>}
      {logado && <div className="cartao overflow-hidden mt-6"><ItemLista icone={<LogOut size={18} />} titulo="Sair da conta" perigo onClick={() => setConfSair(true)} /></div>}
      <p className="suave text-xs text-center mt-8">{cfg.nome} · App v{CFG.VERSAO}</p>

      <Folha aberta={confSair} aoFechar={() => setConfSair(false)} titulo="Sair da conta?">
        <p className="suave">Você pode entrar de novo quando quiser.</p>
        <div className="flex gap-2 mt-5"><Botao variante="sec" className="flex-1" onClick={() => setConfSair(false)}>Ficar</Botao><Botao variante="perigo" className="flex-1" onClick={async () => { await sair(); setConfSair(false); toast('Até logo! 👋'); location.href = '/'; }}>Sair</Botao></div>
      </Folha>
    </div>
  );
}

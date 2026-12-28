'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BookOpen, Sun, CalendarDays, HandHeart, Play, Radio, Users, GraduationCap, ClipboardList, HeartHandshake, Settings2, Check, RotateCcw, type LucideIcon } from 'lucide-react';
import { ATALHOS_PADRAO, atualizarEspaco, useEspacoPessoal } from '@/lib/espaco-pessoal';
import { useConfig, useToast } from '@/hooks/useApp';

const OPCOES: { id: string; nome: string; href: string; icone: LucideIcon; cor: string }[] = [
  { id: 'biblia', nome: 'Bíblia', href: '/biblia', icone: BookOpen, cor: 'azul' },
  { id: 'devocional', nome: 'Devocional', href: '/devocional', icone: Sun, cor: 'ambar' },
  { id: 'agenda', nome: 'Agenda', href: '/agenda', icone: CalendarDays, cor: 'verde' },
  { id: 'oracao', nome: 'Oração', href: '/oracao', icone: HandHeart, cor: 'rosa' },
  { id: 'midia', nome: 'Mensagens', href: '/midia', icone: Play, cor: 'violeta' },
  { id: 'radio', nome: 'Rádio', href: '/radio', icone: Radio, cor: 'azul' },
  { id: 'grupos', nome: 'Grupos', href: '/grupos', icone: Users, cor: 'verde' },
  { id: 'cursos', nome: 'Cursos', href: '/cursos', icone: GraduationCap, cor: 'violeta' },
  { id: 'escalas', nome: 'Escalas', href: '/escalas', icone: ClipboardList, cor: 'ambar' },
  { id: 'servir', nome: 'Servir', href: '/servir', icone: HeartHandshake, cor: 'rosa' },
  { id: 'ofertar', nome: 'Ofertar', href: '/ofertar', icone: HandHeart, cor: 'verde' },
];
export function AtalhosInicio() {
  const { atalhos } = useEspacoPessoal();
  const cfg = useConfig();
  const { toast } = useToast();
  const [editando, setEditando] = useState(false);
  useEffect(() => { const abrir = () => { if (location.hash === '#atalhos') setEditando(true); }; abrir(); window.addEventListener('hashchange', abrir); return () => window.removeEventListener('hashchange', abrir); }, []);
  const disponiveis = OPCOES.filter((o) => o.id !== 'radio' || cfg.radio?.ativa);
  const visiveis = atalhos.filter((id) => disponiveis.some((o) => o.id === id));
  const escolhidos = visiveis.map((id) => disponiveis.find((o) => o.id === id)).filter((o) => !!o);
  const lista = escolhidos.length ? escolhidos : disponiveis.slice(0, 5);
  const alternar = (id: string) => {
    if (visiveis.includes(id) && visiveis.length === 1) { toast('Mantenha pelo menos um atalho.', 'erro'); return; }
    if (!visiveis.includes(id) && visiveis.length >= 6) { toast('Escolha até seis atalhos.', 'erro'); return; }
    if (!atualizarEspaco((e) => ({ ...e, atalhos: visiveis.includes(id) ? visiveis.filter((x) => x !== id) : [...visiveis, id] }))) toast('Não foi possível salvar neste aparelho.', 'erro');
  };
  return <section id="atalhos" className="inicio-atalhos">
    <div className="inicio-titulo-linha"><div><p className="rotulo">Acesso rápido</p><h2 className="titulo">Explore o app</h2></div>
      <button className="inicio-editar" onClick={() => setEditando(!editando)} aria-expanded={editando}><Settings2 size={16} />{editando ? 'Concluir' : 'Personalizar'}</button>
    </div>
    <div className="atalhos-grade">{lista.map(({ id, nome, href, icone: Icone, cor }) => <Link key={id} href={href} className="atalho-item"><span className={'atalho-icone ' + cor}><Icone size={23} strokeWidth={1.8} /></span><span>{nome}</span></Link>)}</div>
    {editando && <div className="cartao p-4 mt-3">
      <p className="suave text-sm mb-3">Escolha até seis atalhos. As escolhas ficam neste aparelho.</p>
      <div className="flex flex-wrap gap-2">{disponiveis.map((o) => <button key={o.id} onClick={() => alternar(o.id)} aria-pressed={atalhos.includes(o.id)} className={'btn btn-sm ' + (atalhos.includes(o.id) ? 'btn-suave' : 'btn-sec')}>{atalhos.includes(o.id) && <Check size={15} />}{o.nome}</button>)}</div>
      <button className="btn btn-fantasma btn-sm mt-2" onClick={() => { atualizarEspaco((e) => ({ ...e, atalhos: ATALHOS_PADRAO })); }}><RotateCcw size={15} />Restaurar padrão</button>
    </div>}
  </section>;
}

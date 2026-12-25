'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { Push, type PrefsPush } from '@/lib/push';
import { Cabecalho, Interruptor, Botao } from '@/components/ui';

const ITENS: { k: keyof PrefsPush; t: string; d: string }[] = [
  { k: 'avisos', t: 'Avisos da igreja', d: 'Comunicados e urgências' },
  { k: 'devocional', t: 'Devocional diário', d: 'Uma palavra para começar o dia' },
  { k: 'eventos', t: 'Lembretes de eventos', d: 'Cultos especiais e inscrições' },
  { k: 'oracao', t: 'Oração', d: 'Pedidos urgentes e testemunhos respondidos' },
  { k: 'radio', t: 'Rádio IBNM', d: 'Programas ao vivo e especiais' },
];
export default function PaginaNotificacoes() {
  const { logado } = useAuth(); const { toast } = useToast();
  const [ativo, setAtivo] = useState<boolean | null>(null); const [prefs, setPrefs] = useState<PrefsPush>(Push.prefs()); const [ocupado, setOcupado] = useState(false); const [suportado, setSuportado] = useState(true);
  const atualizar = () => Push.assinatura().then((s) => setAtivo(!!s));
  useEffect(() => { setSuportado(Push.suportado()); setPrefs(Push.prefs()); atualizar(); }, []);
  const ligar = async () => { setOcupado(true); try { await Push.ativar(logado); toast('Notificações ativadas! 🔔'); } catch (e) { toast((e as Error).message, 'erro'); } finally { setOcupado(false); atualizar(); } };
  const desligar = async () => { setOcupado(true); await Push.desativar(); toast('Notificações desativadas.'); setOcupado(false); atualizar(); };
  const mudar = (k: keyof PrefsPush, v: boolean) => { const p = { ...prefs, [k]: v }; setPrefs(p); Push.guardarPrefs(p); };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Notificações" sub="Receba avisos mesmo com o app fechado" />
      <div className="cartao p-5">
        {!suportado ? <><div className="flex items-center gap-3"><BellOff className="suave" /><b className="font-semibold">Não disponível neste navegador</b></div><p className="suave text-sm mt-2">{Push.ehIOS() ? 'No iPhone, instale o app (Compartilhar › Adicionar à Tela de Início) e abra pelo ícone.' : 'Use o Chrome ou instale o app para receber notificações.'}</p><Link href="/instalar" className="btn btn-sec btn-bloco mt-4">📲 Como instalar</Link></>
        : ativo === null ? <p className="suave text-sm">Verificando…</p>
        : ativo ? <><div className="flex items-center gap-3"><span className="w-10 h-10 rounded-full bg-acento text-white grid place-items-center"><Bell size={18} /></span><div><b className="font-semibold block">Ativadas neste aparelho</b><small className="suave text-xs">Você vai receber os avisos escolhidos abaixo.</small></div></div><Botao variante="sec" bloco className="mt-4" ocupado={ocupado} onClick={desligar}>Desativar neste aparelho</Botao></>
        : <><p className="text-sm">Receba avisos, devocionais e lembretes mesmo com o app fechado.</p><Botao bloco className="mt-4" ocupado={ocupado} onClick={ligar}><Bell size={18} />Ativar notificações</Botao>{Push.permissao() === 'denied' && <p className="text-perigo text-xs mt-3">As notificações estão bloqueadas nas configurações do navegador para este site.</p>}</>}
      </div>
      <p className="rotulo mt-6 mb-2 pl-1">O que você quer receber</p>
      <div className="cartao px-4 divide-y divide-borda">{ITENS.map((i) => <Interruptor key={i.k} rotulo={i.t} dica={i.d} checked={prefs[i.k]} onChange={(e) => mudar(i.k, e.target.checked)} />)}</div>
      <Link href="/novidades" className="btn btn-fantasma btn-bloco mt-4">Ver novidades recebidas</Link>
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { Download, Share, Check } from 'lucide-react';
import { Cabecalho, Botao } from '@/components/ui';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export default function PaginaInstalar() {
  const [evento, setEvento] = useState<BIP | null>(null); const [instalado, setInstalado] = useState(false); const [ios, setIos] = useState(false);
  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window));
    setInstalado(matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && (navigator as unknown as { standalone: boolean }).standalone));
    const h = (e: Event) => { e.preventDefault(); setEvento(e as BIP); }; addEventListener('beforeinstallprompt', h);
    addEventListener('appinstalled', () => setInstalado(true)); return () => removeEventListener('beforeinstallprompt', h);
  }, []);
  const instalar = async () => { if (!evento) return; await evento.prompt(); const r = await evento.userChoice; if (r.outcome === 'accepted') setInstalado(true); setEvento(null); };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Instalar o app" sub="Mais rápido, com ícone na tela inicial e funcionando offline" />
      <div className="cartao p-6 text-center"><img src="/icons/icon-192.png" alt="" className="w-20 h-20 rounded-[22px] mx-auto shadow-alta" />
        {instalado ? <><p className="display text-2xl mt-4 flex items-center justify-center gap-2"><Check className="text-acento" />Já está instalado!</p><p className="suave text-sm mt-1">Abra pelo ícone IBNM na sua tela inicial.</p></>
        : evento ? <><p className="display text-2xl mt-4">Pronto para instalar</p><Botao bloco className="mt-4" onClick={instalar}><Download size={18} />Instalar agora</Botao></>
        : ios ? <><p className="display text-2xl mt-4">No iPhone / iPad</p><ol className="text-left suave text-sm mt-3 space-y-2 list-decimal pl-5"><li>Abra este site no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> <Share size={14} className="inline" /> na barra inferior.</li><li>Role e toque em <b>Adicionar à Tela de Início</b>.</li><li>Confirme em <b>Adicionar</b>.</li></ol></>
        : <><p className="display text-2xl mt-4">No Android / computador</p><ol className="text-left suave text-sm mt-3 space-y-2 list-decimal pl-5"><li>Toque no menu <b>⋮</b> do Chrome.</li><li>Escolha <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</li><li>Confirme.</li></ol></>}
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4 text-center text-xs">{[['⚡', 'Abre na hora'], ['📴', 'Bíblia offline'], ['🔔', 'Notificações']].map(([i, t]) => <div key={t} className="cartao-plano p-3"><div className="text-2xl">{i}</div><b>{t}</b></div>)}</div>
    </div>
  );
}

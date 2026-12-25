'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';
import { Copy, Check, HeartHandshake, Receipt } from 'lucide-react';
import { montarPayload } from '@/lib/pix';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dinheiro } from '@/lib/datas';
import type { Campanha } from '@/lib/tipos';
import { Cabecalho, Botao, Rico } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';
import Link from 'next/link';

const SUGESTOES = [20, 50, 100, 200];

function Conteudo() {
  const cfg = useConfig(); const { toast } = useToast(); const { perfil } = useAuth();
  const sp = useSearchParams();
  const [tipo, setTipo] = useState(cfg.oferta?.tipos?.[0] || 'Oferta');
  const [valor, setValor] = useState('');
  const [qr, setQr] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [campanha, setCampanha] = useState<Campanha | null>(null);

  useEffect(() => { const id = sp.get('campanha'); if (id) supabase().from('ibnm_campanhas').select('*').eq('id', id).maybeSingle().then(({ data }) => { if (data) { setCampanha(data); setTipo('Campanha'); } }); }, [sp]);

  const payload = useMemo(() => {
    const p = cfg.pix; if (!p?.chave) return '';
    return montarPayload({ chave: p.chave, tipo: p.tipo, nome: p.nome, cidade: p.cidade, valor: valor || undefined, descricao: campanha ? campanha.titulo : tipo, txid: 'IBNM' + Date.now().toString(36).toUpperCase() });
  }, [cfg.pix, valor, tipo, campanha]);

  useEffect(() => { if (!payload) return; QRCode.toDataURL(payload, { margin: 1, width: 560, color: { dark: '#0b1620', light: '#ffffff' } }).then(setQr).catch(() => setQr('')); }, [payload]);

  const copiar = async () => { await navigator.clipboard.writeText(payload); setCopiado(true); toast('Código PIX copiado! Cole no app do seu banco.'); setTimeout(() => setCopiado(false), 2500); };
  const registrar = async () => {
    if (!perfil) return;
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_ofertas').insert({ user_id: perfil.id, nome: perfil.nome, valor: Number(valor || 0), tipo: campanha ? 'Campanha' : tipo, status: 'pendente', campanha_id: campanha?.id || null }); if (error) throw error; setRegistrado(true); toast('Registrado! Obrigado pela sua fidelidade 🙏'); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };

  if (!cfg.pix?.chave) return <div className="anim-entrar"><Cabecalho titulo="Ofertar" /><p className="suave">A chave PIX ainda não foi configurada. Procure a secretaria da igreja.</p></div>;

  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Ofertar" sub={cfg.oferta?.texto || '“Cada um contribua segundo propôs no seu coração” (2Co 9:7)'} />
      {campanha && <div className="grad rounded-[22px] p-4 mb-4"><p className="text-xs font-semibold opacity-80">Campanha</p><b className="display text-xl">{campanha.titulo}</b></div>}
      {!campanha && (
        <div className="rolo !pb-3">{(cfg.oferta?.tipos || ['Dízimo', 'Oferta']).map((t) => <button key={t} onClick={() => setTipo(t)} className={`btn btn-sm !rounded-full ${tipo === t ? 'btn-prim' : 'btn-sec'}`}>{t}</button>)}</div>
      )}
      <div className="cartao p-5">
        <p className="rotulo">Valor (opcional)</p>
        <div className="flex items-center gap-2 mt-2"><span className="display text-3xl suave">R$</span><input className="display text-4xl font-semibold bg-transparent outline-none w-full tabular-nums" inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d,.]/g, ''))} /></div>
        <div className="flex gap-2 mt-3 flex-wrap">{SUGESTOES.map((v) => <button key={v} onClick={() => setValor(String(v))} className={`btn btn-xs ${valor === String(v) ? 'btn-prim' : 'btn-sec'}`}>{dinheiro(v)}</button>)}<button onClick={() => setValor('')} className="btn btn-xs btn-fantasma">Sem valor</button></div>
      </div>
      <div className="cartao p-5 mt-4 text-center">
        {qr ? <img src={qr} alt="QR Code PIX" className="w-56 h-56 mx-auto rounded-2xl bg-white p-2" /> : <div className="esqueleto w-56 h-56 mx-auto" />}
        <p className="suave text-sm mt-3">Abra o app do seu banco, escolha <b>PIX → Ler QR Code</b> ou copie o código abaixo.</p>
        <Botao bloco className="mt-4" onClick={copiar}>{copiado ? <Check size={18} /> : <Copy size={18} />}{copiado ? 'Copiado!' : 'Copiar código PIX'}</Botao>
        <p className="suave text-xs mt-3">Favorecido: <b>{cfg.pix.nome}</b></p>
      </div>
      <div className="cartao-plano p-4 mt-4">
        <p className="font-semibold flex items-center gap-2"><Receipt size={18} className="text-acento" />Registrar esta oferta</p>
        <p className="suave text-sm mt-1">Ajuda a secretaria a conferir e aparece no seu histórico.</p>
        {registrado ? <p className="text-acento font-semibold text-sm mt-3">✅ Registrada. Deus abençoe!</p> : <Botao variante="suave" tamanho="sm" className="mt-3" ocupado={ocupado} onClick={registrar}><HeartHandshake size={16} />Já fiz o PIX de {valor ? dinheiro(valor.replace(',', '.')) : 'uma oferta'}</Botao>}
      </div>
      {cfg.pix.mensagem && <Rico texto={cfg.pix.mensagem} className="suave text-sm mt-5 text-center" />}
      <Link href="/minhasofertas" className="btn btn-fantasma btn-bloco mt-3">Ver minhas ofertas</Link>
    </div>
  );
}

export default function PaginaOfertar() { return <RequerLogin titulo="Ofertas"><Suspense fallback={null}><Conteudo /></Suspense></RequerLogin>; }

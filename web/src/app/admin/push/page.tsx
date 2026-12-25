'use client';
import { useState } from 'react';
import { Send } from 'lucide-react';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { CFG } from '@/lib/config';
import { Cabecalho, Campo, Entrada, AreaTexto, Selecao, Botao } from '@/components/ui';
import { Crud } from '@/components/admin/Crud';
import { recursoPorChave } from '@/lib/admin-recursos';

const TEMAS = [{ v: 'avisos', t: 'Aviso', i: '📌' }, { v: 'devocional', t: 'Devocional', i: '🌅' }, { v: 'eventos', t: 'Evento', i: '📅' }, { v: 'oracao', t: 'Oração', i: '🙏' }, { v: 'radio', t: 'Rádio', i: '📻' }];
export default function PaginaPush() {
  const { toast } = useToast(); const [f, setF] = useState({ titulo: '', corpo: '', link: '/', tema: 'avisos', publico: 'todos' }); const [ocupado, setOcupado] = useState(false); const [chave, setChave] = useState(0);
  const enviar = async () => {
    if (!f.titulo.trim() || !f.corpo.trim()) return toast('Preencha título e texto.', 'erro');
    if (!confirm(`Enviar "${f.titulo}" para ${f.publico === 'todos' ? 'todos os aparelhos' : 'os membros logados'}?`)) return;
    setOcupado(true);
    try {
      const { data: { session } } = await supabase().auth.getSession();
      const r = await fetch(`${CFG.SUPABASE_URL}/functions/v1/ibnm-push`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.SUPABASE_KEY, Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Falha ao enviar');
      toast(`Enviado para ${j.enviados ?? '?'} aparelho(s). 🔔`); setF({ ...f, titulo: '', corpo: '' }); setChave(chave + 1);
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <div>
      <Cabecalho titulo="Enviar notificação" sub="Chega no celular mesmo com o app fechado" voltar={false} />
      <div className="cartao p-5">
        <Campo rotulo="Título"><Entrada value={f.titulo} maxLength={60} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></Campo>
        <Campo rotulo="Texto"><AreaTexto rows={3} maxLength={180} value={f.corpo} onChange={(e) => setF({ ...f, corpo: e.target.value })} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Tema" dica="Respeita as preferências de cada pessoa"><Selecao value={f.tema} onChange={(e) => setF({ ...f, tema: e.target.value })}>{TEMAS.map((t) => <option key={t.v} value={t.v}>{t.i} {t.t}</option>)}</Selecao></Campo>
          <Campo rotulo="Público"><Selecao value={f.publico} onChange={(e) => setF({ ...f, publico: e.target.value })}><option value="todos">Todos</option><option value="membros">Só logados</option></Selecao></Campo>
        </div>
        <Campo rotulo="Abrir em (link dentro do app)"><Entrada value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="/avisos" /></Campo>
        <div className="rolo mb-3">{['/', '/avisos', '/devocional', '/agenda', '/oracao', '/radio', '/aovivo', '/ofertar'].map((l) => <button key={l} className={`chip ${f.link === l ? 'chip-ativo' : 'chip-neutro'}`} onClick={() => setF({ ...f, link: l })}>{l}</button>)}</div>
        <div className="cartao-plano p-3 flex gap-3 items-start mb-3"><img src="/icons/icon-192.png" alt="" className="w-10 h-10 rounded-xl" /><div className="min-w-0"><b className="font-semibold text-sm block truncate">{f.titulo || 'Título da notificação'}</b><p className="suave text-xs linha-clamp-2">{f.corpo || 'Texto que aparece no celular…'}</p></div></div>
        <Botao bloco ocupado={ocupado} onClick={enviar}><Send size={18} />Enviar agora</Botao>
      </div>
      <p className="rotulo mt-6 mb-2 pl-1">Histórico</p>
      <Crud key={chave} recurso={recursoPorChave('notificacoes')!} />
    </div>
  );
}

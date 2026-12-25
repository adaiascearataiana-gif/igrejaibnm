'use client';
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import type { ConfigIgreja, Horario, Congregacao } from '@/lib/config';
import { DIAS } from '@/lib/datas';
import { Cabecalho, Campo, Entrada, AreaTexto, Selecao, Interruptor, Botao, Vazio } from '@/components/ui';
import { Upload } from '@/components/admin/Upload';

type Aba = 'igreja' | 'horarios' | 'links' | 'pix' | 'aovivo' | 'radio';
export default function PaginaIgreja() {
  const { ehAdm } = useAuth(); const cfgAtual = useConfig(); const { toast } = useToast();
  const [c, setC] = useState<ConfigIgreja>(cfgAtual); const [aba, setAba] = useState<Aba>('igreja'); const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setC(cfgAtual); }, [cfgAtual]);
  if (!ehAdm) return <Vazio icone="🔒" titulo="Só o administrador geral" />;
  const set = <K extends keyof ConfigIgreja>(k: K, v: ConfigIgreja[K]) => setC({ ...c, [k]: v });
  const e = (k: keyof ConfigIgreja) => ({ value: String(c[k] ?? ''), onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, ev.target.value as never) });
  const salvar = async () => {
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_config').upsert({ chave: 'igreja', valor: c, atualizado_em: new Date().toISOString() }, { onConflict: 'chave' }); if (error) throw error; toast('Configurações salvas! Os aparelhos atualizam na próxima abertura.'); }
    catch (err) { toast(mensagemErro(err), 'erro'); } finally { setOcupado(false); }
  };
  const hs = c.horarios || []; const setH = (i: number, k: keyof Horario, v: string) => set('horarios', hs.map((h, j) => (j === i ? { ...h, [k]: v } : h)));
  const cg = c.congregacoes || []; const setCg = (i: number, k: keyof Congregacao, v: string) => set('congregacoes', cg.map((h, j) => (j === i ? { ...h, [k]: v } : h)));
  const links = c.links || {}; const pix = c.pix || { chave: '', tipo: 'telefone', nome: '', cidade: '' }; const of = c.oferta || { ativa: true, tipos: [] }; const av = c.aovivo || {}; const rd = c.radio || { ativa: false };
  return (
    <div>
      <Cabecalho titulo="Dados da igreja" sub="Tudo que aparece no app sobre a IBNM" voltar={false} />
      <div className="rolo mb-4">{([['igreja', 'Igreja'], ['horarios', 'Horários'], ['links', 'Links'], ['pix', 'PIX e ofertas'], ['aovivo', 'Ao vivo'], ['radio', 'Rádio']] as [Aba, string][]).map(([k, t]) => <button key={k} className={`chip ${aba === k ? 'chip-ativo' : 'chip-neutro'}`} onClick={() => setAba(k)}>{t}</button>)}</div>
      <div className="cartao p-5">
        {aba === 'igreja' && <>
          <Campo rotulo="Nome"><Entrada {...e('nome')} /></Campo>
          <div className="grid grid-cols-2 gap-3"><Campo rotulo="Sigla"><Entrada {...e('sigla')} /></Campo><Campo rotulo="Pastor"><Entrada {...e('pastor')} /></Campo></div>
          <Campo rotulo="Mensagem de boas-vindas"><AreaTexto rows={2} {...e('boas_vindas')} /></Campo>
          <Campo rotulo="Endereço"><Entrada {...e('endereco')} /></Campo>
          <div className="grid grid-cols-3 gap-3"><Campo rotulo="Número"><Entrada {...e('numero')} /></Campo><Campo rotulo="Bairro"><Entrada {...e('bairro')} /></Campo><Campo rotulo="CEP"><Entrada {...e('cep')} /></Campo></div>
          <div className="grid grid-cols-3 gap-3"><div className="col-span-2"><Campo rotulo="Cidade"><Entrada {...e('cidade')} /></Campo></div><Campo rotulo="UF"><Entrada {...e('uf')} maxLength={2} /></Campo></div>
          <div className="grid grid-cols-2 gap-3"><Campo rotulo="Telefone"><Entrada {...e('telefone')} /></Campo><Campo rotulo="WhatsApp"><Entrada {...e('whatsapp')} placeholder="85999999999" /></Campo></div>
          <Campo rotulo="E-mail"><Entrada {...e('email')} /></Campo>
          <p className="rotulo mt-4 mb-2">Congregações</p>
          {cg.map((g, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 mb-2"><Entrada value={g.nome} placeholder="Nome" onChange={(ev) => setCg(i, 'nome', ev.target.value)} /><Entrada value={g.endereco || ''} placeholder="Endereço" onChange={(ev) => setCg(i, 'endereco', ev.target.value)} /><button className="btn btn-icone btn-fantasma text-perigo" onClick={() => set('congregacoes', cg.filter((_, j) => j !== i))}><Trash2 size={16} /></button></div>)}
          <button className="btn btn-sec btn-sm" onClick={() => set('congregacoes', [...cg, { nome: '', endereco: '', horario: '' }])}><Plus size={16} />Congregação</button>
        </>}
        {aba === 'horarios' && <>
          <p className="suave text-sm mb-3">Horários fixos dos cultos (aparecem em "Nossa igreja" e no início).</p>
          {hs.map((h, i) => <div key={i} className="grid grid-cols-[1fr_90px_1fr_auto] gap-2 mb-2 items-center"><Selecao value={h.dia} onChange={(ev) => setH(i, 'dia', ev.target.value)}>{DIAS.map((d) => <option key={d}>{d}</option>)}</Selecao><Entrada type="time" value={h.hora} onChange={(ev) => setH(i, 'hora', ev.target.value)} /><Entrada value={h.titulo} placeholder="Culto de celebração" onChange={(ev) => setH(i, 'titulo', ev.target.value)} /><button className="btn btn-icone btn-fantasma text-perigo" onClick={() => set('horarios', hs.filter((_, j) => j !== i))}><Trash2 size={16} /></button></div>)}
          <button className="btn btn-sec btn-sm" onClick={() => set('horarios', [...hs, { dia: 'Domingo', hora: '18:00', titulo: '' }])}><Plus size={16} />Horário</button>
        </>}
        {aba === 'links' && (['instagram', 'youtube', 'facebook', 'site', 'maps'] as const).map((k) => <Campo key={k} rotulo={k === 'maps' ? 'Link do Google Maps' : k[0].toUpperCase() + k.slice(1)}><Entrada value={links[k] || ''} onChange={(ev) => set('links', { ...links, [k]: ev.target.value })} placeholder="https://…" /></Campo>)}
        {aba === 'pix' && <>
          <div className="grid grid-cols-2 gap-3"><Campo rotulo="Tipo de chave"><Selecao value={pix.tipo} onChange={(ev) => set('pix', { ...pix, tipo: ev.target.value })}>{['cnpj', 'cpf', 'telefone', 'email', 'aleatoria'].map((t) => <option key={t} value={t}>{t}</option>)}</Selecao></Campo><Campo rotulo="Chave PIX"><Entrada value={pix.chave} onChange={(ev) => set('pix', { ...pix, chave: ev.target.value })} /></Campo></div>
          <Campo rotulo="Nome do recebedor (sem acentos, até 25 letras)"><Entrada value={pix.nome} maxLength={25} onChange={(ev) => set('pix', { ...pix, nome: ev.target.value })} /></Campo>
          <Campo rotulo="Cidade (sem acentos)"><Entrada value={pix.cidade} maxLength={15} onChange={(ev) => set('pix', { ...pix, cidade: ev.target.value })} /></Campo>
          <Campo rotulo="Mensagem na tela de ofertas"><AreaTexto rows={2} value={of.texto || ''} onChange={(ev) => set('oferta', { ...of, texto: ev.target.value })} /></Campo>
          <Campo rotulo="Tipos de oferta (um por linha)"><AreaTexto rows={4} value={(of.tipos || []).join('\n')} onChange={(ev) => set('oferta', { ...of, tipos: ev.target.value.split('\n') })} onBlur={(ev) => set('oferta', { ...of, tipos: ev.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })} /></Campo>
          <Interruptor rotulo="Ofertas pelo app ativas" checked={of.ativa !== false} onChange={(ev) => set('oferta', { ...of, ativa: ev.target.checked })} />
        </>}
        {aba === 'aovivo' && <>
          <Interruptor rotulo="Transmissão ao vivo agora" dica="Mostra o banner 'AO VIVO' no início" checked={!!av.ativo} onChange={(ev) => set('aovivo', { ...av, ativo: ev.target.checked })} />
          <Campo rotulo="Link do YouTube (vídeo ou canal/live)"><Entrada value={av.youtube || ''} onChange={(ev) => set('aovivo', { ...av, youtube: ev.target.value })} /></Campo>
          <Campo rotulo="Título"><Entrada value={av.titulo || ''} onChange={(ev) => set('aovivo', { ...av, titulo: ev.target.value })} placeholder="Culto de celebração" /></Campo>
          <Campo rotulo="Texto"><AreaTexto rows={2} value={av.texto || ''} onChange={(ev) => set('aovivo', { ...av, texto: ev.target.value })} /></Campo>
        </>}
        {aba === 'radio' && <>
          <Interruptor rotulo="Rádio ativa" checked={!!rd.ativa} onChange={(ev) => set('radio', { ...rd, ativa: ev.target.checked })} />
          <div className="grid grid-cols-2 gap-3"><Campo rotulo="Nome"><Entrada value={rd.nome || ''} onChange={(ev) => set('radio', { ...rd, nome: ev.target.value })} placeholder="Rádio IBNM" /></Campo><Campo rotulo="Slogan"><Entrada value={rd.slogan || ''} onChange={(ev) => set('radio', { ...rd, slogan: ev.target.value })} /></Campo></div>
          <Campo rotulo="Modo"><Selecao value={rd.modo || 'playlist'} onChange={(ev) => set('radio', { ...rd, modo: ev.target.value })}><option value="playlist">Programação automática (playlists)</option><option value="stream">Stream externo (URL)</option></Selecao></Campo>
          {rd.modo === 'stream' && <Campo rotulo="URL do stream"><Entrada value={rd.url || ''} onChange={(ev) => set('radio', { ...rd, url: ev.target.value })} /></Campo>}
          <Campo rotulo="Mensagem no player"><Entrada value={rd.mensagem || ''} onChange={(ev) => set('radio', { ...rd, mensagem: ev.target.value })} /></Campo>
          <Campo rotulo="Capa"><Upload valor={rd.capa || ''} pasta="radio" aoMudar={(url) => set('radio', { ...rd, capa: url })} /></Campo>
        </>}
      </div>
      <Botao bloco ocupado={ocupado} onClick={salvar} className="mt-4">Salvar configurações</Botao>
    </div>
  );
}

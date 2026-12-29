'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Radio, Music2, ListMusic, CalendarDays, MessageCircle, Settings, ArrowUpRight, Headphones, Save, RefreshCw } from 'lucide-react';
import { useAuth, useConfig, useRecarregarConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Campo, Entrada, Selecao, Interruptor, Botao, Esqueleto } from '@/components/ui';
import { DiagnosticoRadio } from '@/components/admin/DiagnosticoRadio';
import { GradeRadio } from '@/components/admin/GradeRadio';
import { Upload } from '@/components/admin/Upload';
import type { ConfigIgreja } from '@/lib/config';

type RadioCfg = ConfigIgreja['radio'];
type Lista = { id: string; nome: string };
type Medida = { titulo: string; total: number | null };
const areas = [
  { chave: 'radio-config', titulo: 'Configurações', desc: 'Identidade, transmissão e playlist padrão', Icone: Settings },
  { chave: 'radio-musicas', titulo: 'Biblioteca de áudio', desc: 'Adicionar e organizar faixas', Icone: Music2 },
  { chave: 'radio-playlists', titulo: 'Playlists', desc: 'Montar e ordenar listas', Icone: ListMusic },
  { chave: 'radio-grade', titulo: 'Programação', desc: 'Agendar programas por dia e horário', Icone: CalendarDays },
  { chave: 'radio-pedidos', titulo: 'Pedidos dos ouvintes', desc: 'Acompanhar pedidos de música', Icone: MessageCircle },
];

export default function CentralRadio() {
  const { pode } = useAuth(); const cfg = useConfig();
  const permitidas = areas.filter((a) => pode('area:' + a.chave));
  const podeConfig = pode('area:radio-config');
  const [medidas, setMedidas] = useState<Record<string, number | null>>({});
  const [falha, setFalha] = useState(false);
  const [busca, setBusca] = useState(0);
  const chaves = permitidas.map((a) => a.chave).join(',');
  useEffect(() => {
    let vivo = true;
    const itens = [
      ['radio-musicas','ibnm_radio_musicas','ativo',true],
      ['radio-playlists','ibnm_radio_playlists','ativa',true],
      ['radio-grade','ibnm_radio_grade','ativo',true],
      ['radio-pedidos','ibnm_radio_pedidos','status','novo'],
    ] as const;
    Promise.all(itens.filter(([k]) => chaves.split(',').includes(k)).map(async ([k,t,c,v]) => {
      const { count, error } = await supabase().from(t).select('id', { count: 'exact', head: true }).eq(c,v);
      return [k, error ? null : count || 0] as const;
    })).then((r) => { if (vivo) { setMedidas(Object.fromEntries(r)); setFalha(r.some((x) => x[1] === null)); } })
      .catch(() => { if (vivo) setFalha(true); });
    return () => { vivo = false; };
  }, [chaves, busca]);
  const resumo: Medida[] = [
    { titulo: 'Faixas ativas', total: medidas['radio-musicas'] ?? null },
    { titulo: 'Playlists ativas', total: medidas['radio-playlists'] ?? null },
    { titulo: 'Programas ativos', total: medidas['radio-grade'] ?? null },
    { titulo: 'Pedidos novos', total: medidas['radio-pedidos'] ?? null },
  ];
  const visiveis = areas.filter((a) => a.chave !== 'radio-config' && chaves.split(',').includes(a.chave));
  const [configAberta, setConfigAberta] = useState(false);
  return <div className="admin-central">
    <Cabecalho titulo="Central da Rádio" sub="Controle a programação e acompanhe o que chega aos ouvintes." voltar={false} grande />
    <div className="radio-admin-hero">
      <span className="radio-admin-icone"><Radio size={27} /></span>
      <div className="flex-1 min-w-0"><p className="rotulo">Rádio IBNM</p><h2 className="titulo text-xl">{cfg.radio.nome || 'Rádio IBNM'}</h2>
        <p className="suave text-sm">{cfg.radio.ativa ? 'Disponível no aplicativo' : 'Desativada no aplicativo'}</p></div>
      <Link href="/radio" className="btn btn-sec btn-sm"><Headphones size={17} />Ouvir</Link>
    </div>
    {!!visiveis.length && <section>
      <div className="admin-titulo"><h2 className="titulo text-xl">Panorama</h2><button className="btn btn-fantasma btn-sm" onClick={() => setBusca((n) => n + 1)}><RefreshCw size={16} />Atualizar</button></div>
      <div className="radio-admin-metricas">{visiveis.map((a) => {
        const m = resumo[areas.findIndex((x) => x.chave === a.chave) - 1];
        return <div key={a.chave} className="cartao p-3"><b className="text-2xl">{m?.total ?? '—'}</b><small className="suave block">{m?.titulo}</small></div>;
      })}</div>
      {falha && <p className="suave text-sm mt-2">Não foi possível consultar alguns indicadores. Tente atualizar.</p>}
    </section>}
    <section><h2 className="titulo text-xl mb-3">Gerenciar rádio</h2>
      <div className="admin-grade">{permitidas.map(({ chave, titulo, desc, Icone }) => chave === 'radio-config'
        ? <button key={chave} className="admin-recurso text-left" onClick={() => setConfigAberta((v) => !v)}><span className="admin-recurso-icone"><Icone size={20} /></span><span className="flex-1"><b>{titulo}</b><small>{desc}</small></span><ArrowUpRight size={16} /></button>
        : <Link key={chave} className="admin-recurso" href={'/admin/' + chave}><span className="admin-recurso-icone"><Icone size={20} /></span><span className="flex-1"><b>{titulo}</b><small>{desc}</small></span><ArrowUpRight size={16} /></Link>)}</div>
    </section>
    {pode('area:radio-grade') && <GradeRadio />}
    {pode('area:radio-musicas') && <DiagnosticoRadio />}
    {podeConfig && configAberta && <FormularioRadio />}
  </div>;
}

function FormularioRadio() {
  const cfg = useConfig(); const recarregar = useRecarregarConfig(); const { toast } = useToast();
  const [form, setForm] = useState<RadioCfg>(cfg.radio);
  const sujo = useRef(false);
  const [listas, setListas] = useState<Lista[] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  useEffect(() => { if (!sujo.current) setForm(cfg.radio); }, [cfg.radio]);
  useEffect(() => {
    let ativo = true;
    supabase().from('ibnm_radio_playlists').select('id,nome').eq('ativa', true).order('nome')
      .then(({ data, error }) => { if (ativo) { if (error) setErro('Não foi possível carregar as playlists.'); setListas((data || []) as Lista[]); } });
    return () => { ativo = false; };
  }, []);
  const mudar = <K extends keyof RadioCfg>(k: K, v: RadioCfg[K]) => { sujo.current = true; setForm((f) => ({ ...f, [k]: v })); };
  const modo = form.modo === 'stream' || (!form.modo && form.ao_vivo) ? 'stream' : 'playlist';
  const salvar = async () => {
    setErro('');
    if (form.ativa && modo === 'stream' && !/^https:\/\/\S+$/i.test(form.url || '')) { setErro('Informe uma URL HTTPS válida para o stream.'); return; }
    setOcupado(true);
    try {
      const { error } = await supabase().rpc('ibnm_salvar_config_radio', { p_radio: {
        ativa: !!form.ativa, modo, ao_vivo: modo === 'stream', nome: form.nome || '', slogan: form.slogan || '',
        url: form.url || '', capa: form.capa || '', mensagem: form.mensagem || '',
        fuso: form.fuso || 'America/Fortaleza', playlist_padrao: form.playlist_padrao || '',
      } });
      if (error) throw error;
      sujo.current = false; await recarregar(); toast('Configurações da rádio publicadas.');
    } catch (e) { setErro(mensagemErro(e)); } finally { setOcupado(false); }
  };
  return <section className="cartao p-5">
    <h2 className="titulo text-xl mb-3">Configurações da rádio</h2>
    <Interruptor rotulo="Rádio disponível" checked={!!form.ativa} onChange={(e) => mudar('ativa', e.target.checked)} />
    <Campo rotulo="Nome"><Entrada value={form.nome || ''} onChange={(e) => mudar('nome', e.target.value)} /></Campo>
    <Campo rotulo="Slogan"><Entrada value={form.slogan || ''} onChange={(e) => mudar('slogan', e.target.value)} /></Campo>
    <Campo rotulo="Modo de transmissão"><Selecao value={modo} onChange={(e) => mudar('modo', e.target.value)}><option value="playlist">Programação automática</option><option value="stream">Stream externo</option></Selecao></Campo>
    {modo === 'stream' ? <Campo rotulo="URL HTTPS do stream"><Entrada type="url" value={form.url || ''} onChange={(e) => mudar('url', e.target.value)} placeholder="https://…" /></Campo> : <>
      <Campo rotulo="Playlist padrão" dica="Usada quando não houver programa agendado."><Selecao value={form.playlist_padrao || ''} onChange={(e) => mudar('playlist_padrao', e.target.value)} disabled={!listas}>
        <option value="">Todas as faixas ativas</option>{(listas || []).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
      </Selecao></Campo>
      <Campo rotulo="Fuso horário"><Entrada value={form.fuso || 'America/Fortaleza'} onChange={(e) => mudar('fuso', e.target.value)} /></Campo>
    </>}
    <Campo rotulo="Mensagem no player"><Entrada value={form.mensagem || ''} onChange={(e) => mudar('mensagem', e.target.value)} /></Campo>
    <Campo rotulo="Capa"><Upload bucket="radio" pasta="capas" valor={form.capa || ''} aoMudar={(url) => mudar('capa', url)} /></Campo>
    {erro && <p role="alert" className="text-perigo text-sm mb-3">{erro}</p>}
    <Botao bloco ocupado={ocupado} onClick={salvar}><Save size={18} />Publicar configurações</Botao>
  </section>;
}

'use client';
/* Player global da Rádio IBNM — continua tocando ao navegar entre as telas */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase, cachePegar, cacheGuardar } from '@/lib/supabase';
import { useConfig } from './useApp';
import { usePathname } from 'next/navigation';
import * as Motor from '@/lib/radio-motor';

type Atual = { faixa: Motor.Faixa | null; programa: Motor.Programa | null; offset: number; restante: number; stream: boolean };
type RadioCtx = {
  ligada: boolean; modoStream: boolean; tocando: boolean; carregando: boolean; iniciada: boolean;
  atual: Atual; seguinte: { faixa: Motor.Faixa; inicio: number } | null; anteriores: { faixa: Motor.Faixa; inicio: number }[];
  dados: Motor.Dados | null; ouvintes: number; erro: string; sono: number | null;
  tocar: () => void; pausar: () => void; alternar: () => void; fechar: () => void; definirSono: (min: number | null) => void;
};
const Ctx = createContext<RadioCtx | null>(null);
export const useRadio = () => useContext(Ctx)!;

async function listarTudo<T>(tabela: string, ordem?: string): Promise<T[]> {
  const out: T[] = [];
  for (let off = 0; ; off += 1000) {
    let q = supabase().from(tabela).select('*').range(off, off + 999);
    if (ordem) q = q.order(ordem);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...((data || []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const sessaoId = () => {
  let s = sessionStorage.getItem('ibnm3.radio.sessao');
  if (!s) { s = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('ibnm3.radio.sessao', s); }
  return s;
};

export function RadioProvider({ children }: { children: ReactNode }) {
  const cfg = useConfig();
  const caminho = usePathname();
  const r = cfg.radio || { ativa: false };
  const ligada = !!r.ativa;
  const modoStream = !!r.url && (r.modo === 'stream' || (!r.modo && !!r.ao_vivo));

  const audio = useRef<HTMLAudioElement | null>(null);
  const [dados, setDados] = useState<Motor.Dados | null>(null);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [iniciada, setIniciada] = useState(false);
  const [erro, setErro] = useState('');
  const [ouvintes, setOuvintes] = useState(0);
  const [sono, setSono] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const chaveAtual = useRef('');
  const dadosRef = useRef<Motor.Dados | null>(null);
  const querTocar = useRef(false);

  /* elemento de áudio único */
  useEffect(() => {
    const a = new Audio(); a.preload = 'none';
    a.onplaying = () => { setTocando(true); setCarregando(false); setErro(''); };
    a.onpause = () => setTocando(false);
    a.onwaiting = () => setCarregando(true);
    a.onerror = () => { setCarregando(false); if (querTocar.current) setErro('Não consegui tocar agora. Tente de novo em instantes.'); };
    audio.current = a;
    return () => { a.pause(); a.removeAttribute('src'); };
  }, []);

  const precisaDados = caminho === '/radio' || iniciada;

  /* dados da programação */
  const carregarDados = useCallback(async () => {
    const c = cachePegar<Partial<Motor.Dados>>('radio');
    if (c && !dadosRef.current) { dadosRef.current = Motor.indexar(c.dados); setDados(dadosRef.current); }
    try {
      let resposta: Response | null = null;
      try {
        resposta = await fetch('/api/v1/radio/public', { cache: 'no-store' });
      } catch {
        // API indisponível por rede: tentar a compatibilidade legada abaixo.
      }
      if (resposta?.ok) {
        const payload = await resposta.json() as {
          schemaVersion?: number;
          station?: { state?: string };
          catalog?: {
            tracks?: { id: string; title: string; artist: string; album: string; category: string; audioUrl: string; coverUrl: string | null; durationSeconds: number }[];
            playlists?: { id: string; name: string; shuffle: boolean }[];
            playlistItems?: { id: string; playlistId: string; trackId: string; order: number }[];
            schedule?: { id: string; title: string; host: string; weekday: number | null; startsAt: string; endsAt: string; playlistId: string | null }[];
          };
        };
        if (payload.schemaVersion === 1 && payload.station?.state === 'offline') {
          // Offline é um estado válido da API, não uma falha: não recorrer ao catálogo legado.
          const vazio: Partial<Motor.Dados> = { musicas: [], playlists: [], itens: [], grade: [] };
          cacheGuardar('radio', vazio);
          dadosRef.current = Motor.indexar(vazio);
          setDados(dadosRef.current);
          return;
        }
        if (payload.schemaVersion === 1 && payload.station?.state === 'live') {
          // O stream ao vivo é tratado pelo modo stream; não carregar listas por leitura direta.
          const vazio: Partial<Motor.Dados> = { musicas: [], playlists: [], itens: [], grade: [] };
          cacheGuardar('radio', vazio);
          dadosRef.current = Motor.indexar(vazio);
          setDados(dadosRef.current);
          return;
        }
        if (payload.schemaVersion === 1 && payload.station?.state === 'automated' && payload.catalog) {
          const bruto: Partial<Motor.Dados> = {
            musicas: (payload.catalog.tracks || []).map((track) => ({
              id: track.id, titulo: track.title, artista: track.artist, album: track.album,
              categoria: track.category, url: track.audioUrl, capa: track.coverUrl || '',
              duracao_seg: track.durationSeconds, ativo: true,
            })),
            playlists: (payload.catalog.playlists || []).map((playlist) => ({
              id: playlist.id, nome: playlist.name, embaralhar: playlist.shuffle, ativa: true,
            })),
            itens: (payload.catalog.playlistItems || []).map((item) => ({
              id: item.id, playlist_id: item.playlistId, musica_id: item.trackId,
              ordem: item.order, criado_em: '',
            })),
            grade: (payload.catalog.schedule || []).map((program) => ({
              id: program.id, titulo: program.title, locutor: program.host,
              dia_semana: program.weekday, hora_ini: program.startsAt, hora_fim: program.endsAt,
              playlist_id: program.playlistId || '', ativo: true,
            })),
          };
          cacheGuardar('radio', bruto);
          dadosRef.current = Motor.indexar(bruto);
          setDados(dadosRef.current);
          return;
        }
      }

      // Compatibilidade temporária: se a API não estiver disponível, mantém a leitura anterior.
      const [musicas, playlists, itens, grade] = await Promise.all([
        listarTudo<Motor.Musica>('ibnm_radio_musicas'), listarTudo<Motor.Playlist>('ibnm_radio_playlists'),
        listarTudo<Motor.Item>('ibnm_radio_playlist_itens', 'ordem'), listarTudo<Motor.Programa>('ibnm_radio_grade'),
      ]);
      const bruto = { musicas, playlists, itens, grade };
      cacheGuardar('radio', bruto);
      dadosRef.current = Motor.indexar(bruto);
      setDados(dadosRef.current);
    } catch { /* fica com o cache */ }
  }, []);

  useEffect(() => { if (precisaDados && ligada && !modoStream && !dados) carregarDados(); }, [precisaDados, ligada, modoStream, dados, carregarDados]);
  useEffect(() => {
    if (!precisaDados || !ligada || modoStream) return;
    const atualizar = () => { if (document.visibilityState === 'visible') carregarDados(); };
    const t = setInterval(atualizar, 60000);
    document.addEventListener('visibilitychange', atualizar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', atualizar); };
  }, [precisaDados, ligada, modoStream, carregarDados]);

  const cfgMotor = useMemo<Motor.CfgRadio>(() => ({ fuso: r.fuso, playlist_padrao: r.playlist_padrao }), [r.fuso, r.playlist_padrao]);

  /* relógio de 1s enquanto estiver visível/tocando */
  useEffect(() => { if (!precisaDados || !ligada || modoStream) return; const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, [precisaDados, ligada, modoStream]);

  const agora = Date.now();
  const estado = useMemo(() => (dados && !modoStream ? Motor.noAr(dados, agora, cfgMotor) : null), [dados, modoStream, cfgMotor, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const atual: Atual = useMemo(() => {
    if (modoStream) return { faixa: null, programa: null, offset: 0, restante: 0, stream: true };
    if (!estado || estado.vazio) return { faixa: null, programa: null, offset: 0, restante: 0, stream: false };
    return { faixa: estado.faixa, programa: estado.programa, offset: estado.offset, restante: estado.restante, stream: false };
  }, [estado, modoStream]);

  const seguinte = useMemo(() => (dados && estado && !estado.vazio ? Motor.seguinte(dados, agora, cfgMotor, estado) : null), [dados, estado, cfgMotor]); // eslint-disable-line react-hooks/exhaustive-deps
  const anteriores = useMemo(() => (dados && !modoStream ? Motor.anteriores(dados, agora, cfgMotor, 5) : []), [dados, modoStream, cfgMotor, atual.faixa?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ligada) return;
    querTocar.current = false;
    chaveAtual.current = '';
    audio.current?.pause();
    audio.current?.removeAttribute('src');
    setIniciada(false);
  }, [ligada]);

  /* sincroniza o áudio com o que está no ar */
  useEffect(() => {
    const a = audio.current; if (!a || !querTocar.current) return;
    if (modoStream) {
      if (chaveAtual.current !== 'stream|' + r.url) { chaveAtual.current = 'stream|' + r.url; a.src = r.url!; a.play().catch(() => {}); }
      return;
    }
    if (!ligada || !estado || estado.vazio) return;
    const chave = estado.chave + '|' + estado.indice;
    if (chaveAtual.current !== chave) {
      chaveAtual.current = chave;
      setCarregando(true);
      a.src = estado.faixa.url;
      const ir = () => { try { a.currentTime = estado.offset + 0.4; } catch { /* ok */ } a.play().catch(() => {}); };
      a.onloadedmetadata = ir;
      a.load();
      supabase().rpc('ibnm_radio_tocou', { p_musica: estado.faixa.id }).then(() => {}, () => {});
      return;
    }
    if (!a.paused && a.readyState > 2 && Math.abs(a.currentTime - estado.offset) > 4) { try { a.currentTime = estado.offset; } catch { /* ok */ } }
  }, [estado, modoStream, r.url, ligada]);

  /* batida de ouvintes */
  useEffect(() => {
    if (!tocando) return;
    const bater = () => supabase().rpc('ibnm_radio_batida', { p_sessao: sessaoId() }).then(({ data }) => setOuvintes(Number(data) || 0), () => {});
    bater(); const t = setInterval(bater, 45000); return () => clearInterval(t);
  }, [tocando]);

  const tocar = useCallback(() => {
    querTocar.current = true; setIniciada(true); setErro(''); chaveAtual.current = '';
    setTick((x) => x + 1);
    const a = audio.current; if (a && modoStream && r.url) { a.src = r.url; a.play().catch(() => {}); chaveAtual.current = 'stream|' + r.url; }
  }, [modoStream, r.url]);
  const pausar = useCallback(() => { querTocar.current = false; audio.current?.pause(); setTocando(false); }, []);
  const alternar = useCallback(() => { if (querTocar.current) pausar(); else tocar(); }, [pausar, tocar]);
  const fechar = useCallback(() => { pausar(); setIniciada(false); audio.current?.removeAttribute('src'); }, [pausar]);

  /* temporizador para dormir */
  useEffect(() => {
    if (!sono) return;
    const t = setTimeout(() => { pausar(); setSono(null); }, sono * 60000);
    return () => clearTimeout(t);
  }, [sono, pausar]);

  /* tela de bloqueio / fones */
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({
      title: atual.faixa?.titulo || r.nome || 'Rádio IBNM',
      artist: atual.faixa?.artista || atual.programa?.titulo || r.slogan || 'Ao vivo',
      album: r.nome || 'Rádio IBNM',
      artwork: [{ src: atual.faixa?.capa || r.capa || '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    ms.setActionHandler('play', () => tocar());
    ms.setActionHandler('pause', () => pausar());
    ms.setActionHandler('stop', () => fechar());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual.faixa?.id, atual.programa?.id, r.nome]);

  const valor: RadioCtx = { ligada, modoStream, tocando, carregando, iniciada, atual, seguinte, anteriores, dados, ouvintes, erro, sono, tocar, pausar, alternar, fechar, definirSono: setSono };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

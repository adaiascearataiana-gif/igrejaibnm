import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { CFG } from '@/lib/config';

export const dynamic = 'force-dynamic';

type RadioConfig = {
  ativa?: boolean;
  modo?: string;
  nome?: string;
  slogan?: string;
  url?: string;
  capa?: string;
  mensagem?: string;
  fuso?: string;
};

const supabase = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function texto(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export async function GET() {
  try {
    const { data: configRow, error: configError } = await supabase
      .from('ibnm_config')
      .select('valor,atualizado_em')
      .eq('chave', 'igreja')
      .maybeSingle();

    if (configError) throw configError;

    const config = configRow?.valor as { radio?: RadioConfig } | null;
    const radio = config?.radio ?? {};
    const streamUrl = radio.ativa && radio.modo === 'stream'
      ? httpsUrl(radio.url)
      : null;
    const state = !radio.ativa
      ? 'offline'
      : radio.modo === 'stream'
        ? (streamUrl ? 'live' : 'offline')
        : 'automated';

    if (state !== 'automated') {
      return NextResponse.json({
        schemaVersion: 1,
        station: {
          slug: 'ibnm',
          name: texto(radio.nome, 'Rádio IBNM'),
          slogan: texto(radio.slogan),
          state,
          mode: radio.modo === 'stream' ? 'stream' : 'playlist',
          streamUrl,
          coverUrl: httpsUrl(radio.capa),
          message: texto(radio.mensagem),
          timezone: texto(radio.fuso, 'America/Fortaleza'),
          updatedAt: texto(configRow?.atualizado_em),
        },
        catalog: { tracks: [], playlists: [], playlistItems: [], schedule: [] },
      }, {
        headers: { 'Cache-Control': 'public, max-age=5, stale-while-revalidate=10' },
      });
    }

    const [tracksResult, playlistsResult, scheduleResult] = await Promise.all([
      supabase
        .from('ibnm_radio_musicas')
        .select('id,titulo,artista,album,categoria,duracao_seg,url,capa')
        .eq('ativo', true),
      supabase
        .from('ibnm_radio_playlists')
        .select('id,nome,embaralhar')
        .eq('ativa', true),
      supabase
        .from('ibnm_radio_grade')
        .select('id,titulo,locutor,dia_semana,hora_ini,hora_fim,playlist_id')
        .eq('ativo', true),
    ]);

    if (tracksResult.error) throw tracksResult.error;
    if (playlistsResult.error) throw playlistsResult.error;
    if (scheduleResult.error) throw scheduleResult.error;

    const tracks = tracksResult.data ?? [];
    const playlists = playlistsResult.data ?? [];
    const schedule = scheduleResult.data ?? [];
    const playlistIds = playlists.map((playlist) => playlist.id);
    const trackIds = tracks.map((track) => track.id);

    let playlistItems: {
      id: string;
      playlist_id: string;
      musica_id: string;
      ordem: number;
    }[] = [];

    if (playlistIds.length > 0 && trackIds.length > 0) {
      const { data, error } = await supabase
        .from('ibnm_radio_playlist_itens')
        .select('id,playlist_id,musica_id,ordem')
        .in('playlist_id', playlistIds)
        .in('musica_id', trackIds)
        .order('ordem', { ascending: true });
      if (error) throw error;
      playlistItems = data ?? [];
    }

    const catalog = {
      tracks: tracks.map((track) => ({
        id: track.id,
        title: texto(track.titulo),
        artist: texto(track.artista),
        album: texto(track.album),
        category: texto(track.categoria),
        audioUrl: httpsUrl(track.url),
        coverUrl: httpsUrl(track.capa),
        durationSeconds: Number(track.duracao_seg) || 0,
      })).filter((track) => track.audioUrl && track.durationSeconds > 0),
      playlists: playlists.map((playlist) => ({
        id: playlist.id,
        name: texto(playlist.nome),
        shuffle: Boolean(playlist.embaralhar),
      })),
      playlistItems: playlistItems.map((item) => ({
        id: item.id,
        playlistId: item.playlist_id,
        trackId: item.musica_id,
        order: Number(item.ordem) || 0,
      })),
      schedule: schedule.map((program) => ({
        id: program.id,
        title: texto(program.titulo),
        host: texto(program.locutor),
        weekday: program.dia_semana,
        startsAt: texto(program.hora_ini),
        endsAt: texto(program.hora_fim),
        playlistId: program.playlist_id,
      })),
    };

    return NextResponse.json({
      schemaVersion: 1,
      station: {
        slug: 'ibnm',
        name: texto(radio.nome, 'Rádio IBNM'),
        slogan: texto(radio.slogan),
        state: 'automated',
        mode: 'playlist',
        streamUrl: null,
        coverUrl: httpsUrl(radio.capa),
        message: texto(radio.mensagem),
        timezone: texto(radio.fuso, 'America/Fortaleza'),
        updatedAt: texto(configRow?.atualizado_em),
      },
      catalog,
    }, {
      headers: { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=30' },
    });
  } catch {
    return NextResponse.json(
      { error: 'radio_unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

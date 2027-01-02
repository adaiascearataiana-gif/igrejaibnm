import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { CFG } from '@/lib/config';
import { estadoDaRadio, normalizarCatalogo, texto, httpsUrl, type RadioConfigPublica } from '@/lib/radio-public-contract';

export const dynamic = 'force-dynamic';

const supabase = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

export async function GET() {
  try {
    const { data: configRow, error: configError } = await supabase
      .from('ibnm_config')
      .select('valor,atualizado_em')
      .eq('chave', 'igreja')
      .maybeSingle();

    if (configError) throw configError;

    const config = configRow?.valor as { radio?: RadioConfigPublica } | null;
    const radio = config?.radio ?? {};
    const { state, mode, streamUrl } = estadoDaRadio(radio);

    if (state !== 'automated') {
      return NextResponse.json({
        schemaVersion: 1,
        station: {
          slug: 'ibnm',
          name: texto(radio.nome, 'Rádio IBNM'),
          slogan: texto(radio.slogan),
          state,
          mode,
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

    const catalog = normalizarCatalogo({
      tracks,
      playlists,
      playlistItems,
      schedule,
    });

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

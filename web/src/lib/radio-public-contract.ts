export type RadioConfigPublica = {
  ativa?: boolean;
  modo?: string;
  ao_vivo?: boolean;
  nome?: string;
  slogan?: string;
  url?: string;
  capa?: string;
  mensagem?: string;
  fuso?: string;
};

export function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export function texto(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function estadoDaRadio(config: RadioConfigPublica) {
  const ativa = config.ativa === true;
  // Preserve the legacy ao_vivo flag only when no explicit mode was saved.
  const modoStream = config.modo === "stream"
    || (!config.modo && config.ao_vivo === true);
  const streamUrl = ativa && modoStream ? httpsUrl(config.url) : null;
  const state = !ativa
    ? "offline"
    : modoStream
      ? (streamUrl ? "live" : "offline")
      : "automated";
  return {
    state,
    mode: modoStream ? "stream" : "playlist",
    streamUrl,
  } as const;
}

type TrackRow = {
  id: string;
  titulo: unknown;
  artista: unknown;
  album: unknown;
  categoria: unknown;
  url: unknown;
  capa: unknown;
  duracao_seg: unknown;
};
type PlaylistRow = { id: string; nome: unknown; embaralhar: unknown };
type PlaylistItemRow = { id: string; playlist_id: string; musica_id: string; ordem: unknown };
type ScheduleRow = {
  id: string;
  titulo: unknown;
  locutor: unknown;
  dia_semana: number | null;
  hora_ini: unknown;
  hora_fim: unknown;
  playlist_id: string | null;
};

export function normalizarCatalogo(input: {
  tracks: TrackRow[];
  playlists: PlaylistRow[];
  playlistItems: PlaylistItemRow[];
  schedule: ScheduleRow[];
}) {
  const activeTrackIds = new Set<string>();
  const activePlaylistIds = new Set(input.playlists.map((playlist) => playlist.id));
  const tracks = input.tracks.map((track) => {
    const audioUrl = httpsUrl(track.url);
    const parsedDuration = Number(track.duracao_seg);
    const durationSeconds = Number.isFinite(parsedDuration) && parsedDuration > 0
      ? parsedDuration
      : 0;
    if (audioUrl && durationSeconds > 0) activeTrackIds.add(track.id);
    return {
      id: track.id,
      title: texto(track.titulo),
      artist: texto(track.artista),
      album: texto(track.album),
      category: texto(track.categoria),
      audioUrl,
      coverUrl: httpsUrl(track.capa),
      durationSeconds,
    };
  }).filter((track) => track.audioUrl && track.durationSeconds > 0);

  return {
    tracks,
    playlists: input.playlists.map((playlist) => ({
      id: playlist.id,
      name: texto(playlist.nome),
      shuffle: playlist.embaralhar === true,
    })),
    playlistItems: input.playlistItems
      .filter((item) => activePlaylistIds.has(item.playlist_id) && activeTrackIds.has(item.musica_id))
      .map((item) => {
        const parsedOrder = Number(item.ordem);
        return {
          id: item.id,
          playlistId: item.playlist_id,
          trackId: item.musica_id,
          order: Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 0,
        };
      }),
    schedule: input.schedule
      .filter((program) => program.playlist_id === null || activePlaylistIds.has(program.playlist_id))
      .map((program) => ({
      id: program.id,
      title: texto(program.titulo),
      host: texto(program.locutor),
      weekday: program.dia_semana,
      startsAt: texto(program.hora_ini),
      endsAt: texto(program.hora_fim),
      playlistId: program.playlist_id,
    })),
  };
}

import test from "node:test";
import assert from "node:assert/strict";
import { estadoDaRadio, httpsUrl, normalizarCatalogo } from "../src/lib/radio-public-contract.ts";

test("only HTTPS stream and media URLs are accepted", () => {
  assert.equal(httpsUrl("https://cdn.example.com/live.mp3"), "https://cdn.example.com/live.mp3");
  assert.equal(httpsUrl("http://cdn.example.com/live.mp3"), null);
  assert.equal(httpsUrl("javascript:alert(1)"), null);
  assert.equal(httpsUrl("https://user:secret@stream.example/live.mp3"), null);
  assert.equal(httpsUrl("not a URL"), null);
});

test("station state is offline, live or automated according to validated configuration", () => {
  assert.deepEqual(estadoDaRadio({ ativa: false, modo: "stream", url: "https://stream.example/live" }), {
    state: "offline", mode: "stream", streamUrl: null,
  });
  assert.deepEqual(estadoDaRadio({ ativa: true, modo: "stream", url: "http://stream.example/live" }), {
    state: "offline", mode: "stream", streamUrl: null,
  });
  assert.deepEqual(estadoDaRadio({ ativa: true, modo: "stream", url: "https://stream.example/live" }), {
    state: "live", mode: "stream", streamUrl: "https://stream.example/live",
  });
  assert.deepEqual(estadoDaRadio({ ativa: "false", modo: "stream", url: "https://stream.example/live" }), {
    state: "offline", mode: "stream", streamUrl: null,
  });
  assert.deepEqual(estadoDaRadio({ ativa: true, modo: "playlist" }), {
    state: "automated", mode: "playlist", streamUrl: null,
  });
});

test("automated catalog drops unsafe audio and orphan playlist items", () => {
  const catalog = normalizarCatalogo({
    tracks: [
      { id: "track-good", titulo: "Good", artista: "Artist", album: "", categoria: "", url: "https://media.example/good.mp3", capa: "https://media.example/cover.jpg", duracao_seg: 180 },
      { id: "track-http", titulo: "Unsafe", artista: "", album: "", categoria: "", url: "http://media.example/unsafe.mp3", capa: "", duracao_seg: 180 },
      { id: "track-zero", titulo: "Zero", artista: "", album: "", categoria: "", url: "https://media.example/zero.mp3", capa: "", duracao_seg: 0 },
      { id: "track-infinite", titulo: "Infinite", artista: "", album: "", categoria: "", url: "https://media.example/infinite.mp3", capa: "", duracao_seg: Number.POSITIVE_INFINITY },
    ],
    playlists: [{ id: "playlist-active", nome: "Active", embaralhar: true }],
    playlistItems: [
      { id: "item-valid", playlist_id: "playlist-active", musica_id: "track-good", ordem: 1 },
      { id: "item-infinite-order", playlist_id: "playlist-active", musica_id: "track-good", ordem: Number.POSITIVE_INFINITY },
      { id: "item-negative-order", playlist_id: "playlist-active", musica_id: "track-good", ordem: -1 },
      { id: "item-inactive-playlist", playlist_id: "playlist-missing", musica_id: "track-good", ordem: 2 },
      { id: "item-unsafe-track", playlist_id: "playlist-active", musica_id: "track-http", ordem: 3 },
    ],
    schedule: [
      { id: "program-1", titulo: "Manhã", locutor: "Locutor", dia_semana: 1, hora_ini: "08:00", hora_fim: "09:00", playlist_id: "playlist-active" },
      { id: "program-orphan", titulo: "Sem playlist", locutor: "", dia_semana: 2, hora_ini: "10:00", hora_fim: "11:00", playlist_id: "playlist-missing" },
      { id: "program-manual", titulo: "Manual", locutor: "", dia_semana: 3, hora_ini: "12:00", hora_fim: "13:00", playlist_id: null },
    ],
  });

  assert.deepEqual(catalog.tracks.map((track) => track.id), ["track-good"]);
  assert.deepEqual(catalog.playlistItems.map((item) => item.id), ["item-valid", "item-infinite-order", "item-negative-order"]);
  assert.deepEqual(catalog.playlistItems.map((item) => item.order), [1, 0, 0]);
  assert.equal(catalog.playlists[0].shuffle, true);
  assert.equal(normalizarCatalogo({ tracks: [], playlists: [{ id: "p", nome: "P", embaralhar: "false" }], playlistItems: [], schedule: [] }).playlists[0].shuffle, false);
  assert.equal(catalog.schedule[0].title, "Manhã");
  assert.deepEqual(catalog.schedule.map((program) => program.id), ["program-1", "program-manual"]);
});


test("player catalog reads only through the public API contract", async () => {
  const { readFile } = await import("node:fs/promises");
  const hook = await readFile(new URL("../src/hooks/useRadio.tsx", import.meta.url), "utf8");
  const route = await readFile(new URL("../src/app/api/v1/radio/public/route.ts", import.meta.url), "utf8");

  for (const table of ["ibnm_radio_musicas", "ibnm_radio_playlists", "ibnm_radio_playlist_itens", "ibnm_radio_grade"]) {
    assert.equal(hook.includes(".from('" + table + "')"), false, "player must not read catalog table directly: " + table);
    assert.equal(route.includes(".from('" + table + "')"), true, "public API must own catalog selection: " + table);
  }
  assert.match(hook, /fetch\(['"]\/api\/v1\/radio\/public['"]/);
  assert.match(hook, /ibnm_radio_tocou/);
  assert.match(hook, /ibnm_radio_batida/);
  assert.doesNotMatch(route, /\.insert\(|\.update\(|\.delete\(/);
});

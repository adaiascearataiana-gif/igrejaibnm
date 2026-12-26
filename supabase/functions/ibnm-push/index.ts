// Edge Function "ibnm-push" — notificações no celular (Web Push)
//
// GET  /functions/v1/ibnm-push            → { chave: VAPID_PUBLIC }  (público; o app usa para assinar)
// POST /functions/v1/ibnm-push            → envia uma notificação para os aparelhos cadastrados
//      corpo: { titulo, corpo, link, tema, publico }
//      exige: usuário logado com a área "push" (ibnm_tem_secao('push')) ou ADM
//
// Secrets necessários no projeto: VAPID_PUBLIC, VAPID_PRIVATE, IBNM_INTERNO (segredo igual ao de ibnm_interno.segredo no banco).
// POST com header x-ibnm-interno + { modo: "caixa", id } → push individual (chamado pelo banco via pg_net).
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY são injetados automaticamente.

import webpush from "npm:web-push@3.6.7";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC") || "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE") || "";
const ASSUNTO = Deno.env.get("VAPID_SUBJECT") || "mailto:contato@ibnm.app";
const INTERNO = Deno.env.get("IBNM_INTERNO") || "";

async function rest(caminho: string, init: RequestInit = {}, token = SERVICE) {
  const r = await fetch(`${URL_SB}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const t = await r.text();
  let d: unknown = null;
  try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d && "message" in (d as Record<string, unknown>) ? String((d as Record<string, unknown>).message) : `REST ${r.status}`);
  return d;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  if (req.method === "GET") {
    if (!VAPID_PUBLIC) return json({ erro: "VAPID_PUBLIC não configurada." }, 500);
    return json({ chave: VAPID_PUBLIC });
  }
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) return json({ erro: "Chaves VAPID não configuradas." }, 500);

  // ---- modo interno: o banco (pg_net) pede para avisar UMA pessoa (ibnm_caixa) ----
  if (INTERNO && req.headers.get("x-ibnm-interno") === INTERNO) {
    let c: Record<string, unknown> = {};
    try { c = await req.json(); } catch { /* vazio */ }
    if (c.modo !== "caixa" || !c.id) return json({ erro: "Pedido interno inválido." }, 400);
    const linhas = (await rest(`ibnm_caixa?id=eq.${c.id}&select=id,user_id,titulo,corpo,link,icone`)) as Array<{ id: string; user_id: string; titulo: string; corpo: string; link: string }>;
    const m = linhas?.[0];
    if (!m) return json({ erro: "Mensagem não encontrada." }, 404);
    const subs = (await rest(`ibnm_push_assinaturas?user_id=eq.${m.user_id}&select=endpoint,sub`)) as Array<{ endpoint: string; sub: Record<string, unknown> }>;
    if (!subs.length) return json({ ok: true, enviados: 0 });
    webpush.setVapidDetails(ASSUNTO, VAPID_PUBLIC, VAPID_PRIVATE);
    const payload = JSON.stringify({ title: m.titulo, body: m.corpo, link: m.link || "/", id: m.id, tag: "ibnm-caixa-" + m.id });
    let enviados = 0; const mortas: string[] = [];
    await Promise.all(subs.map(async (s) => {
      try { await webpush.sendNotification(s.sub as never, payload, { TTL: 60 * 60 * 24 }); enviados++; }
      catch (e) { const st = (e as { statusCode?: number }).statusCode; if (st === 404 || st === 410) mortas.push(s.endpoint); }
    }));
    for (const ep of mortas) { try { await rest(`ibnm_push_assinaturas?endpoint=eq.${encodeURIComponent(ep)}`, { method: "DELETE" }); } catch { /* ignora */ } }
    return json({ ok: true, enviados, removidas: mortas.length });
  }

  // quem está chamando precisa ter a área "push"
  const auth = req.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token || token === ANON) return json({ erro: "Entre no app para enviar notificações." }, 401);
  let pode = false;
  let userId: string | null = null;
  try {
    pode = (await rest("rpc/ibnm_tem_secao", { method: "POST", body: JSON.stringify({ p_chave: "push" }) }, token)) === true;
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } }).then((r) => r.json());
    userId = u?.id || null;
  } catch (e) {
    return json({ erro: "Não foi possível validar sua permissão: " + (e as Error).message }, 403);
  }
  if (!pode) return json({ erro: "Sua conta não tem permissão para enviar notificações." }, 403);

  let corpo: Record<string, unknown> = {};
  try { corpo = await req.json(); } catch { /* vazio */ }
  const titulo = String(corpo.titulo || corpo.title || "").trim().slice(0, 80);
  const texto = String(corpo.corpo || corpo.body || "").trim().slice(0, 300);
  const link = String(corpo.link || "#/novidades").trim();
  const tema = String(corpo.tema || "avisos");
  const publico = corpo.publico === "membros" ? "membros" : "todos";
  if (!titulo || !texto) return json({ erro: "Informe título e mensagem." }, 400);

  // registra a notificação (aparece em "Novidades" mesmo para quem não ativou push)
  const icone = ({ avisos: "📌", devocional: "📖", eventos: "🗓️", oracao: "🙏", radio: "📻" } as Record<string, string>)[tema] || "🔔";
  const registro = (await rest("ibnm_notificacoes", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ titulo, corpo: texto, link, icone, publico, criado_por: userId }),
  })) as Array<{ id: string }>;
  const notifId = registro?.[0]?.id || "";

  // assinaturas
  let subs = (await rest(`ibnm_push_assinaturas?select=endpoint,user_id,sub,prefs${publico === "membros" ? "&user_id=not.is.null" : ""}`)) as Array<{ endpoint: string; sub: Record<string, unknown>; prefs: Record<string, boolean> | null }>;
  subs = subs.filter((s) => !s.prefs || s.prefs[tema] !== false);

  webpush.setVapidDetails(ASSUNTO, VAPID_PUBLIC, VAPID_PRIVATE);
  const payload = JSON.stringify({ title: titulo, body: texto, link, id: notifId, tag: "ibnm-" + (notifId || Date.now()) });

  let enviados = 0, falhas = 0;
  const mortas: string[] = [];
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification(s.sub as never, payload, { TTL: 60 * 60 * 12 });
      enviados++;
    } catch (e) {
      falhas++;
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) mortas.push(s.endpoint);
    }
  }));

  // limpa assinaturas que não existem mais
  for (const ep of mortas) {
    try { await rest(`ibnm_push_assinaturas?endpoint=eq.${encodeURIComponent(ep)}`, { method: "DELETE" }); } catch { /* ignora */ }
  }
  if (notifId) {
    try { await rest(`ibnm_notificacoes?id=eq.${notifId}`, { method: "PATCH", body: JSON.stringify({ enviados }) }); } catch { /* ignora */ }
  }

  return json({ ok: true, enviados, falhas, removidas: mortas.length, total: subs.length });
});

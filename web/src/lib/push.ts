'use client';
import { supabase } from './supabase';
import { CFG } from './config';

export type PrefsPush = { avisos: boolean; devocional: boolean; eventos: boolean; oracao: boolean; radio: boolean };
const PADRAO: PrefsPush = { avisos: true, devocional: true, eventos: true, oracao: true, radio: false };
const CHAVE = 'ibnm3.push.prefs';

function base64ParaBytes(b64: string) {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(s); return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export const Push = {
  suportado: () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  ehIOS: () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent),
  permissao: (): NotificationPermission => { try { return Notification.permission; } catch { return 'default'; } },
  prefs: (): PrefsPush => { if (typeof window === 'undefined') return { ...PADRAO }; try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return { ...PADRAO }; } },
  guardarPrefs(p: PrefsPush) {
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* ok */ }
    Push.assinatura().then((s) => { if (s) supabase().from('ibnm_push_assinaturas').update({ prefs: p }).eq('endpoint', s.endpoint).then(() => { /* ok */ }); });
  },
  async assinatura(): Promise<PushSubscription | null> {
    if (!Push.suportado()) return null;
    try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch { return null; }
  },
  async chavePublica(): Promise<string> {
    const r = await fetch(`${CFG.SUPABASE_URL}/functions/v1/ibnm-push`, { headers: { apikey: CFG.SUPABASE_KEY } });
    const j = await r.json().catch(() => ({}));
    if (!j?.chave) throw new Error('Servidor de notificações não configurado.');
    return j.chave;
  },
  async ativar(logado: boolean) {
    if (!Push.suportado()) throw new Error(Push.ehIOS() ? 'No iPhone, instale o app na tela de início primeiro.' : 'Este navegador não permite notificações.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Permissão negada. Libere as notificações nas configurações do navegador.');
    const [reg, chave] = await Promise.all([navigator.serviceWorker.ready, Push.chavePublica()]);
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ParaBytes(chave) as BufferSource }));
    await Push.salvar(sub, logado);
  },
  async salvar(sub: PushSubscription, logado: boolean) {
    const { data: { user } } = logado ? await supabase().auth.getUser() : { data: { user: null } };
    const { error } = await supabase().from('ibnm_push_assinaturas').upsert({ endpoint: sub.endpoint, user_id: user?.id || null, sub: sub.toJSON(), prefs: Push.prefs(), aparelho: navigator.userAgent.slice(0, 90), atualizado_em: new Date().toISOString() }, { onConflict: 'endpoint' });
    if (error) throw error;
    try { localStorage.setItem('ibnm3.push.ativo', '1'); } catch { /* ok */ }
  },
  async desativar() {
    const s = await Push.assinatura(); if (!s) return;
    await supabase().from('ibnm_push_assinaturas').delete().eq('endpoint', s.endpoint);
    await s.unsubscribe(); try { localStorage.removeItem('ibnm3.push.ativo'); } catch { /* ok */ }
  },
  /** Quando a pessoa entra, liga a assinatura deste aparelho à conta. */
  async vincular() { const s = await Push.assinatura(); if (s) await Push.salvar(s, true).catch(() => { /* ok */ }); },
};

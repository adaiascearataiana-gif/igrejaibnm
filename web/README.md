# App IBNM 3.0 (Next.js)

Novo aplicativo da Igreja Batista em Nova Metrópole — reescrito em Next.js 16 + Tailwind 4, usando o mesmo Supabase do app anterior (nada de contas, rádio ou conteúdo se perde).

**No ar em: https://ibnm.vercel.app** (Vercel, projeto `ibnm`, Root Directory `web`, deploy automático da `main`).
Supabase: projeto `mmibnm` (`whtbzermbyuxicswyvsy`), com Site URL e Redirect URLs já apontando para o Vercel.

## Rodar localmente
```bash
cd web
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção
npx tsc --noEmit && npx eslint src
```

## Publicar na Vercel
1. Importe o repositório na Vercel.
2. **Root Directory:** `web` (importante!).
3. Framework: Next.js (detectado). Sem variáveis obrigatórias — as chaves públicas já estão em `src/lib/config.ts`; se quiser, defina `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_KEY`.
4. No Supabase → Authentication → URL Configuration, adicione o domínio da Vercel em *Site URL* / *Redirect URLs* (login com Google e link de recuperação de senha).

## Estrutura
- `src/app/*` — uma pasta por tela (Início, Bíblia, Devocional, Agenda, Mídia, Rádio, Oração, Ofertar, Grupos, Galeria, Admin…).
- `src/components/ui` — componentes visuais; `components/shell` — casca do app (barra inferior, mini-player); `components/admin` — CRUD genérico do painel.
- `src/hooks` — `useApp` (tema, sessão, config, toast), `useRadio` (motor da rádio), `useDados` (cache offline).
- `src/lib` — Supabase, Bíblia, PIX, datas, motor da rádio, push, catálogo de recursos do painel (`admin-recursos.ts`).
- `public/biblia` — Bíblia ARA em JSON (lida no aparelho, funciona offline); `public/sw.js` — service worker (offline + push).

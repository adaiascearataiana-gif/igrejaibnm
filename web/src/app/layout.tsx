import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import { Provedores } from '@/hooks/useApp';
import { RadioProvider } from '@/hooks/useRadio';
import { Concha } from '@/components/shell/Concha';

const inter = localFont({
  src: [
    { path: '../fonts/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: '../fonts/inter-latin-wght-italic.woff2', weight: '100 900', style: 'italic' },
  ],
  variable: '--fonte-sans', display: 'swap',
});
const fraunces = localFont({
  src: [
    { path: '../fonts/fraunces-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: '../fonts/fraunces-latin-wght-italic.woff2', weight: '100 900', style: 'italic' },
  ],
  variable: '--fonte-display', display: 'swap',
});
const montserrat = localFont({ src: '../fonts/montserrat-latin-wght-normal.woff2', weight: '100 900', variable: '--fonte-marca', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'IBNM — Igreja Batista em Nova Metrópole', template: '%s · IBNM' },
  description: 'Bíblia, devocional, mensagens, agenda, rádio, oração, grupos e ofertas da Igreja Batista em Nova Metrópole.',
  applicationName: 'IBNM',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'IBNM', statusBarStyle: 'default' },
  icons: { icon: '/icons/favicon-32.png', apple: '/icons/apple-touch-icon.png' },
};
export const viewport: Viewport = {
  themeColor: '#f6f3ee', width: 'device-width', initialScale: 1, viewportFit: 'cover', maximumScale: 1,
};

const SCRIPT_TEMA = `try{var t=localStorage.getItem("ibnm3.tema")||"auto";var e=t==="escuro"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.tema=e?"escuro":"claro";var f=localStorage.getItem("ibnm3.fonte");if(f)document.documentElement.style.setProperty("--escala",f);}catch(x){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${fraunces.variable} ${montserrat.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} /></head>
      <body>
        <Provedores>
          <RadioProvider>
            <Concha>{children}</Concha>
          </RadioProvider>
        </Provedores>
      </body>
    </html>
  );
}

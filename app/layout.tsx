import type { Metadata, Viewport } from 'next';
import './globals.css';
import './admin.css';

export const metadata: Metadata = {
  title: 'Urna Eletrônica Online — Simulador de votação',
  description:
    'Simulador de votação online inspirado na urna eletrônica brasileira. Vote, ouça o som de confirmação e veja os resultados no painel do administrador.',
};

export const viewport: Viewport = {
  themeColor: '#0d1b2a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

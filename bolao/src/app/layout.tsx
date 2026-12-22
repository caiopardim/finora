import type { Metadata, Viewport } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import './globals.css';

const corpo = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-corpo' });
const placar = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-placar' });

export const metadata: Metadata = {
  title: { default: 'Bolão Brasileirão 2027', template: '%s · Bolão Brasileirão 2027' },
  description: 'Palpites, pontos e ranking das 38 rodadas do Brasileirão Série A 2027.',
  robots: { index: false },
};
export const viewport: Viewport = { themeColor: '#08110d' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" className={`${corpo.variable} ${placar.variable}`}><body>{children}</body></html>;
}

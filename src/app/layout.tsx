import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { connection } from 'next/server';
import { getSettings } from '@/lib/data';
import { siteUrl } from '@/lib/site';
import './globals.css';

const display = localFont({ src: '../fonts/dela-gothic-one.woff2', variable: '--font-display', weight: '400' });
const text = localFont({ src: '../fonts/m-plus-1.woff2', variable: '--font-text', weight: '100 900' });
const code = localFont({ src: '../fonts/m-plus-1-code.woff2', variable: '--font-code', weight: '100 700', preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { handle, lead } = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${handle}, bug bounty hunter`, template: `%s, by ${handle}` },
    description: lead,
    applicationName: handle,
    alternates: { types: { 'application/rss+xml': '/feed.xml' } },
    openGraph: { type: 'website', siteName: handle, images: ['/og'] },
    twitter: { card: 'summary_large_image' },
  };
}

export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'dark' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Every response carries its own CSP nonce, so pages are rendered per request.
  await connection();
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${code.variable}`}>
      <body>{children}</body>
    </html>
  );
}

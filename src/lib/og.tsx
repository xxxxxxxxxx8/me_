import 'server-only';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const file = (name: string) => readFile(path.join(process.cwd(), 'src/fonts', name));

/** 1200x630 share picture: the hero, with the title in place of the name. */
export async function shareImage(title: string, line: string) {
  const [font, figure] = await Promise.all([file('dela-gothic-one.woff'), file('og-figure.png')]);
  const size = title.length > 60 ? 50 : title.length > 36 ? 60 : title.length > 14 ? 70 : 96;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#b90c0c', position: 'relative', fontFamily: 'Dela' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/png;base64,${figure.toString('base64')}`} width={1098} height={630} style={{ position: 'absolute', left: 382, top: 0 }} />
        <div style={{ position: 'absolute', left: 60, top: 56, width: 560, height: 520, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ fontSize: size, lineHeight: 1.12, color: '#000', letterSpacing: '-0.01em' }}>{title}</div>
          <div style={{ fontSize: 28, color: '#ece9ee' }}>{line}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Dela', data: font, weight: 400 }], headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400' } },
  );
}

import Link from 'next/link';
import type { Settings } from '@/lib/types';
import { HeroMotion } from './hero-motion';
import { ProfileLinks } from './profile-links';
import { Prompt } from './prompt';

/** The character as a hex editor shows it: "C" is 43. */
const hex = (char: string) => char.codePointAt(0)!.toString(16).padStart(2, '0');

function split(handle: string): string[] {
  const chars = [...handle];
  if (chars.length < 6) return [handle];
  const half = Math.floor(chars.length / 2);
  return [chars.slice(0, half).join(''), chars.slice(half).join('')];
}

export function Handle({ handle }: { handle: string }) {
  const lines = split(handle);
  const longest = Math.min(12, Math.max(...lines.map((l) => [...l].length)));
  let i = 0;
  return (
    // The name starts as its own bytes, and each one turns into its letter. The light from the eye shows them again (hero-name.ts).
    <h1 className="handle" data-longest={longest}>
      <span className="sr-only">{handle}</span>
      <span aria-hidden="true">
        {lines.map((line, n) => (
          <span key={n} className="handle-line">
            {[...line].map((char) => (
              <span key={i++} className="glyph">
                <span className="glyph-real">{char}</span>
                <span className="glyph-byte" data-byte={hex(char)} />
                <span className="glyph-code" data-char={char} data-byte={hex(char)} />
              </span>
            ))}
          </span>
        ))}
        <span className="handle-beam" />
      </span>
    </h1>
  );
}

const srcSet = (type: string) => [900, 1600, 2400].map((w) => `/art/figure-${w}.${type} ${w}w`).join(', ');
const SIZES = '(max-width: 760px) 175vw, min(98vw, 174svh)';

export function Figure({ custom, priority = false }: { custom?: string; priority?: boolean }) {
  const alt = 'Anime drawing of a white-haired fighter in a black coat, looking back over one shoulder with yellow eyes';
  if (custom) {
    // Uploaded pictures are already resized and re-encoded by the dashboard.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="figure-img is-custom" src={`/media/${custom}`} alt="" fetchPriority={priority ? 'high' : undefined} />;
  }
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet('avif')} sizes={SIZES} />
      <img
        className="figure-img" src="/art/figure-1600.webp" srcSet={srcSet('webp')} sizes={SIZES}
        width={1600} height={918} alt={alt} fetchPriority={priority ? 'high' : undefined}
      />
    </picture>
  );
}

export function Hero({ settings }: { settings: Settings }) {
  return (
    <HeroMotion>
      {/* Where the iris sits, in percent of the drawing. An uploaded picture opens from its upper middle. */}
      <div className="hero-figure" data-eye={settings.hero ? '50 42' : '41.1 49.9'}>
        <Figure custom={settings.hero} priority />
        <canvas className="hero-bytes" aria-hidden="true" />
        {settings.hero ? null : <span className="hero-eye" />}
        <span className="hero-offset" aria-hidden="true" hidden />
      </div>
      <div className="hero-copy">
        <Handle handle={settings.handle} />
        <p className="hero-lead">{settings.lead}</p>
        <p className="hero-sub">{settings.sub}</p>
        <div className="hero-actions">
          <Link className="button" href="/writeups">Read the write-ups</Link>
          <Prompt />
        </div>
        <ProfileLinks links={settings.links} className="hero-profiles" />
      </div>
    </HeroMotion>
  );
}

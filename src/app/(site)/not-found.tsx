import type { Metadata } from 'next';
import Link from 'next/link';
import { Figure } from '@/components/hero';
import { Prompt } from '@/components/prompt';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <section className="lost">
      <div className="lost-figure"><Figure /></div>
      <div className="lost-copy">
        <h1>Nothing lives at this address</h1>
        <p>The page was moved, renamed, or never existed. Search for it, or start again from the front page.</p>
        <div className="hero-actions">
          <Link className="button is-red" href="/">Front page</Link>
          <Prompt />
        </div>
      </div>
    </section>
  );
}

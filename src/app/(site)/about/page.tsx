import type { Metadata } from 'next';
import Link from 'next/link';
import { Figure } from '@/components/hero';
import { getSettings, listPublished } from '@/lib/data';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = { title: 'About', alternates: { canonical: '/about' } };

export default async function About() {
  const [settings, posts] = await Promise.all([getSettings(), listPublished()]);
  const { content } = await renderMarkdown(settings.about);
  return (
    <div className="page">
      <div className="about-top">
        <div>
          <h1>About</h1>
          <div className="prose about-text">{content}</div>
        </div>
        <div className="about-figure"><Figure custom={settings.hero} /></div>
      </div>
      {settings.focus.length ? (
        <section aria-labelledby="focus">
          <h2 id="focus" className="about-h2">What I look for</h2>
          <ul className="focus">
            {settings.focus.map((f) => {
              const seen = posts.filter((p) => p.tags.includes(f.tag));
              return (
                <li key={f.title}>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                  {seen.length ? (
                    <p className="focus-seen">
                      <span>Example: </span>
                      {seen.slice(0, 2).map((p, i) => (
                        <span key={p.slug}>{i ? ', ' : ''}<Link href={`/${p.repo}/${p.slug}`}>{p.title}</Link></span>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

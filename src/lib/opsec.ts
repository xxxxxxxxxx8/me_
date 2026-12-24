import type { Post } from './types.ts';
import { REPOS } from './repos.ts';

export type Leak = { word: string; field: string; line: number; excerpt: string };

const fold = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whole-word match, ignoring case and accents. A space in a term also matches
 * `-`, `_`, `.` or nothing ("live nation" finds "live-nation" and "livenation").
 * End a term with * to match anything that starts with it.
 */
export function wordPattern(term: string): RegExp | null {
  const open = term.trim().endsWith('*');
  const core = fold(term.trim().replace(/\*+$/, ''));
  if (core.length < 2) return null;
  const body = core.split(/\s+/).map(escape).join('[\\s._-]*');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}${open ? '' : '(?![\\p{L}\\p{N}])'}`, 'u');
}

export function findLeaks(fields: Record<string, string>, words: string[]): Leak[] {
  const patterns = words.map((word) => ({ word, re: wordPattern(word) })).filter((p) => p.re);
  const leaks: Leak[] = [];
  for (const [field, text] of Object.entries(fields)) {
    text.split('\n').forEach((raw, i) => {
      const line = fold(raw);
      for (const { word, re } of patterns) {
        const at = line.search(re!);
        if (at >= 0) leaks.push({ word, field, line: i + 1, excerpt: raw.slice(Math.max(0, at - 24), at + word.length + 24).trim() });
      }
    });
  }
  return leaks;
}

type Draft = Pick<Post, 'repo' | 'slug' | 'title' | 'summary' | 'body' | 'tags' | 'facts' | 'clearance'>;

export const postFields = (p: Draft): Record<string, string> => ({
  Title: p.title,
  Address: p.slug.replaceAll('-', ' '),
  Summary: p.summary,
  Tags: p.tags.join('\n'),
  Details: p.facts.map((f) => `${f.label}: ${f.value}`).join('\n'),
  Text: p.body,
});

/** Everything that stands between a draft and the public site. */
export function publishBlockers(p: Draft, words: string[]) {
  const missing: string[] = [];
  if (!p.title.trim()) missing.push('Add a title.');
  if (!p.summary.trim()) missing.push('Add a one-sentence summary. It shows in lists and search.');
  if (p.body.trim().length < 80) missing.push('Write the text first.');
  if (!Object.hasOwn(REPOS[p.repo].clearance, p.clearance)) missing.push('Choose why this is safe to publish.');
  return { missing, leaks: findLeaks(postFields(p), words) };
}

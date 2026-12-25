import { slugify } from './site.ts';

/**
 * One section of a page: what the question-answering demo searches through. The part before the first heading has no
 * heading. about holds what the page says about itself, its tags and facts, because a section called "How to fix it"
 * rarely says what it fixes.
 */
export type Passage = { url: string; title: string; heading: string; about: string; text: string };

const LONGEST = 1600;

/** Markdown to plain text: pictures out, links and code kept as their text. */
export function plain(markdown: string): string {
  return markdown
    .replace(/^```[^\n]*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/^\s*\|?\s*-{3,}.*$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/**
 * Cuts a page at its second-level headings. Each part links to its heading, with the same anchor the page gives it.
 * A part with hardly any words, such as a live demo, is left out.
 */
export function toPassages(url: string, title: string, body: string, about: string[] = []): Passage[] {
  const parts: Passage[] = [], used = new Set<string>();
  // Every heading takes an anchor in the order of the page, like the page itself does.
  const anchor = (label: string) => {
    const base = slugify(plain(label)) || 'section';
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return `#${id}`;
  };
  let heading = '', link = '', lines: string[] = [];
  const flush = () => {
    const text = plain(lines.join('\n'));
    if (text.split(/\s+/).length >= 12) {
      parts.push({ url: url + link, title, heading: heading ? plain(heading) : '', about: about.join(' '), text: text.length > LONGEST ? `${text.slice(0, LONGEST).replace(/\s+\S*$/, '')} …` : text });
    }
    lines = [];
  };
  let fenced = false;
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) fenced = !fenced;
    const match = fenced ? null : /^(#{1,6})\s+(.+)$/.exec(line);
    if (!match) { lines.push(line); continue; }
    if (match[1]!.length <= 2) {
      flush();
      heading = match[2]!.trim();
      link = anchor(heading);
    } else {
      anchor(match[2]!);
      lines.push(match[2]!);
    }
  }
  flush();
  return parts;
}

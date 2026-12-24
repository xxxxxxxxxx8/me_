import type { Element, ElementContent, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { isDemo } from './demos.ts';
import { slugify } from './site.ts';
import { ownImage, safeHref } from './urls.ts';

/** Raw HTML in the source is dropped by remark-rehype, and the tree becomes React elements, never an HTML string. */
const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { clobberPrefix: 'note-' });

const el = (tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element => ({
  type: 'element', tagName, properties, children,
});
const text = (value: string): ElementContent => ({ type: 'text', value });
const isElement = (node: unknown, tag?: string): node is Element =>
  (node as Element)?.type === 'element' && (!tag || (node as Element).tagName === tag);

const LANG: Record<string, string> = { console: 'shellsession', sh: 'bash', shell: 'bash', js: 'javascript', ts: 'typescript', py: 'python', rb: 'ruby', cs: 'csharp', yml: 'yaml', dockerfile: 'docker', ps1: 'powershell', sol: 'solidity', makefile: 'make' };
const LABEL: Record<string, string> = { shellsession: 'Terminal', bash: 'Shell', http: 'HTTP', json: 'JSON', javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', ruby: 'Ruby', csharp: 'C#', c: 'C', sql: 'SQL', yaml: 'YAML', xml: 'XML', html: 'HTML', diff: 'Diff', docker: 'Dockerfile', php: 'PHP', java: 'Java', go: 'Go', asm: 'Assembly', powershell: 'PowerShell', solidity: 'Solidity', cpp: 'C++', make: 'Makefile', ini: 'Settings' };
const CALLOUTS: Record<string, string> = { NOTE: 'Note', TIP: 'Tip', WARNING: 'Careful', IMPORTANT: 'Important', CAUTION: 'Careful' };

export type TocEntry = { id: string; text: string };

export type Highlight = (code: string, lang: string) => Promise<ElementContent[]>;

/** `about` names the text. It is only heard, not seen: tables above the first heading are announced with it. */
export async function markdownTree(source: string, highlight: Highlight, about = ''): Promise<{ tree: Root; toc: TocEntry[] }> {
  const tree = (await processor.run(processor.parse(source))) as Root;
  const toc: TocEntry[] = [];
  const used = new Set<string>();
  const jobs: Promise<void>[] = [];

  // Safety first, in a pass of its own that never skips anything. The pass after it only changes the layout.
  visit(tree, 'element', (node, _, parent) => {
    if (node.tagName === 'a') {
      const href = safeHref(String(node.properties.href ?? ''));
      if (href) node.properties.href = href;
      else { node.tagName = 'span'; node.properties = {}; }
    }
    if (node.tagName === 'img' && !ownImage(String(node.properties.src ?? ''))) {
      // A picture on another site would tell that site who reads this page. Offer a link instead.
      const href = isElement(parent, 'a') ? undefined : safeHref(String(node.properties.src ?? ''));
      Object.assign(node, el(href ? 'a' : 'span', href ? { href } : {}, [text(String(node.properties.alt || 'Picture'))]));
    }
  });

  let section = about;
  const tables = new Map<string, number>();
  visit(tree, 'element', (node, index, parent) => {
    if (/^h[1-6]$/.test(node.tagName)) {
      if (node.tagName === 'h1') node.tagName = 'h2'; // the page already has its h1
      const label = toString(node);
      section = label;
      const base = slugify(label) || 'section';
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      node.properties.id = id;
      if (node.tagName === 'h2') toc.push({ id, text: label });
      return;
    }

    if (node.tagName === 'pre' && isElement(node.children[0], 'code') && parent && index !== undefined) {
      const code = node.children[0];
      const given = String((code.properties.className as string[] | undefined)?.[0] ?? '').replace('language-', '');
      const lang = LANG[given] ?? given;
      const meta = String((code.data as { meta?: string } | undefined)?.meta ?? '');
      const title = /title="([^"]*)"/.exec(meta)?.[1] ?? LABEL[lang] ?? 'Text';
      const value = toString(code).replace(/\n$/, '');
      if (given === 'demo' && isDemo(value.trim())) {
        parent.children[index] = el('live-demo', { name: value.trim() });
        return SKIP;
      }
      const inner = el('code', {}, [text(value)]);
      parent.children[index] = el('figure', { className: ['code'] }, [
        el('figcaption', {}, [el('span', {}, [text(title)]), el('copy-button', {})]),
        el('pre', { tabIndex: 0, ariaLabel: title }, [inner]),
      ]);
      jobs.push(highlight(value, lang).then((children) => { inner.children = children; }));
      return SKIP;
    }

    if (node.tagName === 'table' && parent && index !== undefined) {
      // It scrolls sideways on a phone, so the keyboard has to reach it, and it needs a name of its own.
      const count = (tables.get(section) ?? 0) + 1;
      tables.set(section, count);
      const name = `${section ? `Table: ${section}` : 'Table'}${count > 1 ? ` (${count})` : ''}`;
      parent.children[index] = el('div', { className: ['table'], tabIndex: 0, role: 'region', ariaLabel: name }, [node]);
      return index + 1; // the cells are still visited
    }

    if (node.tagName === 'blockquote') {
      const first = node.children.find((c) => isElement(c, 'p')) as Element | undefined;
      const lead = first?.children[0];
      const match = lead?.type === 'text' ? /^\[!(\w+)\]\s*/.exec(lead.value) : null;
      const label = match && CALLOUTS[match[1]!.toUpperCase()];
      if (label && lead?.type === 'text') {
        lead.value = lead.value.slice(match[0].length);
        node.tagName = 'aside';
        node.properties.className = ['callout'];
        node.children.unshift(el('p', { className: ['callout-label'] }, [text(label)]));
      }
      return;
    }

    // Pictures become figures, and a figure may not sit inside a paragraph: split the text around them.
    if (node.tagName === 'p' && parent && index !== undefined && node.children.some((c) => isElement(c, 'img'))) {
      const parts: ElementContent[] = [];
      let run: ElementContent[] = [];
      const flush = () => {
        if (run.some((c) => c.type !== 'text' || c.value.trim())) parts.push(el('p', {}, run));
        run = [];
      };
      for (const child of node.children) {
        if (isElement(child, 'img')) { flush(); parts.push(picture(child)); }
        else run.push(child);
      }
      flush();
      parent.children.splice(index, 1, ...parts);
      return [SKIP, index + parts.length];
    }

    // Short code in a sentence is one word: `; sleep 5` should never start on one line and end on the next.
    if (node.tagName === 'code' && toString(node).length <= 22) node.properties.className = ['short'];

    // A picture in a table cell or a heading stays inline.
    if (node.tagName === 'img') Object.assign(node, sized(node));
  });
  await Promise.all(jobs);

  return { tree, toc };
}

/** The picture itself, with its size from the address, so the page does not jump while it loads. */
function sized(img: Element): Element {
  const { src, width, height } = ownImage(String(img.properties.src))!;
  return el('img', { src, alt: String(img.properties.alt ?? ''), width, height, loading: 'lazy', decoding: 'async' });
}

function picture(img: Element): Element {
  const inner = sized(img);
  const caption = String(img.properties.title ?? '');
  return el('figure', { className: ['shot'] }, [
    el('a', { href: inner.properties.src, ariaLabel: `Open full size: ${inner.properties.alt || caption || 'picture'}` }, [inner]),
    ...(caption ? [el('figcaption', {}, [text(caption)])] : []),
  ]);
}

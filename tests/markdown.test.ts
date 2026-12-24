import assert from 'node:assert/strict';
import test from 'node:test';
import type { Element } from 'hast';
import { visit } from 'unist-util-visit';
import { markdownTree } from '../src/lib/markdown-tree.ts';

const plain = async (code: string) => [{ type: 'text' as const, value: code }];
async function elements(source: string) {
  const found: Element[] = [];
  visit((await markdownTree(source, plain)).tree, 'element', (n) => { found.push(n); });
  return found;
}
const bad = '[x](javascript:alert(1))';

test('unsafe links are cleaned wherever they hide', async () => {
  const places = {
    paragraph: bad, 'next to a picture': `${bad} ![a](/media/a) ${bad}`, table: `| a |\n| --- |\n| ${bad} |`, list: `- one\n  - ${bad}`,
    quote: `> ${bad}`, callout: `> [!NOTE]\n> ${bad}`, heading: `## ${bad}`, footnote: `x[^1]\n\n[^1]: ${bad}`, autolink: '<javascript:alert(1)>',
    reference: '[x][r]\n\n[r]: javascript:alert(1)', 'mixed case': '[x](JaVaScRiPt:alert(1))', data: '[x](data:text/html,hi)', entity: '[x](javascript&#58;alert(1))',
    'around a picture': '[![a](/media/a)](javascript:alert(1))',
  };
  for (const [place, source] of Object.entries(places)) {
    for (const n of await elements(source)) assert.doesNotMatch(String(n.properties.href ?? ''), /script:|data:/i, place);
  }
});

test('raw HTML is dropped', async () => {
  const tags = (await elements('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\nhi <iframe src=x></iframe> <b onclick=x>there</b>')).map((n) => n.tagName);
  assert.deepEqual([...new Set(tags)], ['p']);
});

test('pictures from other sites are never embedded', async () => {
  for (const source of ['![a](https://evil.example/x.png)', '| a |\n| --- |\n| ![a](https://evil.example/x.png) |', '- ![a](//evil.example/x.png)', '[![a](https://evil.example/x.png)](https://ok.example)']) {
    const found = await elements(source);
    assert.equal(found.filter((n) => n.tagName === 'img').length, 0, source);
    for (const link of found.filter((n) => n.tagName === 'a')) assert.ok(!link.children.some((c) => c.type === 'element' && c.tagName === 'a'), 'no link inside a link');
  }
});

test('own pictures keep their size in a table cell', async () => {
  const [img] = (await elements('| a |\n| --- |\n| ![a](/media/a#10x20) |')).filter((n) => n.tagName === 'img');
  assert.deepEqual([img!.properties.src, img!.properties.width, img!.properties.height], ['/media/a', 10, 20]);
});

test('pictures become figures, never inside a paragraph', async () => {
  const { tree } = await markdownTree('Before ![one](/media/a#10x20 "One")\n![two](/media/b) after', plain);
  assert.deepEqual(tree.children.filter((c) => c.type === 'element').map((c) => (c as Element).tagName), ['p', 'figure', 'figure', 'p']);
  const images: Element[] = [];
  visit(tree, 'element', (n) => { if (n.tagName === 'img') images.push(n); });
  assert.deepEqual(images.map((i) => [i.properties.src, i.properties.width]), [['/media/a', 10], ['/media/b', undefined]]);
});

test('heading ids are unique, and the contents list follows them', async () => {
  const { toc } = await markdownTree('## Proof\n\n## Proof\n\n### Deeper\n\n# Top', plain);
  assert.deepEqual(toc, [{ id: 'proof', text: 'Proof' }, { id: 'proof-2', text: 'Proof' }, { id: 'top', text: 'Top' }]);
});

test('every table has its own name and keeps its alignment', async () => {
  const table = '| a | b |\n| --- | ---: |\n| 1 | 2 |\n';
  const found = await elements(`${table}\n## Results\n\n${table}\n${table}`);
  assert.deepEqual(found.filter((n) => n.properties.role === 'region').map((n) => n.properties.ariaLabel), ['Table', 'Table: Results', 'Table: Results (2)']);
  assert.ok(found.some((n) => n.tagName === 'td' && n.properties.align === 'right'));
  assert.ok(!found.some((n) => n.properties.style));
});

test('a table above the first heading takes the name of the text', async () => {
  const { tree } = await markdownTree('| a |\n| --- |\n| 1 |', plain, 'Unix shell');
  assert.equal((tree.children[0] as Element).properties.ariaLabel, 'Table: Unix shell');
});

test('short code stays in one piece, long code and code blocks may break', async () => {
  const codes = async (source: string) => (await elements(source)).filter((n) => n.tagName === 'code').map((n) => String(n.properties.className ?? ''));
  assert.deepEqual(await codes('Try `; sleep 5` and `tar: 2026-11x: Cannot stat: No such file or directory`.'), ['short', '']);
  assert.deepEqual(await codes('| a |\n| --- |\n| `2026-11` |'), ['short']);
  assert.deepEqual(await codes('```\nls\n```'), ['']);
});

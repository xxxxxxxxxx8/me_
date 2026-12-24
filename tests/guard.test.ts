import assert from 'node:assert/strict';
import test from 'node:test';
import { findLeaks, publishBlockers, wordPattern } from '../src/lib/opsec.ts';
import { slugify } from '../src/lib/site.ts';
import { firstImage, isFile, ownImage, safeHref } from '../src/lib/urls.ts';

const hit = (term: string, text: string) => findLeaks({ Text: text }, [term]).length > 0;

test('hidden words: whole words, any case, any accent', () => {
  assert.ok(hit('jane doe', 'written by Jane Doe'));
  assert.ok(hit('jane doe', 'login jane_doe or jane-doe or JaneDoe'));
  assert.ok(hit('zoé', 'ZOE was here'));
  assert.ok(hit('doe*', 'see doesmith42'));
  assert.ok(hit('acme.test', 'https://api.acme.test/v1'));
  assert.ok(!hit('ann', 'the channel and the manner'));
  assert.ok(!hit('admin', 'administrator'));
  assert.ok(!hit('acme.test', 'acmeXtest'), 'a dot is a dot, not a wildcard');
});

test('hidden words: reports the field and the line', () => {
  const [leak] = findLeaks({ Title: 'fine', Text: 'one\ntwo acme three' }, ['acme']);
  assert.deepEqual([leak!.field, leak!.line, leak!.word], ['Text', 2, 'acme']);
});

test('hidden words: useless entries are ignored instead of matching everything', () => {
  for (const term of ['', ' ', '*', 'a', 'a*']) assert.equal(wordPattern(term), null, JSON.stringify(term));
});

test('publishing needs a title, a summary, a text and a reason', () => {
  const post = { repo: 'htb', slug: 'x', title: 'X', summary: 'Y', body: 'z'.repeat(100), tags: [], facts: [], clearance: 'retired' } as const;
  const draft = { ...post, tags: [], facts: [] };
  assert.deepEqual(publishBlockers(draft, []), { missing: [], leaks: [] });
  assert.equal(publishBlockers({ ...draft, clearance: '' }, []).missing.length, 1);
  assert.equal(publishBlockers({ ...draft, clearance: 'ended' }, []).missing.length, 1, 'a reason from another shelf does not count');
  assert.equal(publishBlockers({ ...draft, clearance: 'constructor' }, []).missing.length, 1);
  assert.equal(publishBlockers({ ...draft, title: ' ', summary: '', body: '' }, []).missing.length, 3);
});

test('links: only web, mail and this site', () => {
  for (const bad of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', '//evil.example', '/\\evil.example', 'file:///etc/passwd', '']) {
    assert.equal(safeHref(bad), undefined, bad);
  }
  for (const good of ['https://example.com/a?b=1', 'mailto:a@b.co', '/ctf/x', '#top']) assert.ok(safeHref(good), good);
});

test('pictures: only from this site', () => {
  assert.deepEqual(ownImage('/media/abc-1#10x20'), { src: '/media/abc-1', width: 10, height: 20 });
  assert.deepEqual(ownImage('/shots/projects/a.webp'), { src: '/shots/projects/a.webp' });
  for (const bad of ['https://evil.example/x.png', '/media/../api/index', '/shots/../admin', '/shotsx/a.webp', '//evil.example/media/x', '/api/hit', 'data:image/png;base64,x']) {
    assert.equal(ownImage(bad), undefined, bad);
  }
});

test('lists show the first picture that is ours', () => {
  assert.equal(firstImage('text ![a [b](/x)\n\n![one](/shots/one.webp#10x20 "One")\n![two](/media/two)'), '/shots/one.webp');
  assert.equal(firstImage('![far](https://evil.example/x.png) ![near](/media/a)'), '/media/a');
  assert.equal(firstImage('![far](https://evil.example/x.png)'), '');
  assert.equal(firstImage('[a link](/shots/one.webp)'), '');
});

test('files are told apart from pages', () => {
  for (const file of ['/media/a', '/art/b.webp', '/shots/projects/c.webp']) assert.ok(isFile(file), file);
  for (const page of ['/ctf/shots', '/shots', '/projects#media', 'https://x.example/media/a']) assert.ok(!isFile(page), page);
});

test('addresses are clean', () => {
  assert.equal(slugify('  Héllo, Wörld! 2  '), 'hello-world-2');
  assert.equal(slugify('../../etc/passwd'), 'etc-passwd');
  assert.equal(slugify('日本'), '');
});

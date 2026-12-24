'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { checkWords, deletePost, previewAction, savePost, type Blocked, type PostDraft } from '@/app/admin/actions';
import type { Leak } from '@/lib/opsec';
import { FACT_LABELS, REPO_KEYS, REPOS, TEMPLATES, type Repo } from '@/lib/repos';
import { slugify } from '@/lib/site';
import type { Post, Status } from '@/lib/types';
import { ConfirmButton } from './confirm-button';
import { LeakList } from './leak-list';
import { pictures, uploadImage } from './upload';

type Fields = { repo: Repo; slug: string; title: string; summary: string; body: string; tags: string; facts: string; clearance: string; notes: string; publishedOn: string };

/** New drafts get a throwaway address until there is a title to make one from. */
const isThrowaway = (slug: string) => /^draft-[a-z0-9]{6,}$/.test(slug);

function toFields(p: Post): Fields {
  const hints = p.rev === 1 && !p.body ? FACT_LABELS[p.repo].map((l) => `${l}: `).join('\n') : '';
  return {
    repo: p.repo, slug: p.slug, title: p.title, summary: p.summary, body: p.body, tags: p.tags.join(', '),
    facts: p.facts.map((f) => `${f.label}: ${f.value}`).join('\n') || hints, clearance: p.clearance, notes: p.notes, publishedOn: p.publishedOn ?? '',
  };
}

function toDraft(f: Fields, id: string, rev: number): PostDraft {
  const facts = f.facts.split('\n').flatMap((row) => {
    const at = row.indexOf(':');
    const label = row.slice(0, at).trim(), value = row.slice(at + 1).trim();
    return at > 0 && label && value ? [{ label, value }] : []; // half-filled lines are simply left out
  });
  const tags = f.tags.split(',').map((t) => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean);
  return { id, rev, repo: f.repo, slug: f.slug, title: f.title, summary: f.summary, body: f.body, tags, facts, clearance: f.clearance, notes: f.notes, publishedOn: f.publishedOn || null };
}

/**
 * `firstPreview` is rendered by the page. That shows it at once, and it puts the client parts of
 * rendered Markdown (the copy button) into the page's bundle, which previewAction relies on.
 */
export function PostEditor({ post, firstPreview }: { post: Post; firstPreview: ReactNode }) {
  const [fields, setFields] = useState(() => toFields(post));
  const [saved, setSaved] = useState(fields);
  const [meta, setMeta] = useState<{ rev: number; status: Status }>({ rev: post.rev, status: post.status });
  const [slugTouched, setSlugTouched] = useState(!isThrowaway(post.slug));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const [override, setOverride] = useState(false);
  const [leaks, setLeaks] = useState<Leak[]>([]);
  const [preview, setPreview] = useState<ReactNode>(firstPreview);
  const [pane, setPane] = useState<'write' | 'preview'>('write');
  const [uploading, setUploading] = useState(0);
  const [busy, start] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const round = useRef(0);

  const dirty = (Object.keys(fields) as (keyof Fields)[]).some((k) => fields[k] !== saved[k]);
  const live = meta.status === 'published';
  const slug = slugTouched ? fields.slug : slugify(fields.title) || fields.slug;
  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => setFields((f) => ({ ...f, [key]: value }));

  /* Preview and word check follow the typing, half a second behind. The newest answer wins. */
  const { id } = post;
  const { repo, body, title, summary, tags, facts } = fields;
  useEffect(() => {
    const mine = ++round.current;
    const timer = setTimeout(async () => {
      try {
        const [content, found] = await Promise.all([
          previewAction(body),
          checkWords(toDraft({ repo, body, title, summary, tags, facts, slug, clearance: '', notes: '', publishedOn: '' }, id, 0)),
        ]);
        if (mine === round.current) { setPreview(content); setLeaks(found); }
      } catch { /* the next keystroke tries again */ }
    }, 500);
    return () => clearTimeout(timer);
  }, [id, repo, body, title, summary, tags, facts, slug]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = useCallback((intent: 'save' | 'publish' | 'unpublish') => {
    setNotice(null);
    start(async () => {
      const sent = { ...fields, slug };
      const result = await savePost(toDraft(sent, id, meta.rev), intent, override).catch(() => null);
      if (!result) return setNotice({ ok: false, text: 'Nothing was saved: the server did not answer. Your text is still here, so try again.' });
      if (!result.ok) {
        setBlocked(result.blocked ?? null);
        if (result.error) setNotice({ ok: false, text: result.error });
        return;
      }
      const now = { ...sent, slug: result.slug, publishedOn: result.publishedOn ?? '' };
      setFields((f) => ({ ...f, slug: now.slug, publishedOn: now.publishedOn }));
      setSaved(now);
      setSlugTouched(!isThrowaway(result.slug));
      setMeta({ rev: result.rev, status: result.status });
      setBlocked(null);
      setOverride(false);
      setNotice({ ok: true, text: { save: result.status === 'published' ? 'Saved. The live page is up to date.' : 'Draft saved.', publish: 'Published.', unpublish: 'Unpublished. It is a draft again.' }[intent] });
    });
  }, [id, fields, slug, meta, override]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!busy) save('save'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, save]);

  /** Puts a block at the caret with an empty line on both sides, and leaves the caret behind it. */
  const insert = (text: string) => {
    const el = area.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart), after = el.value.slice(el.selectionEnd);
    const lead = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    el.setRangeText(`${lead}${text}${after.startsWith('\n') ? '\n' : '\n\n'}`, el.selectionStart, el.selectionEnd, 'end');
    set('body', el.value);
  };
  const upload = async (files: File[]) => {
    for (const file of files) {
      setUploading((n) => n + 1);
      try {
        const image = await uploadImage(file);
        insert(`![Describe what the picture shows](${image.url} "Caption")`);
        setNotice({ ok: true, text: 'Picture added. Replace the description and the caption in the text.' });
      } catch (error) {
        setNotice({ ok: false, text: (error as Error).message });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const reasons = REPOS[fields.repo].clearance as Record<string, string>;
  return (
    <div className="editor">
      <header className="editor-bar">
        <div>
          <h1>{fields.title || 'Untitled draft'}</h1>
          <p>
            <span className={`state${live ? ' is-live' : ''}`}>{live ? 'Published' : 'Draft'}</span>
            {dirty ? ' with unsaved changes' : null}
            {live ? <> at <Link href={`/${saved.repo}/${saved.slug}`} target="_blank">/{saved.repo}/{saved.slug}</Link></> : null}
          </p>
        </div>
        <div className="btns">
          <button type="button" className={`btn${live ? ' is-main' : ''}`} disabled={busy || !dirty} onClick={() => save('save')}>{live ? 'Save changes' : 'Save draft'}</button>
          {live
            ? <button type="button" className="btn is-quiet" disabled={busy} onClick={() => save('unpublish')}>Unpublish</button>
            : <button type="button" className="btn is-main" disabled={busy} onClick={() => save('publish')}>Publish</button>}
        </div>
      </header>

      <div aria-live="polite">{notice ? <p className={`note${notice.ok ? ' is-ok' : ' is-bad'}`}>{notice.text}</p> : null}</div>
      {blocked ? (
        <div className="note is-bad" role="alert">
          <b>Not {live ? 'saved' : 'published'} yet</b>
          {blocked.missing.length ? <ul>{blocked.missing.map((m) => <li key={m}>{m}</li>)}</ul> : null}
          {blocked.leaks.length ? (
            <>
              <p>These words are on your hidden list:</p>
              <LeakList leaks={blocked.leaks} />
              <label className="tick"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} /> I looked at each one, and they are safe to publish</label>
            </>
          ) : null}
        </div>
      ) : leaks.length ? (
        <div className="note is-warn"><b>Hidden words in this text</b><LeakList leaks={leaks} /></div>
      ) : null}

      <div className="tabs" role="group" aria-label="View">
        <button type="button" aria-pressed={pane === 'write'} onClick={() => setPane('write')}>Write</button>
        <button type="button" aria-pressed={pane === 'preview'} onClick={() => setPane('preview')}>Preview</button>
      </div>

      <div className={`editor-panes show-${pane}`}>
        <div className="editor-form">
          <div className="field-row">
            <label className="field"><span>Shelf</span>
              <select value={fields.repo} onChange={(e) => setFields((f) => ({ ...f, repo: e.target.value as Repo, clearance: '' }))}>
                {REPO_KEYS.map((r) => <option key={r} value={r}>{REPOS[r].name}</option>)}
              </select>
            </label>
            <label className="field is-wide"><span>Title</span>
              <input value={fields.title} maxLength={160} onChange={(e) => set('title', e.target.value)} />
            </label>
          </div>
          <label className="field"><span>Address <small>/{fields.repo}/{slug || 'made-from-the-title'}{live ? '. Changing it breaks links to the old one.' : ''}</small></span>
            <input value={slug} maxLength={80} spellCheck={false} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-')); }} />
          </label>
          <label className="field"><span>Summary <small>One or two sentences, for lists and search</small></span>
            <textarea rows={2} value={fields.summary} maxLength={400} onChange={(e) => set('summary', e.target.value)} />
          </label>
          <label className="field"><span>Tags <small>Separated by commas</small></span>
            <input value={fields.tags} spellCheck={false} onChange={(e) => set('tags', e.target.value)} />
          </label>
          <label className="field"><span>Details <small>One per line, as &ldquo;Name: value&rdquo;. Lines without a value are left out.</small></span>
            <textarea rows={5} className="mono" value={fields.facts} onChange={(e) => set('facts', e.target.value)} />
          </label>
          <div className="field">
            <div className="field-head">
              <label htmlFor="body">Text <small>Markdown. Paste or drop screenshots right here.</small></label>
              <div className="btns">
                {fields.body.trim() ? null : <button type="button" className="btn is-quiet is-small" onClick={() => set('body', TEMPLATES[fields.repo])}>Start from headings</button>}
                <button type="button" className="btn is-quiet is-small" disabled={uploading > 0} onClick={() => picker.current?.click()}>{uploading ? 'Uploading' : 'Add picture'}</button>
                <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" multiple hidden onChange={(e) => { void upload(pictures(e.target.files)); e.target.value = ''; }} />
              </div>
            </div>
            <textarea
              id="body" ref={area} className="mono body" rows={28} value={fields.body} onChange={(e) => set('body', e.target.value)}
              onPaste={(e) => { const files = pictures(e.clipboardData.files); if (files.length) { e.preventDefault(); void upload(files); } }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { const files = pictures(e.dataTransfer.files); if (files.length) { e.preventDefault(); void upload(files); } }}
            />
          </div>

          <fieldset className="panel">
            <legend>Before it goes public</legend>
            <label className="field"><span>Why is this safe to publish?</span>
              <select value={fields.clearance} onChange={(e) => set('clearance', e.target.value)}>
                <option value="">Not decided yet</option>
                {Object.entries(reasons).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>
            <label className="field"><span>Publish date <small>Left empty, it becomes the day you publish</small></span>
              <input type="date" value={fields.publishedOn} onChange={(e) => set('publishedOn', e.target.value)} />
            </label>
            {fields.body.includes('/media/') ? <p className="hint">Hidden words are only found in text. Look at each screenshot yourself for names, tokens and addresses.</p> : null}
          </fieldset>
          <label className="field"><span>Private notes <small>Only you see these</small></span>
            <textarea rows={4} value={fields.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
          <ConfirmButton
            label="Delete write-up" title="Delete this write-up?" confirm="Delete it" action={() => deletePost(id)}
            text="The text, the details and your private notes are removed for good. Pictures stay under Images."
          />
        </div>
        <section className="editor-preview" aria-label="Preview">
          <div className="prose">{fields.body.trim() ? preview : <p>The preview shows up here while you type.</p>}</div>
        </section>
      </div>
    </div>
  );
}

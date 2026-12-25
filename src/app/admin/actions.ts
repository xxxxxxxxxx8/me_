'use server';
import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { z } from 'zod';
import { requireAdmin, signIn, signOut, type SignInResult } from '@/lib/auth';
import { newToken } from '@/lib/crypto';
import { adminPost, adminProject, CONTENT_TAG, hiddenWords } from '@/lib/data';
import { dbMode, getDb } from '@/lib/db';
import { renderMarkdown } from '@/lib/markdown';
import { findLeaks, postFields, publishBlockers, type Leak } from '@/lib/opsec';
import { GROUP_KEYS, REPO_KEYS } from '@/lib/repos';
import { slugify } from '@/lib/site';
import type { Status } from '@/lib/types';
import { safeHref } from '@/lib/urls';

/* Actions are public endpoints; the pages in front of them are not a gate. Apart from signing in and out, every one starts with requireAdmin(). */

export async function signInAction(_: SignInResult, form: FormData): Promise<SignInResult> {
  if (dbMode === 'readonly') return { error: 'Connect a database first.' };
  const result = await signIn(String(form.get('password') ?? '').slice(0, 500), String(form.get('code') ?? '').slice(0, 12));
  if (result) return result;
  redirect('/admin');
}

export async function signOutAction() {
  await signOut();
  redirect('/admin/login?bye=1');
}

export async function previewAction(source: string): Promise<ReactNode> {
  await requireAdmin();
  return (await renderMarkdown(z.string().max(200_000).parse(source))).content;
}

/* ---------- write-ups ---------- */

const line = (max: number, name: string) => z.string().trim().max(max, `${name} is too long. Keep it under ${max} characters.`);

const PostInput = z.object({
  id: z.uuid(),
  rev: z.number().int(),
  repo: z.enum(REPO_KEYS as [string, ...string[]]).transform((r) => r as (typeof REPO_KEYS)[number]),
  slug: line(80, 'The address'),
  title: line(160, 'The title'),
  summary: line(400, 'The summary'),
  body: z.string().max(200_000, 'The text is too long for one write-up.'),
  tags: z.array(z.string().regex(/^[a-z0-9][a-z0-9.+-]{0,30}$/, 'Tags use small letters, numbers and hyphens.')).max(12, 'Use at most 12 tags.'),
  facts: z.array(z.object({ label: line(40, 'A detail name').min(1), value: line(300, 'A detail').min(1) })).max(16, 'Use at most 16 details.'),
  clearance: z.string().max(40),
  notes: z.string().max(20_000, 'The private notes are too long.'),
  publishedOn: z.iso.date('Use a real date.').nullable(),
});
export type PostDraft = z.input<typeof PostInput>;
export type Blocked = { missing: string[]; leaks: Leak[] };
export type SaveResult =
  | { ok: true; id: string; rev: number; slug: string; status: Status; publishedOn: string | null; leaks: Leak[] }
  | { ok: false; error: string; blocked?: undefined }
  | { ok: false; error?: undefined; blocked: Blocked };

const isDuplicate = (e: unknown) => (e as { code?: string })?.code === '23505';

/** Makes the draft first and opens it, so the editor always works on something that exists. */
export async function newPost(form: FormData) {
  await requireAdmin();
  const repo = z.enum(REPO_KEYS as [string, ...string[]]).parse(form.get('repo'));
  const db = await getDb();
  // An untouched draft on this shelf is used again, so empty ones do not pile up.
  const [idle] = await db.q<{ id: string }>(`select id::text from posts where repo = $1 and rev = 1 and title = '' and body = '' limit 1`, [repo]);
  const [row] = idle ? [idle] : await db.q<{ id: string }>(`insert into posts (repo, slug, title) values ($1, $2, '') returning id::text`, [repo, `draft-${newToken().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)}`]);
  redirect(`/admin/posts/${row!.id}`);
}

export async function savePost(input: PostDraft, intent: 'save' | 'publish' | 'unpublish', override = false): Promise<SaveResult> {
  await requireAdmin();
  const parsed = PostInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const p = parsed.data;
  const current = await adminPost(p.id);
  if (!current) return { ok: false, error: 'This write-up was deleted in another tab. Copy your text before you leave.' };
  p.slug = slugify(p.slug) || slugify(p.title) || current.slug;
  const status: Status = intent === 'publish' ? 'published' : intent === 'unpublish' ? 'draft' : current.status;

  const blocked = publishBlockers(p, await hiddenWords());
  // Saving a published write-up changes the live page, so it passes the same checks as publishing.
  if (status === 'published' && (blocked.missing.length || (blocked.leaks.length && !override))) return { ok: false, blocked };

  try {
    const [row] = await (await getDb()).q<{ id: string; rev: number; slug: string; status: Status; publishedOn: string | null }>(
      `update posts set repo = $1, slug = $2, title = $3, summary = $4, body = $5, tags = $6, facts = $7::jsonb, clearance = $8,
         notes = $9, status = $10, published_on = $11::date, rev = rev + 1, updated_at = now()
       where id = $12::uuid and rev = $13
       returning id::text, rev, slug, status, to_char(published_on, 'YYYY-MM-DD') as "publishedOn"`,
      [
        p.repo, p.slug, p.title, p.summary, p.body, [...new Set(p.tags)], JSON.stringify(p.facts), p.clearance, p.notes, status,
        p.publishedOn ?? (status === 'published' ? new Date().toISOString().slice(0, 10) : null), p.id, p.rev,
      ],
    );
    if (!row) return { ok: false, error: 'This write-up was saved in another tab since you opened it. Copy your text, reload the page, and paste it in.' };
    updateTag(CONTENT_TAG);
    return { ok: true, ...row, leaks: blocked.leaks };
  } catch (error) {
    if (isDuplicate(error)) return { ok: false, error: `Another write-up already uses /${p.repo}/${p.slug}. Change the address.` };
    throw error;
  }
}

export async function deletePost(id: string) {
  await requireAdmin();
  await (await getDb()).q('delete from posts where id = $1::uuid', [z.uuid().parse(id)]);
  updateTag(CONTENT_TAG);
  redirect('/admin/posts');
}

/* ---------- projects ---------- */

const ProjectInput = z.object({
  id: z.uuid().nullable(),
  slug: line(80, 'The address'),
  name: line(80, 'The name').min(1, 'Add a name.'),
  group: z.enum(GROUP_KEYS as [string, ...string[]]).transform((g) => g as (typeof GROUP_KEYS)[number]),
  summary: line(300, 'The summary'),
  body: z.string().max(50_000, 'The text is too long.'),
  stack: z.array(line(40, 'A stack entry').min(1)).max(12, 'Use at most 12 stack entries.'),
  url: line(500, 'The link').refine((u) => !u || safeHref(u) !== undefined, 'The link must start with https:// or /'),
  sort: z.number().int().min(0).max(999),
  status: z.enum(['draft', 'published']),
});
export type ProjectDraft = z.input<typeof ProjectInput>;
export type SimpleResult = { ok: true; id?: string } | { ok: false; error?: string; leaks?: Leak[] };

export async function saveProject(input: ProjectDraft, override = false): Promise<SimpleResult> {
  await requireAdmin();
  const parsed = ProjectInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const p = parsed.data;
  p.slug = slugify(p.slug) || slugify(p.name);
  if (!p.slug) return { ok: false, error: 'Add an address with letters or numbers.' };
  if (p.status === 'published') {
    if (!p.summary) return { ok: false, error: 'Add a one-sentence summary before you publish.' };
    const leaks = findLeaks({ Name: p.name, Address: p.slug, Summary: p.summary, Text: p.body, Stack: p.stack.join('\n'), Link: p.url }, await hiddenWords());
    if (leaks.length && !override) return { ok: false, leaks };
  }
  const db = await getDb();
  const values = [p.name, p.summary, p.body, p.stack, p.url, p.sort, p.status, p.slug, p.group];
  if (p.id && !(await adminProject(p.id))) return { ok: false, error: 'This project was deleted in another tab.' };
  try {
    const [row] = p.id
      ? await db.q<{ id: string }>(
          `update projects set name = $1, summary = $2, body = $3, stack = $4, url = $5, sort = $6, status = $7, slug = $8, topic = $9, rev = rev + 1, updated_at = now()
           where id = $10::uuid returning id::text`,
          [...values, p.id],
        )
      : await db.q<{ id: string }>(
          `insert into projects (name, summary, body, stack, url, sort, status, slug, topic, rev) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 2) returning id::text`, values,
        );
    updateTag(CONTENT_TAG);
    return { ok: true, id: row!.id };
  } catch (error) {
    if (isDuplicate(error)) return { ok: false, error: `Another project already uses /projects/${p.slug}. Change the address.` };
    throw error;
  }
}

export async function deleteProject(id: string) {
  await requireAdmin();
  await (await getDb()).q('delete from projects where id = $1::uuid', [z.uuid().parse(id)]);
  updateTag(CONTENT_TAG);
  redirect('/admin/projects');
}

/* ---------- images and messages ---------- */

export async function deleteImage(id: string) {
  await requireAdmin();
  await (await getDb()).q('delete from media where id = $1::uuid', [z.uuid().parse(id)]);
  updateTag(CONTENT_TAG);
  redirect('/admin/images');
}

export async function messageAction(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get('id'));
  const db = await getDb();
  switch (form.get('do')) {
    case 'read': await db.q('update messages set read_at = now() where id = $1::uuid', [id]); break;
    case 'unread': await db.q('update messages set read_at = null where id = $1::uuid', [id]); break;
    case 'delete': await db.q('delete from messages where id = $1::uuid', [id]); break;
  }
  redirect('/admin/messages');
}

/* ---------- settings ---------- */

const short = (name: string) => line(200, name);
const link = (name: string) => line(500, name).refine((u) => safeHref(u) !== undefined, `${name} must start with https://, mailto: or /`);
const SettingsInput = z.object({
  handle: line(24, 'The handle').min(1, 'Add a handle.'),
  lead: short('The lead line').min(1, 'Add a lead line.'),
  sub: line(400, 'The second line'),
  about: z.string().max(10_000, 'The about text is too long.'),
  method: z.array(z.object({ title: short('A step title').min(1, 'Every step needs a title.'), text: line(400, 'A step'), example: short('A step example') })).max(8),
  focus: z.array(z.object({ title: short('A focus title').min(1, 'Every focus needs a title.'), text: line(400, 'A focus'), tag: line(40, 'A tag') })).max(12),
  team: z.object({
    name: line(40, 'The team name'),
    text: line(300, 'The team line'),
    url: z.union([z.literal(''), link('The team link')]),
    results: z.array(z.object({ event: short('An event').min(1, 'Every result needs an event.'), place: line(10, 'A place').min(1, 'Every result needs a place.'), teams: line(10, 'A number of teams') })).max(60),
  }),
  links: z.array(z.object({ label: short('A link name').min(1, 'Every link needs a name.'), url: link('Every link') })).max(12),
  honors: z.array(z.object({
    mark: line(8, 'A place').min(1, 'Every achievement needs a place, like 1st.'), title: short('An achievement').min(1, 'Every achievement needs a title.'),
    text: short('An achievement line'), url: z.union([z.literal(''), link('An achievement link')]),
  })).max(12),
  arsenal: z.array(z.object({ group: line(40, 'A group name').min(1, 'Every tool group needs a name.'), items: z.array(line(60, 'A tool name').min(1)).max(60) })).max(20),
  hero: z.union([z.literal(''), z.uuid()]),
});
export type SettingsDraft = z.input<typeof SettingsInput>;

export async function saveSettings(input: SettingsDraft, override = false): Promise<SimpleResult> {
  await requireAdmin();
  const parsed = SettingsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const s = parsed.data;
  // These texts go live at once, so they get the same check as a write-up.
  const leaks = findLeaks(
    {
      Handle: s.handle, 'Lead line': s.lead, 'Second line': s.sub, About: s.about,
      'How I find a bug': s.method.map((m) => `${m.title} ${m.text} ${m.example}`).join('\n'),
      'What I look for': s.focus.map((f) => `${f.title} ${f.text} ${f.tag}`).join('\n'),
      'CTF team': [`${s.team.name} ${s.team.url}`, s.team.text, ...s.team.results.map((r) => r.event)].join('\n'),
      Links: s.links.map((l) => `${l.label} ${l.url}`).join('\n'),
      Achievements: s.honors.map((h) => `${h.mark} ${h.title} ${h.text} ${h.url}`).join('\n'),
      Arsenal: s.arsenal.map((a) => `${a.group} ${a.items.join(' ')}`).join('\n'),
    },
    await hiddenWords(),
  );
  if (leaks.length && !override) return { ok: false, leaks };
  await (await getDb()).q(
    `insert into settings (key, value) values ('site', $1::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [JSON.stringify(s)],
  );
  updateTag(CONTENT_TAG);
  return { ok: true };
}

export async function saveHiddenWords(text: string): Promise<SimpleResult> {
  await requireAdmin();
  const words = [...new Set(z.string().max(20_000).parse(text).split('\n').map((w) => w.trim()).filter(Boolean))];
  const tooShort = words.find((w) => w.replace(/\*+$/, '').trim().length < 2);
  if (tooShort) return { ok: false, error: `"${tooShort}" is too short. Use at least two characters.` };
  await (await getDb()).q(
    `insert into settings (key, value) values ('hidden-words', $1::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [JSON.stringify(words)],
  );
  return { ok: true };
}

/** Looks for hidden words while you type, without saving anything. */
export async function checkWords(input: Pick<PostDraft, 'title' | 'slug' | 'summary' | 'body' | 'tags' | 'facts'>): Promise<Leak[]> {
  await requireAdmin();
  const p = PostInput.pick({ title: true, slug: true, summary: true, body: true, tags: true, facts: true }).safeParse(input);
  return p.success ? findLeaks(postFields({ ...p.data, repo: 'ctf', clearance: '' }), await hiddenWords()) : [];
}

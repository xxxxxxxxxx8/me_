import 'server-only';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Post, Project, Settings } from './types.ts';

/** Starter content from ./content. Used to fill a new database, and as the read-only fallback. */
const ROOT = path.join(process.cwd(), 'content');

type PostHead = Omit<Post, 'id' | 'body' | 'updatedAt' | 'rev'>;

export function parsePost(file: string): Omit<Post, 'id' | 'updatedAt' | 'rev'> {
  const match = /^---json\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(file);
  if (!match) throw new Error('Post file needs a ---json header.');
  const head = JSON.parse(match[1]!) as Partial<PostHead>;
  if (!head.repo || !head.slug || !head.title) throw new Error('Post header needs repo, slug and title.');
  return {
    repo: head.repo,
    slug: head.slug,
    title: head.title,
    summary: head.summary ?? '',
    tags: head.tags ?? [],
    facts: head.facts ?? [],
    clearance: head.clearance ?? '',
    notes: head.notes ?? '',
    status: head.status ?? 'draft',
    publishedOn: head.publishedOn ?? null,
    body: match[2]!.trim() + '\n',
  };
}

export async function starterPosts(): Promise<Omit<Post, 'id' | 'updatedAt' | 'rev'>[]> {
  const dir = path.join(ROOT, 'posts');
  const names = (await readdir(dir)).filter((n) => n.endsWith('.md')).sort();
  return Promise.all(names.map(async (n) => parsePost(await readFile(path.join(dir, n), 'utf8'))));
}

export async function starterProjects(): Promise<Omit<Project, 'id'>[]> {
  return JSON.parse(await readFile(path.join(ROOT, 'projects.json'), 'utf8'));
}

export async function starterSettings(): Promise<Settings> {
  return JSON.parse(await readFile(path.join(ROOT, 'settings.json'), 'utf8'));
}

/** Words to keep out of published text. Lives only on the owner's machine (git-ignored). */
export async function localHiddenWords(): Promise<string[]> {
  try {
    const file = await readFile(path.join(process.cwd(), '.opsec-terms'), 'utf8');
    return file.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  } catch {
    return [];
  }
}

import 'server-only';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { GROUPS } from './repos.ts';
import type { Post, Project, Settings } from './types.ts';

/** Starter content from ./content. Used to fill a new database, and as the read-only fallback. */
const ROOT = path.join(process.cwd(), 'content');

export type StarterPost = Omit<Post, 'id' | 'updatedAt' | 'rev'>;
export type StarterProject = Omit<Project, 'id'>;

/** A file is a ---json header with the details, then the text. */
function parse<T>(file: string): { head: Partial<T>; body: string } {
  const match = /^---json\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(file);
  if (!match) throw new Error('The file needs a ---json header.');
  return { head: JSON.parse(match[1]!) as Partial<T>, body: match[2]!.trim() + '\n' };
}

export function parsePost(file: string): StarterPost {
  const { head, body } = parse<StarterPost>(file);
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
    body,
  };
}

export function parseProject(file: string): StarterProject {
  const { head, body } = parse<StarterProject>(file);
  if (!head.slug || !head.name || !head.group || !Object.hasOwn(GROUPS, head.group)) throw new Error('Project header needs slug, name and a known group.');
  return {
    slug: head.slug, name: head.name, group: head.group, summary: head.summary ?? '', body, stack: head.stack ?? [],
    url: head.url ?? '', status: head.status ?? 'draft', sort: head.sort ?? 999,
  };
}

async function read<T>(folder: string, parseFile: (file: string) => T): Promise<T[]> {
  const dir = path.join(ROOT, folder);
  const names = (await readdir(dir)).filter((n) => n.endsWith('.md')).sort();
  return Promise.all(names.map(async (n) => {
    try { return parseFile(await readFile(path.join(dir, n), 'utf8')); } catch (error) { throw new Error(`content/${folder}/${n}: ${(error as Error).message}`); }
  }));
}

/** My own notes, by address ("ctf/the-clock"). They and the drafts (*.draft.md) stay on this computer: git ignores both. */
async function localNotes(): Promise<Record<string, string>> {
  try {
    return JSON.parse(await readFile(path.join(ROOT, 'notes.json'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
}

export async function starterPosts(): Promise<StarterPost[]> {
  const [posts, notes] = await Promise.all([read('posts', parsePost), localNotes()]);
  return posts.map((p) => ({ ...p, notes: p.notes || notes[`${p.repo}/${p.slug}`] || '' }));
}

export const starterProjects = async () => (await read('projects', parseProject)).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));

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
